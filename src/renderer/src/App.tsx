import { useRef, useState, useEffect } from 'react'
import type { JSX, KeyboardEvent, DragEvent } from 'react'

import Settings from './components/Settings'

import { parseSrt } from './utils/subtitles'
import type { Subtitle } from './utils/subtitles'

import { checkInput, getDifferences } from './utils/dictation'

import { loadSettings, saveSettings, type AppSettings } from './utils/settings'

type VideoFile = NonNullable<Awaited<ReturnType<typeof window.api.openVideo>>>

function formatTime(seconds: number): string {
  if (!Number.isFinite(seconds)) return '00:00'

  const h = Math.floor(seconds / 3600)
  const m = Math.floor((seconds % 3600) / 60)
  const s = Math.floor(seconds % 60)

  const pad = (n: number): string => String(n).padStart(2, '0')

  return h > 0 ? `${pad(h)}:${pad(m)}:${pad(s)}` : `${pad(m)}:${pad(s)}`
}

function App(): JSX.Element {
  const videoRef = useRef<HTMLVideoElement>(null)
  const inputRef = useRef<HTMLTextAreaElement>(null)

  const stopAt = useRef<number | null>(null)
  const dragging = useRef(false)
  const seekTarget = useRef(0)
  const dragCounter = useRef(0)
  const loadingRef = useRef(false)

  const [videoUrl, setVideoUrl] = useState('')
  const [fileName, setFileName] = useState('')

  const [fileIndex, setFileIndex] = useState(0)
  const [fileCount, setFileCount] = useState(0)

  const [hasPrevious, setHasPrevious] = useState(false)
  const [hasNext, setHasNext] = useState(false)

  const [isDraggingFile, setIsDraggingFile] = useState(false)

  const [loading, setLoading] = useState(false)

  const [subtitles, setSubtitles] = useState<Subtitle[]>([])

  const [index, setIndex] = useState(0)

  const [input, setInput] = useState('')
  const [revealed, setRevealed] = useState(false)
  const [finished, setFinished] = useState(false)

  const [playing, setPlaying] = useState(false)
  const [currentTime, setCurrentTime] = useState(0)
  const [duration, setDuration] = useState(0)

  const [volume, setVolume] = useState(0.8)
  const [speed, setSpeed] = useState(1)

  const [error, setError] = useState('')

  const [settings, setSettings] = useState<AppSettings>(loadSettings)

  const [showSettings, setShowSettings] = useState(false)

  const current = subtitles[index]

  const result = checkInput(input, current?.text ?? '')

  const differences = result.wrong ? getDifferences(input, current?.text ?? '') : []

  // Settings

  function updateSettings(value: AppSettings): void {
    setSettings(value)

    try {
      saveSettings(value)
    } catch (err) {
      console.error('Settings save failed:', err)
      setError('Failed to save settings.')
    }
  }

  function openSettings(): void {
    videoRef.current?.pause()
    stopAt.current = null
    setShowSettings(true)
  }

  function closeSettings(): void {
    setShowSettings(false)
    focusInput()
  }

  // Playback

  function getCueRange(cue: Subtitle): { start: number; end: number } {
    const video = videoRef.current

    const maxDuration = video && Number.isFinite(video.duration) ? video.duration : Infinity

    return {
      start: Math.min(maxDuration, Math.max(0, cue.start - settings.startPadding)),

      end: Math.min(maxDuration, cue.end + settings.endPadding)
    }
  }

  function play(): void {
    const video = videoRef.current

    if (!video) return

    video.play().catch((err) => {
      if (err.name === 'AbortError') return

      console.error(err)
      setError(String(err))
    })
  }

  function focusInput(): void {
    requestAnimationFrame(() => {
      inputRef.current?.focus()
    })
  }

  function resetInput(): void {
    setInput('')
    setRevealed(false)
    setFinished(false)
  }

  function playCue(target: number, list = subtitles, preserveInput = false): void {
    const video = videoRef.current
    const cue = list[target]

    if (!video || !cue) return

    setIndex(target)

    if (!preserveInput) {
      resetInput()
    }

    const { start, end } = getCueRange(cue)

    stopAt.current = end

    video.currentTime = start

    setCurrentTime(start)

    play()
    focusInput()
  }

  function replayCue(): void {
    playCue(index, subtitles, true)
  }

  function togglePlayback(): void {
    const video = videoRef.current

    if (!video || !videoUrl) return

    if (video.paused) {
      if (current) {
        const { start, end } = getCueRange(current)

        if (video.currentTime >= end || video.currentTime < start) {
          video.currentTime = start
        }

        stopAt.current = end
      } else {
        stopAt.current = null
      }

      play()
    } else {
      video.pause()
    }

    focusInput()
  }

  // Video loading

  function applyVideo(file: VideoFile): void {
    videoRef.current?.pause()

    stopAt.current = null
    dragging.current = false
    seekTarget.current = 0

    setError('')
    setPlaying(false)

    setVideoUrl(file.url)
    setFileName(file.name)

    setFileIndex(file.fileIndex)
    setFileCount(file.fileCount)

    setHasPrevious(file.hasPrevious)
    setHasNext(file.hasNext)

    setCurrentTime(0)
    setDuration(0)
    setIndex(0)

    resetInput()

    const list = file.subtitle ? parseSrt(file.subtitle) : []

    setSubtitles(list)

    if (!list.length) {
      setError('No valid dictation subtitles found.')
    }
  }

  async function loadVideo(loader: () => Promise<VideoFile | null>): Promise<void> {
    if (loadingRef.current) return

    loadingRef.current = true
    setLoading(true)

    try {
      const file = await loader()

      if (file) {
        applyVideo(file)
      }
    } catch (err) {
      console.error(err)
      setError(String(err))
    } finally {
      loadingRef.current = false
      setLoading(false)
    }
  }

  async function openVideo(): Promise<void> {
    await loadVideo(() => window.api.openVideo())
  }

  async function previousVideo(): Promise<void> {
    if (!hasPrevious) return

    await loadVideo(() => window.api.previousVideo())
  }

  async function nextVideo(): Promise<void> {
    if (!hasNext) return

    await loadVideo(() => window.api.nextVideo())
  }

  // Drag and drop

  function handleDragEnter(event: DragEvent): void {
    event.preventDefault()

    if (!event.dataTransfer.types.includes('Files')) {
      return
    }

    dragCounter.current += 1
    setIsDraggingFile(true)
  }

  function handleDragOver(event: DragEvent): void {
    event.preventDefault()
    event.dataTransfer.dropEffect = 'copy'
  }

  function handleDragLeave(event: DragEvent): void {
    event.preventDefault()

    dragCounter.current = Math.max(0, dragCounter.current - 1)

    if (dragCounter.current === 0) {
      setIsDraggingFile(false)
    }
  }

  async function handleDrop(event: DragEvent): Promise<void> {
    event.preventDefault()
    event.stopPropagation()

    dragCounter.current = 0
    setIsDraggingFile(false)

    const files = Array.from(event.dataTransfer.files)

    const videoFile = files.find((file) => /\.(mp4|webm|m4v|mov|mkv)$/i.test(file.name))

    if (!videoFile) {
      setError('Please drop a supported video file.')
      return
    }

    await loadVideo(() => window.api.openDroppedVideo(videoFile))
  }

  // Dictation

  function handleInput(value: string): void {
    if (!current || finished) return

    setInput(value)

    const checked = checkInput(value, current.text)

    // Show answer only while the input is incorrect.
    // Hide it immediately when the mistake is fixed.

    setRevealed(checked.wrong)

    if (checked.correct) {
      setRevealed(false)

      if (index + 1 < subtitles.length) {
        playCue(index + 1)
      } else {
        setFinished(true)

        stopAt.current = null

        videoRef.current?.pause()
      }
    }
  }

  // Keyboard shortcuts

  function handleKeyDown(event: KeyboardEvent): void {
    if (event.key === 'Escape') {
      event.preventDefault()

      resetInput()
      focusInput()

      return
    }

    if (!event.ctrlKey) return

    switch (event.key) {
      case 'ArrowLeft':
        event.preventDefault()

        if (event.shiftKey) {
          void previousVideo()
        } else {
          playCue(index - 1)
        }

        break

      case 'ArrowRight':
        event.preventDefault()

        if (event.shiftKey) {
          void nextVideo()
        } else {
          playCue(index + 1)
        }

        break

      case 'ArrowUp':
        event.preventDefault()
        replayCue()
        break

      case 'Enter':
        event.preventDefault()

        if (current && !finished) {
          setRevealed(true)
        }

        focusInput()
        break

      case ' ':
        event.preventDefault()
        togglePlayback()
        break
    }
  }

  // Seeking

  function seek(time: number): void {
    const video = videoRef.current

    if (!video || !Number.isFinite(video.duration)) {
      return
    }

    const targetTime = Math.max(0, Math.min(time, video.duration))

    video.pause()

    stopAt.current = null

    video.currentTime = targetTime

    setCurrentTime(targetTime)

    const nextIndex = subtitles.findIndex((cue) => cue.end > targetTime)

    if (nextIndex !== -1) {
      setIndex(nextIndex)
    } else if (subtitles.length > 0) {
      setIndex(subtitles.length - 1)
    }

    resetInput()
  }

  function beginSeek(): void {
    dragging.current = true

    seekTarget.current = videoRef.current?.currentTime ?? currentTime

    videoRef.current?.pause()

    stopAt.current = null
  }

  function updateSeek(time: number): void {
    seekTarget.current = time

    if (dragging.current) {
      setCurrentTime(time)
    } else {
      seek(time)
    }
  }

  function endSeek(): void {
    if (!dragging.current) return

    dragging.current = false

    seek(seekTarget.current)

    focusInput()
  }

  // Effects

  useEffect(() => {
    const video = videoRef.current

    if (video) {
      video.volume = volume
      video.playbackRate = speed
    }
  }, [volume, speed, videoUrl])

  useEffect(() => {
    function preventFileNavigation(event: globalThis.DragEvent): void {
      event.preventDefault()
    }

    window.addEventListener('dragover', preventFileNavigation)

    window.addEventListener('drop', preventFileNavigation)

    return () => {
      window.removeEventListener('dragover', preventFileNavigation)

      window.removeEventListener('drop', preventFileNavigation)
    }
  }, [])

  useEffect(() => {
    let frame = 0

    function tick(): void {
      const video = videoRef.current

      if (
        video &&
        !video.paused &&
        !video.seeking &&
        stopAt.current !== null &&
        video.currentTime >= stopAt.current
      ) {
        video.pause()
        stopAt.current = null
      }

      frame = requestAnimationFrame(tick)
    }

    frame = requestAnimationFrame(tick)

    return () => {
      cancelAnimationFrame(frame)
    }
  }, [])

  return (
    <>
      {showSettings && (
        <Settings settings={settings} onChange={updateSettings} onClose={closeSettings} />
      )}

      <main
        className="app"
        hidden={showSettings}
        onKeyDown={handleKeyDown}
        onDragEnter={handleDragEnter}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
      >
        {isDraggingFile && (
          <div className="drop-overlay">
            <div className="drop-message">
              <span>↓</span>

              <h2>Drop Video Here</h2>

              <p>Matching subtitles will load automatically.</p>
            </div>
          </div>
        )}

        <header className="header">
          <div className="brand">
            <span className="logo">EF</span>

            <div>
              <h1>EchoForge</h1>
              <small>DICTATION STUDIO</small>
            </div>
          </div>

          <div className="toolbar">
            <button onClick={openVideo} disabled={loading}>
              {loading ? 'Loading...' : 'Open Video'}
            </button>

            <button onClick={openSettings}>⚙ Settings</button>
          </div>
        </header>

        <div className="file-name">
          {fileCount > 0 && `[${fileIndex + 1}/${fileCount}] `}

          {fileName || 'No video loaded'}

          {subtitles.length > 0 && ` · ${subtitles.length} subtitles loaded`}
        </div>

        {/* Video box */}

        <section className="video-box">
          {/* Video player */}

          <div className="player">
            <video
              key={videoUrl}
              ref={videoRef}
              src={videoUrl || undefined}
              preload="metadata"
              onPlay={() => setPlaying(true)}
              onPause={() => setPlaying(false)}
              onEnded={() => {
                setPlaying(false)
                stopAt.current = null
              }}
              onTimeUpdate={(event) => {
                if (!dragging.current) {
                  setCurrentTime(event.currentTarget.currentTime)
                }
              }}
              onSeeked={(event) => {
                if (!dragging.current) {
                  setCurrentTime(event.currentTarget.currentTime)
                }
              }}
              onLoadedMetadata={(event) => {
                const video = event.currentTarget

                setDuration(video.duration)

                video.volume = volume
                video.playbackRate = speed

                if (subtitles.length) {
                  playCue(0)
                } else {
                  video.pause()
                }
              }}
              onError={(event) => {
                if (!videoUrl) return

                const mediaError = event.currentTarget.error

                setError(mediaError?.message || 'Unsupported video format or codec.')
              }}
              onClick={togglePlayback}
            />

            {!videoUrl && (
              <div className="empty-video">
                <span>▶</span>

                <p>Open or drop a video to begin</p>
              </div>
            )}

            {/* Hover seek overlay */}

            {videoUrl && (
              <div className="seek-overlay">
                <div className="seek-row">
                  <button
                    className="file-nav-button"
                    onClick={previousVideo}
                    disabled={!hasPrevious || loading}
                    title="Previous video"
                  >
                    {'<<'}
                  </button>

                  <input
                    className="seeker"
                    type="range"
                    min={0}
                    max={duration || 1}
                    step={0.01}
                    value={currentTime}
                    disabled={!duration}
                    onPointerDown={(event) => {
                      event.currentTarget.setPointerCapture(event.pointerId)

                      beginSeek()
                    }}
                    onPointerUp={endSeek}
                    onPointerCancel={endSeek}
                    onLostPointerCapture={endSeek}
                    onChange={(event) => {
                      updateSeek(Number(event.currentTarget.value))
                    }}
                  />

                  <button
                    className="file-nav-button"
                    onClick={nextVideo}
                    disabled={!hasNext || loading}
                    title="Next video"
                  >
                    {'>>'}
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Playback controls */}

          <div className="controls">
            <div className="control-row">
              <button
                onClick={() => playCue(index - 1)}
                disabled={!current || index === 0}
                title="Previous subtitle"
              >
                ⏮
              </button>

              <button onClick={replayCue} disabled={!current} title="Replay subtitle">
                ↻
              </button>

              <button
                className="play-button"
                onClick={togglePlayback}
                disabled={!videoUrl}
                title="Play / Pause"
              >
                {playing ? 'Ⅱ' : '▶'}
              </button>

              <button
                onClick={() => playCue(index + 1)}
                disabled={!current || index >= subtitles.length - 1}
                title="Next subtitle"
              >
                ⏭
              </button>

              <span className="time">
                {formatTime(currentTime)}
                {' / '}
                {formatTime(duration)}
              </span>

              <div className="spacer" />

              <select
                value={speed}
                onChange={(event) => {
                  setSpeed(Number(event.target.value))
                }}
              >
                {[0.5, 0.75, 0.9, 1, 1.1, 1.25, 1.5, 2].map((value) => (
                  <option key={value} value={value}>
                    {value}x
                  </option>
                ))}
              </select>

              <span>VOL</span>

              <input
                className="volume"
                type="range"
                min={0}
                max={1}
                step={0.01}
                value={volume}
                onChange={(event) => {
                  setVolume(Number(event.target.value))
                }}
              />

              <span>{Math.round(volume * 100)}%</span>
            </div>
          </div>
        </section>

        {/* Dictation */}

        <section className="dictation">
          <div className="section-heading">
            <span>DICTATION</span>

            <span>
              {current ? index + 1 : 0}
              {' / '}
              {subtitles.length}
            </span>
          </div>

          <div className="progress">
            <div
              style={{
                width: `${
                  subtitles.length ? ((index + Number(finished)) / subtitles.length) * 100 : 0
                }%`
              }}
            />
          </div>

          {/* Answer: hidden by default */}

          <div
            className={`answer ${
              current && !finished && (revealed || result.wrong) ? 'revealed' : 'concealed'
            }`}
          >
            {current?.text ?? ''}
          </div>

          {/* Dictation input */}

          <textarea
            ref={inputRef}
            className={result.wrong ? 'incorrect' : ''}
            value={input}
            disabled={!current || finished}
            placeholder="Type the dialogue here..."
            onChange={(event) => {
              handleInput(event.target.value)
            }}
            spellCheck={false}
            autoComplete="off"
            autoCorrect="off"
            autoCapitalize="off"
          />

          {/* Differences: visible only on error */}

          {current && !finished && result.wrong && (
            <div className="diff">
              {differences.map((part, i) => (
                <span
                  key={i}
                  className={
                    part.added ? 'diff-added' : part.removed ? 'diff-removed' : 'diff-correct'
                  }
                >
                  {part.value}
                </span>
              ))}
            </div>
          )}

          <div className="dictation-footer">
            <span className={result.wrong ? 'error-text' : 'hint'}>
              {finished
                ? 'All done!'
                : result.wrong
                  ? 'Incorrect — check the answer.'
                  : 'Case, punctuation, line breaks and interjections are ignored.'}
            </span>

            <button
              onClick={() => {
                setRevealed(true)
                focusInput()
              }}
              disabled={!current || finished}
            >
              Show Answer
            </button>

            <button
              onClick={() => {
                resetInput()
                focusInput()
              }}
              disabled={!current}
            >
              Reset
            </button>
          </div>
        </section>

        {error && <div className="error-text">{error}</div>}

        <footer className="shortcuts">
          <span>Ctrl + ← Previous subtitle</span>
          <span>Ctrl + → Next subtitle</span>
          <span>Ctrl + ↑ Replay</span>
          <span>Ctrl + Space Play/Pause</span>
          <span>Ctrl + Enter Answer</span>
          <span>Ctrl + Shift + ← Previous file</span>
          <span>Ctrl + Shift + → Next file</span>
          <span>Esc Reset</span>
        </footer>
      </main>
    </>
  )
}

export default App
