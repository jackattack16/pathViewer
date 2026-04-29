import { app, shell, BrowserWindow, ipcMain, dialog, safeStorage } from 'electron'
import { join } from 'path'
import * as fs from 'fs/promises'
import { electronApp, optimizer, is } from '@electron-toolkit/utils'
import icon from '../../resources/icon.png?asset'
import { z } from 'zod'

// Zod schemas for data validation
const Point2DSchema = z.object({
  x: z.number(),
  y: z.number(),
});

const AutonPathSchema = z.object({
  id: z.string().optional(),
  name: z.string(),
  teamNumber: z.number().int().nonnegative(),
  eventCode: z.string().optional(),
  notes: z.string().optional(),
  points: z.array(Point2DSchema).min(1),
  tags: z.array(z.string()).optional(),
  createdAt: z.number().optional(),
});

const AppDataSchema = z.object({
  tbaApiKey: z.string().optional(),
  paths: z.array(AutonPathSchema),
});

// Fixes the Chrome SUID Sandbox fatal error in Linux distributions
app.commandLine.appendSwitch('no-sandbox')

function createWindow(): void {
  // Create the browser window.
  const mainWindow = new BrowserWindow({
    width: 900,
    height: 670,
    show: false,
    autoHideMenuBar: true,
    ...(process.platform === 'linux' ? { icon } : {}),
    webPreferences: {
      preload: join(__dirname, '../preload/index.js'),
      sandbox: false
    }
  })

  mainWindow.on('ready-to-show', () => {
    mainWindow.show()
  })

  mainWindow.webContents.setWindowOpenHandler((details) => {
    shell.openExternal(details.url)
    return { action: 'deny' }
  })

  // HMR for renderer base on electron-vite cli.
  // Load the remote URL for development or the local html file for production.
  if (is.dev && process.env['ELECTRON_RENDERER_URL']) {
    mainWindow.loadURL(process.env['ELECTRON_RENDERER_URL'])
  } else {
    mainWindow.loadFile(join(__dirname, '../renderer/index.html'))
  }
}

// This method will be called when Electron has finished
// initialization and is ready to create browser windows.
// Some APIs can only be used after this event occurs.
app.whenReady().then(() => {
  // Set app user model id for windows
  electronApp.setAppUserModelId('com.electron')

  // Default open or close DevTools by F12 in development
  // and ignore CommandOrControl + R in production.
  // see https://github.com/alex8088/electron-toolkit/tree/master/packages/utils
  app.on('browser-window-created', (_, window) => {
    optimizer.watchWindowShortcuts(window)
  })

  // IPC test
  ipcMain.on('ping', () => console.log('pong'))

  ipcMain.handle('load-app-data', async () => {
    const dataPath = join(app.getPath('userData'), 'paths.json');
    try {
      const data = await fs.readFile(dataPath, 'utf-8');
      const parsed = JSON.parse(data);
      
      // Decrypt API key if using safeStorage
      if (parsed.tbaApiKey && safeStorage.isEncryptionAvailable()) {
        try {
          const encryptedBuffer = Buffer.from(parsed.tbaApiKey, 'base64');
          parsed.tbaApiKey = safeStorage.decryptString(encryptedBuffer);
        } catch (e) {
          // Old plain text format, keep as is
          console.log('API key may be in plain text format');
        }
      }
      
      return parsed;
    } catch (error: any) {
      if (error.code === 'ENOENT') {
        const defaultData = { tbaApiKey: '', paths: [] };
        await fs.writeFile(dataPath, JSON.stringify(defaultData), 'utf-8');
        return defaultData;
      }
      throw error;
    }
  })

  ipcMain.handle('save-app-data', async (_, data: any) => {
    const dataPath = join(app.getPath('userData'), 'paths.json');
    
    // Encrypt API key if safeStorage is available
    const dataToSave = { ...data };
    if (dataToSave.tbaApiKey && safeStorage.isEncryptionAvailable()) {
      const encrypted = safeStorage.encryptString(dataToSave.tbaApiKey);
      dataToSave.tbaApiKey = encrypted.toString('base64');
    }
    
    await fs.writeFile(dataPath, JSON.stringify(dataToSave), 'utf-8');
  })

  ipcMain.handle('export-app-data', async (_, data: any) => {
    const { canceled, filePath } = await dialog.showSaveDialog({
      title: 'Export Path Data',
      defaultPath: 'frc-paths-backup.json',
      filters: [{ name: 'JSON', extensions: ['json'] }]
    });
    if (!canceled && filePath) {
      await fs.writeFile(filePath, JSON.stringify(data, null, 2), 'utf-8');
      return true;
    }
    return false;
  })

  ipcMain.handle('import-app-data', async () => {
    const { canceled, filePaths } = await dialog.showOpenDialog({
      title: 'Import Path Data',
      filters: [{ name: 'JSON', extensions: ['json'] }],
      properties: ['openFile']
    });
    if (!canceled && filePaths.length > 0) {
      const data = await fs.readFile(filePaths[0] as string, 'utf-8');
      try {
        const parsed = JSON.parse(data);
        const result = AppDataSchema.safeParse(parsed);
        if (!result.success) {
          console.error('Invalid import data:', (result.error as any).errors);
          return { error: 'Invalid file format', details: (result.error as any).errors };
        }
        return result.data;
      } catch (e) {
        return { error: 'Failed to parse JSON file' };
      }
    }
    return null;
  })

  createWindow()

  app.on('activate', function () {
    // On macOS it's common to re-create a window in the app when the
    // dock icon is clicked and there are no other windows open.
    if (BrowserWindow.getAllWindows().length === 0) createWindow()
  })
})

// Quit when all windows are closed, except on macOS. There, it's common
// for applications and their menu bar to stay active until the user quits
// explicitly with Cmd + Q.
app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit()
  }
})

// In this file you can include the rest of your app's specific main process
// code. You can also put them in separate files and require them here.
