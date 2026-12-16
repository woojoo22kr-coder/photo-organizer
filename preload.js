const { contextBridge, ipcRenderer } = require('electron');
const i = (c, ...a) => ipcRenderer.invoke(c, ...a);

contextBridge.exposeInMainWorld('po', {
  pick: (title, def) => i('pick', title, def),
  thumb: (p, size) => i('thumb', p, size),
  fs: {
    readdir: p => i('readdir', p),
    stat: p => i('stat', p),
    readFile: p => i('readFile', p),
    readHead: (p, n) => i('readHead', p, n),
    writeFile: (p, s) => i('writeFile', p, s),
    exists: p => i('exists', p),
    mkdir: p => i('mkdir', p),
    copyFile: (a, b) => i('copyFile', a, b)
  },
  shell: {
    showItemInFolder: p => i('show', p),
    openPath: p => i('open', p),
    trash: p => i('trash', p)
  }
});
