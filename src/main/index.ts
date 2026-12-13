import { app, BrowserWindow, dialog, ipcMain, protocol } from 'electron'

import { join, parse, extname, resolve } from 'node:path'

import { readFile, readdir, stat } from 'node:fs/promises'

import { createReadStream } from 'node:fs'
import { Readable } from 'node:stream'
import { randomUUID } from 'node:crypto'

const mediaFiles = new Map<string, string>()

let currentVideoPath: string | null = null

const VIDEO_EXTENSIONS = ['.mp4', '.webm', '.m4v', '.mov', '.mkv']

const mimeTypes: Record<string, string> = {
  '.mp4': 'video/mp4',
  '.webm': 'video/webm',
  '.m4v': 'video/mp4',
  '.mov': 'video/quicktime',
  '.mkv': 'video/x-matroska'
}

const fileSorter = new Intl.Collator(undefined, {
  numeric: true,
  sensitivity: 'base'
})

interface VideoFile {
  name: string
  url: string
  subtitle: string | null
  fileIndex: number
  fileCount: number
  hasPrevious: boolean
  hasNext: boolean
}

protocol.registerSchemesAsPrivileged([
  {
    scheme: 'media',
    privileges: {
      standard: true,
      secure: true,
      supportFetchAPI: true,
      stream: true
    }
  }
])

async function getPlaylist(directory: string): Promise<string[]> {
  const entries = await readdir(directory, {
    withFileTypes: true
  })

  return entries
    .filter(
      (entry) => entry.isFile() && VIDEO_EXTENSIONS.includes(extname(entry.name).toLowerCase())
    )
    .map((entry) => entry.name)
    .sort(fileSorter.compare)
}

async function loadVideo(filePath: string): Promise<VideoFile> {
  filePath = resolve(filePath)

  if (!VIDEO_EXTENSIONS.includes(extname(filePath).toLowerCase())) {
    throw new Error('Unsupported video format.')
  }

  const info = await stat(filePath)

  if (!info.isFile()) {
    throw new Error('Invalid video file.')
  }

  const file = parse(filePath)
  const id = randomUUID()

  let subtitle: string | null = null

  const entries = await readdir(file.dir, {
    withFileTypes: true
  })

  const subtitleFile = entries.find(
    (entry) => entry.isFile() && entry.name.toLowerCase() === `${file.name}.srt`.toLowerCase()
  )

  if (subtitleFile) {
    try {
      subtitle = await readFile(join(file.dir, subtitleFile.name), 'utf8')

      console.log('[EchoForge] SRT loaded:', subtitleFile.name)
    } catch (err) {
      console.error('[EchoForge] SRT loading failed:', err)
    }
  }

  const playlist = await getPlaylist(file.dir)

  const position = playlist.indexOf(file.base)

  mediaFiles.clear()
  mediaFiles.set(id, filePath)

  currentVideoPath = filePath

  console.log('[EchoForge] Video loaded:', file.base)

  return {
    name: file.base,
    url: `media://${id}/video`,
    subtitle,
    fileIndex: position,
    fileCount: playlist.length,
    hasPrevious: position > 0,
    hasNext: position >= 0 && position < playlist.length - 1
  }
}

async function navigateVideo(direction: number): Promise<VideoFile | null> {
  if (!currentVideoPath) return null

  if (direction !== -1 && direction !== 1) {
    return null
  }

  const file = parse(currentVideoPath)

  const playlist = await getPlaylist(file.dir)

  const position = playlist.indexOf(file.base)

  if (position === -1) return null

  const target = position + direction

  if (target < 0 || target >= playlist.length) {
    return null
  }

  return loadVideo(join(file.dir, playlist[target]))
}

function createWindow(): void {
  const mainWindow = new BrowserWindow({
    width: 1280,
    height: 900,
    minWidth: 800,
    minHeight: 600,
    title: 'EchoForge',
    backgroundColor: '#14161b',
    autoHideMenuBar: true,

    webPreferences: {
      preload: join(__dirname, '../preload/index.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true
    }
  })

  mainWindow.webContents.setWindowOpenHandler(() => ({ action: 'deny' }))

  mainWindow.webContents.on('will-navigate', (event) => {
    event.preventDefault()
  })

  if (process.env.ELECTRON_RENDERER_URL) {
    mainWindow.loadURL(process.env.ELECTRON_RENDERER_URL)
  } else {
    mainWindow.loadFile(join(__dirname, '../renderer/index.html'))
  }
}

app.whenReady().then(() => {
  protocol.handle('media', async (request) => {
    const id = new URL(request.url).hostname
    const filePath = mediaFiles.get(id)

    if (!filePath) {
      return new Response('Not found', {
        status: 404
      })
    }

    try {
      const { size } = await stat(filePath)

      const mimeType = mimeTypes[extname(filePath).toLowerCase()] ?? 'application/octet-stream'

      const headers = new Headers({
        'Content-Type': mimeType,
        'Accept-Ranges': 'bytes'
      })

      if (request.method === 'HEAD') {
        headers.set('Content-Length', String(size))

        return new Response(null, {
          status: 200,
          headers
        })
      }

      if (request.method !== 'GET') {
        return new Response(null, {
          status: 405
        })
      }

      const range = request.headers.get('range')

      if (range) {
        const match = /^bytes=(\d*)-(\d*)$/.exec(range)

        const invalidRange = (): Response =>
          new Response(null, {
            status: 416,
            headers: {
              'Content-Range': `bytes */${size}`
            }
          })

        if (!match || (!match[1] && !match[2])) {
          return invalidRange()
        }

        let start: number
        let end: number

        if (!match[1]) {
          const suffixLength = Number(match[2])

          if (!Number.isSafeInteger(suffixLength) || suffixLength <= 0) {
            return invalidRange()
          }

          start = Math.max(0, size - suffixLength)
          end = size - 1
        } else {
          start = Number(match[1])

          end = match[2] ? Math.min(Number(match[2]), size - 1) : size - 1
        }

        if (
          !Number.isSafeInteger(start) ||
          !Number.isSafeInteger(end) ||
          start < 0 ||
          start >= size ||
          end < start
        ) {
          return invalidRange()
        }

        headers.set('Content-Range', `bytes ${start}-${end}/${size}`)

        headers.set('Content-Length', String(end - start + 1))

        const stream = createReadStream(filePath, {
          start,
          end
        })

        return new Response(Readable.toWeb(stream) as ReadableStream<Uint8Array>, {
          status: 206,
          headers
        })
      }

      headers.set('Content-Length', String(size))

      const stream = createReadStream(filePath)

      return new Response(Readable.toWeb(stream) as ReadableStream<Uint8Array>, {
        status: 200,
        headers
      })
    } catch (err) {
      console.error('[EchoForge] Media error:', err)

      return new Response('Media error', {
        status: 500
      })
    }
  })

  ipcMain.handle('open-video', async () => {
    const result = await dialog.showOpenDialog({
      properties: ['openFile'],

      filters: [
        {
          name: 'Video files',
          extensions: VIDEO_EXTENSIONS.map((ext) => ext.slice(1))
        }
      ]
    })

    if (result.canceled || !result.filePaths.length) {
      return null
    }

    return loadVideo(result.filePaths[0])
  })

  ipcMain.handle('open-video-path', async (_event, filePath: string) => {
    if (typeof filePath !== 'string' || !filePath) {
      return null
    }

    return loadVideo(filePath)
  })

  ipcMain.handle('navigate-video', async (_event, direction: number) => {
    return navigateVideo(direction)
  })

  console.log('[EchoForge] Main initialized')

  createWindow()

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow()
    }
  })
})

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit()
  }
})
