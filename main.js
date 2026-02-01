const { app, BrowserWindow, ipcMain, dialog } = require('electron');
const path = require('path');
const fs = require('fs');

let mainWindow;

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1000,
    height: 700,
    webPreferences: {
      nodeIntegration: true,
      contextIsolation: false,
      enableRemoteModule: true
    }
  });
  mainWindow.loadFile('index.html');
  // 打开开发者工具，方便调试
  // mainWindow.webContents.openDevTools();
}

app.whenReady().then(createWindow);

// 处理“选择论文文件夹”的IPC通信
ipcMain.handle('select-dir', async () => {
  const result = await dialog.showOpenDialog(mainWindow, {
    properties: ['openDirectory']
  });
  if (!result.canceled) {
    return result.filePaths[0];
  }
  return null;
});

// 处理“读取文件夹内文件列表”的IPC通信
ipcMain.handle('read-dir', async (event, dirPath) => {
  try {
    const files = fs.readdirSync(dirPath);
    const fileDetails = files.map(file => {
      const filePath = path.join(dirPath, file);
      const stat = fs.statSync(filePath);
      return {
        name: file,
        path: filePath,
        isDirectory: stat.isDirectory(),
        ext: path.extname(file).toLowerCase()
      };
    }).filter(f => !f.isDirectory); // 过滤掉子文件夹
    return fileDetails;
  } catch (error) {
    console.error('读取文件夹失败:', error);
    return [];
  }
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});