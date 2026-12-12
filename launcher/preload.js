const { contextBridge, ipcRenderer } = require("electron");

contextBridge.exposeInMainWorld("zylosh", {
  minimize: () => ipcRenderer.send("window-minimize"),
  close: () => ipcRenderer.send("window-close"),
  getSettings: () => ipcRenderer.invoke("get-settings"),
  saveSettings: (settings) => ipcRenderer.invoke("save-settings", settings),
  loginMicrosoft: () => ipcRenderer.invoke("login-microsoft"),
  loginOffline: (username) => ipcRenderer.invoke("login-offline", username),
  logout: () => ipcRenderer.invoke("logout"),
  checkRelease: () => ipcRenderer.invoke("check-release"),
  launchGame: (opts) => ipcRenderer.invoke("launch-game", opts),
  onLog: (cb) => ipcRenderer.on("launch-log", (_, msg) => cb(msg)),
  onProgress: (cb) => ipcRenderer.on("launch-progress", (_, data) => cb(data)),
  onStatus: (cb) => ipcRenderer.on("launch-status", (_, status) => cb(status)),
});
