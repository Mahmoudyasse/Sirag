const { app, BrowserWindow, net, protocol, shell } = require('electron');
const path = require('node:path');
const { pathToFileURL } = require('node:url');

protocol.registerSchemesAsPrivileged([
  { scheme: 'siraj', privileges: { standard: true, secure: true, supportFetchAPI: true, corsEnabled: true } },
]);

async function createWindow() {
  const win = new BrowserWindow({
    width: 1200,
    height: 800,
    minWidth: 800,
    minHeight: 600,
    show: false,
    autoHideMenuBar: true,
    title: 'Siraj',
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      sandbox: true,
    },
  });

  win.once('ready-to-show', () => win.show());
  win.webContents.setWindowOpenHandler(({ url }) => {
    if (url.startsWith('https://') || url.startsWith('http://')) shell.openExternal(url);
    return { action: 'deny' };
  });
  await win.loadURL('siraj://app/index.html');
}

app.whenReady().then(() => {
  protocol.handle('siraj', (request) => {
    const relativePath = decodeURIComponent(new URL(request.url).pathname).replace(/^\\/+/, '');
    const basePath = path.resolve(__dirname);
    const filePath = path.resolve(basePath, relativePath);
    const relativeCheck = path.relative(basePath, filePath);

    if (relativeCheck.startsWith('..') || path.isAbsolute(relativeCheck)) {
      return new Response('Not found', { status: 404 });
    }
    return net.fetch(pathToFileURL(filePath).toString());
  });

  createWindow();
  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});
