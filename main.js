const { app, BrowserWindow, ipcMain, dialog, shell, nativeImage, Menu } = require('electron');
const path = require('path');
const fs = require('fs');
const fsp = fs.promises;
const os = require('os');

const exp = p => (p.startsWith('~') ? path.join(os.homedir(), p.slice(1)) : p);

if (!app.requestSingleInstanceLock()) app.quit();

let win = null;
function createWindow() {
  Menu.setApplicationMenu(null);
  win = new BrowserWindow({
    width: 1280,
    height: 840,
    minWidth: 420,
    minHeight: 500,
    title: '사진 정리함',
    icon: path.join(__dirname, 'icon.png'),
    backgroundColor: '#ffffff',
    autoHideMenuBar: true,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      spellcheck: false
    }
  });
  win.loadFile(path.join(__dirname, 'index.html'));
  win.webContents.setWindowOpenHandler(({ url }) => {
    if (/^https:\/\//.test(url)) shell.openExternal(url);
    return { action: 'deny' };
  });
  win.webContents.on('will-navigate', e => e.preventDefault());
}

app.on('second-instance', () => {
  if (win) { if (win.isMinimized()) win.restore(); win.focus(); }
});
app.whenReady().then(createWindow);
app.on('window-all-closed', () => app.quit());

const h = (name, fn) => ipcMain.handle(name, (e, ...a) => fn(...a));

ipcMain.handle('pick', async (e, title, def) => {
  const r = await dialog.showOpenDialog(BrowserWindow.fromWebContents(e.sender), {
    title,
    defaultPath: def ? exp(def) : undefined,
    properties: ['openDirectory', 'createDirectory']
  });
  return r.canceled ? null : r.filePaths[0];
});
h('readdir', async p =>
  (await fsp.readdir(exp(p), { withFileTypes: true })).map(d => ({
    name: d.name,
    isFile: d.isFile(),
    isDirectory: d.isDirectory()
  }))
);
h('stat', async p => {
  const s = await fsp.stat(exp(p));
  return { size: s.size, mtimeMs: s.mtimeMs };
});
h('readFile', p => fsp.readFile(exp(p)));
h('readHead', async (p, n) => {
  const fh = await fsp.open(exp(p), 'r');
  try {
    const buf = Buffer.alloc(n);
    const { bytesRead } = await fh.read(buf, 0, n, 0);
    return buf.subarray(0, bytesRead);
  } finally {
    await fh.close();
  }
});
h('writeFile', (p, s) => fsp.writeFile(exp(p), s, 'utf8'));
h('exists', async p => { try { await fsp.access(exp(p)); return true; } catch { return false; } });
h('mkdir', p => fsp.mkdir(exp(p), { recursive: true }));
h('copyFile', (a, b) => fsp.copyFile(exp(a), exp(b), fs.constants.COPYFILE_EXCL));
h('thumb', async (p, size) => {
  try {
    const im = await nativeImage.createThumbnailFromPath(exp(p), { width: size, height: size });
    if (!im || im.isEmpty()) return null;
    return im.toJPEG(82);
  } catch {
    return null;
  }
});
// Send one photo file to the Windows Recycle Bin (never a permanent delete, never a folder).
h('trash', async p => {
  const f = path.normalize(exp(p));
  if (!/\.(jpe?g|png|gif|webp|bmp|avif)$/i.test(f)) throw new Error('사진 파일만 휴지통으로 보낼 수 있어요');
  if (!(await fsp.stat(f)).isFile()) throw new Error('파일이 아니에요');
  await shell.trashItem(f);
});
h('show', p => shell.showItemInFolder(path.normalize(exp(p))));
h('open', p => shell.openPath(path.normalize(exp(p))));
