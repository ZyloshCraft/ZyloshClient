const { contextBridge, ipcRenderer, webUtils } = require("electron");

contextBridge.exposeInMainWorld("zylosh", {
  minimize: () => ipcRenderer.send("window-minimize"),
  maximize: () => ipcRenderer.send("window-maximize"),
  close: () => ipcRenderer.send("window-close"),
  getSettings: () => ipcRenderer.invoke("get-settings"),
  saveSettings: (settings) => ipcRenderer.invoke("save-settings", settings),
  restoreSession: () => ipcRenderer.invoke("restore-session"),
  switchAccount: (key) => ipcRenderer.invoke("switch-account", key),
  removeAccount: (key) => ipcRenderer.invoke("remove-account", key),
  loginMicrosoft: () => ipcRenderer.invoke("login-microsoft"),
  loginOffline: (username) => ipcRenderer.invoke("login-offline", username),
  logout: () => ipcRenderer.invoke("logout"),
  detectJava8: () => ipcRenderer.invoke("detect-java8"),
  openFolder: (kind, gameDir) => ipcRenderer.invoke("open-folder", kind, gameDir),
  listLibrary: (gameDir) => ipcRenderer.invoke("list-library", gameDir),
  toggleResourcePack: (gameDir, packName) => ipcRenderer.invoke("toggle-resource-pack", gameDir, packName),
  installResourcePacks: (gameDir, filePaths) => ipcRenderer.invoke("install-resource-packs", gameDir, filePaths),
  getFilePath: (file) => {
    try {
      return webUtils && webUtils.getPathForFile ? webUtils.getPathForFile(file) : file.path;
    } catch (_) {
      return file.path;
    }
  },
  deleteResourcePack: (gameDir, packName) => ipcRenderer.invoke("delete-resource-pack", gameDir, packName),
  disableAllPacks: (gameDir) => ipcRenderer.invoke("disable-all-packs", gameDir),
  listScreenshots: (gameDir) => ipcRenderer.invoke("list-screenshots", gameDir),
  readScreenshotFull: (filePath) => ipcRenderer.invoke("read-screenshot-full", filePath),
  copyScreenshot: (filePath) => ipcRenderer.invoke("copy-screenshot", filePath),
  deleteScreenshot: (filePath) => ipcRenderer.invoke("delete-screenshot", filePath),
  exportBackup: (gameDir) => ipcRenderer.invoke("export-backup", gameDir),
  importBackup: (gameDir) => ipcRenderer.invoke("import-backup", gameDir),
  activateProfile: (gameDir, fileName) => ipcRenderer.invoke("activate-profile", gameDir, fileName),
  deleteProfile: (gameDir, fileName) => ipcRenderer.invoke("delete-profile", gameDir, fileName),
  checkRelease: () => ipcRenderer.invoke("check-release"),
  updateClient: (gameDir) => ipcRenderer.invoke("update-client", gameDir),
  clearClientCache: (gameDir) => ipcRenderer.invoke("clear-client-cache", gameDir),
  launchGame: (opts) => ipcRenderer.invoke("launch-game", opts),
  onLog: (cb) => ipcRenderer.on("launch-log", (_, msg) => cb(msg)),
  onProgress: (cb) => ipcRenderer.on("launch-progress", (_, data) => cb(data)),
  onStatus: (cb) => ipcRenderer.on("launch-status", (_, status) => cb(status)),
  onPlaytimeUpdated: (cb) => ipcRenderer.on("playtime-updated", (_, ms) => cb(ms)),
});
