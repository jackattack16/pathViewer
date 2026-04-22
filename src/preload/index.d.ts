import { ElectronAPI } from '@electron-toolkit/preload'

declare global {
  interface Window {
    electron: ElectronAPI
    api: {
      loadAppData: () => Promise<any>
      saveAppData: (data: any) => Promise<void>
      exportAppData: (data: any) => Promise<boolean>
      importAppData: () => Promise<any | null>
    }
  }
}
