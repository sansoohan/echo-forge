export interface VideoFile {
  name: string
  url: string
  subtitle: string | null

  fileIndex: number
  fileCount: number

  hasPrevious: boolean
  hasNext: boolean
}

declare global {
  interface Window {
    api: {
      openVideo: () => Promise<VideoFile | null>

      openDroppedVideo: (file: File) => Promise<VideoFile | null>

      previousVideo: () => Promise<VideoFile | null>

      nextVideo: () => Promise<VideoFile | null>
    }
  }
}

export {}
