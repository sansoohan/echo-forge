import { contextBridge, ipcRenderer, webUtils } from 'electron'

contextBridge.exposeInMainWorld('api', {
  openVideo: () => ipcRenderer.invoke('open-video'),

  openDroppedVideo: (file: File) => {
    const filePath = webUtils.getPathForFile(file)

    if (!filePath) {
      return Promise.resolve(null)
    }

    return ipcRenderer.invoke('open-video-path', filePath)
  },

  previousVideo: () => ipcRenderer.invoke('navigate-video', -1),

  nextVideo: () => ipcRenderer.invoke('navigate-video', 1)
})
