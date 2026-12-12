const { app, BrowserWindow, ipcMain } = require("electron");
const path = require("path");
const fs = require("fs");
const https = require("https");
const { Client, Authenticator } = require("minecraft-launcher-core");
const { Auth } = require("msmc");

const GITHUB_REPO = "ZyloshCraft/ZyloshClient";
const TWEAK_CLASS = "me.eldodebug.soar.injection.mixin.GlideTweaker";

let mainWindow = null;
let cachedAuth = null;

function getDataRoot() {
  return path.join(app.getPath("appData"), ".zyloshclient-launcher");
}

function getSettingsPath() {
  return path.join(getDataRoot(), "settings.json");
}

function loadSettings() {
  try {
    if (fs.existsSync(getSettingsPath())) {
      return JSON.parse(fs.readFileSync(getSettingsPath(), "utf8"));
    }
  } catch (_) {}
  return {
    ramGb: 4,
    javaPath: "",
    gameDir: path.join(app.getPath("appData"), ".minecraft"),
    account: null,
  };
}

function saveSettings(data) {
  fs.mkdirSync(getDataRoot(), { recursive: true });
  fs.writeFileSync(getSettingsPath(), JSON.stringify(data, null, 2), "utf8");
}

function fetchJson(url) {
  return new Promise((resolve, reject) => {
    https
      .get(
        url,
        { headers: { "User-Agent": "ZyloshClient-Launcher/1.0.0", Accept: "application/vnd.github+json" } },
        (res) => {
          if (res.statusCode >= 300 && res.statusCode < 400 && res.headers.location) {
            return resolve(fetchJson(res.headers.location));
          }
          if (res.statusCode !== 200) {
            return reject(new Error(`HTTP ${res.statusCode}`));
          }
          let raw = "";
          res.on("data", (c) => (raw += c));
          res.on("end", () => {
            try {
              resolve(JSON.parse(raw));
            } catch (e) {
              reject(e);
            }
          });
        }
      )
      .on("error", reject);
  });
}

function downloadFile(url, dest) {
  return new Promise((resolve, reject) => {
    fs.mkdirSync(path.dirname(dest), { recursive: true });
    https
      .get(url, { headers: { "User-Agent": "ZyloshClient-Launcher/1.0.0" } }, (res) => {
        if (res.statusCode >= 300 && res.statusCode < 400 && res.headers.location) {
          return resolve(downloadFile(res.headers.location, dest));
        }
        if (res.statusCode !== 200) {
          return reject(new Error(`Download failed: HTTP ${res.statusCode}`));
        }
        const file = fs.createWriteStream(dest);
        res.pipe(file);
        file.on("finish", () => file.close(() => resolve(dest)));
      })
      .on("error", reject);
  });
}

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 920,
    height: 580,
    resizable: false,
    frame: false,
    backgroundColor: "#11111B",
    icon: path.join(__dirname, "../src/main/resources/assets/minecraft/soar/osx.png"),
    webPreferences: {
      preload: path.join(__dirname, "preload.js"),
      contextIsolation: true,
      nodeIntegration: false,
    },
  });

  mainWindow.loadFile(path.join(__dirname, "renderer/index.html"));
}

app.whenReady().then(() => {
  createWindow();
  app.on("activate", () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on("window-all-closed", () => {
  if (process.platform !== "darwin") app.quit();
});

ipcMain.on("window-minimize", () => mainWindow?.minimize());
ipcMain.on("window-close", () => app.quit());

ipcMain.handle("get-settings", () => loadSettings());

ipcMain.handle("save-settings", (_, partial) => {
  const merged = { ...loadSettings(), ...partial };
  saveSettings(merged);
  return merged;
});

ipcMain.handle("login-microsoft", async () => {
  const authManager = new Auth("select_account");
  const xboxManager = await authManager.launch("electron");
  const token = await xboxManager.getMinecraft();
  cachedAuth = token.mclc();

  const account = {
    type: "microsoft",
    name: token.profile.name,
    uuid: token.profile.id,
  };
  const settings = loadSettings();
  settings.account = account;
  saveSettings(settings);
  return account;
});

ipcMain.handle("login-offline", (_, username) => {
  const cleanName = (username || "Player").trim().slice(0, 16) || "Player";
  cachedAuth = Authenticator.getAuth(cleanName);
  const account = { type: "offline", name: cleanName, uuid: cachedAuth.uuid };
  const settings = loadSettings();
  settings.account = account;
  saveSettings(settings);
  return account;
});

ipcMain.handle("logout", () => {
  cachedAuth = null;
  const settings = loadSettings();
  settings.account = null;
  saveSettings(settings);
  return true;
});

ipcMain.handle("check-release", async () => {
  try {
    const release = await fetchJson(`https://api.github.com/repos/${GITHUB_REPO}/releases/latest`);
    const jarAsset = (release.assets || []).find((a) => a.name.endsWith(".jar"));
    return {
      ok: true,
      tag: release.tag_name,
      url: release.html_url,
      jarUrl: jarAsset ? jarAsset.browser_download_url : null,
      jarName: jarAsset ? jarAsset.name : null,
    };
  } catch (err) {
    return { ok: false, error: err.message };
  }
});

ipcMain.handle("launch-game", async (_, opts) => {
  const sendLog = (msg) => mainWindow?.webContents.send("launch-log", msg);
  const sendStatus = (status) => mainWindow?.webContents.send("launch-status", status);

  try {
    const settings = { ...loadSettings(), ...opts };
    saveSettings(settings);

    if (!cachedAuth) {
      if (settings.account && settings.account.type === "offline") {
        cachedAuth = Authenticator.getAuth(settings.account.name);
      } else {
        throw new Error("Please sign in with Microsoft or select Offline mode first.");
      }
    }

    sendStatus("Preparing ZyloshClient...");
    const clientDir = path.join(getDataRoot(), "client");
    const targetJar = path.join(clientDir, "ZyloshClient.jar");
    const devJar = path.join(__dirname, "../build/libs/ZyloshClient-1.0.0.jar");

    if (fs.existsSync(devJar)) {
      fs.mkdirSync(clientDir, { recursive: true });
      fs.copyFileSync(devJar, targetJar);
      sendLog(`[Launcher] Using local build: ${devJar}`);
    } else {
      sendLog("[Launcher] Checking GitHub Releases for ZyloshClient...");
      const release = await fetchJson(`https://api.github.com/repos/${GITHUB_REPO}/releases/latest`);
      const jarAsset = (release.assets || []).find((a) => a.name.endsWith(".jar"));
      if (!jarAsset) {
        throw new Error("No ZyloshClient .jar asset found in the latest GitHub Release.");
      }
      sendLog(`[Launcher] Downloading ${jarAsset.name}...`);
      await downloadFile(jarAsset.browser_download_url, targetJar);
    }

    sendStatus("Launching Minecraft 1.8.9...");
    const launcher = new Client();
    const launchOpts = {
      authorization: cachedAuth,
      root: settings.gameDir,
      version: {
        number: "1.8.9",
        type: "release",
      },
      memory: {
        max: `${settings.ramGb || 4}G`,
        min: "1G",
      },
      customArgs: ["-cp", targetJar, "--tweakClass", TWEAK_CLASS],
      overrides: {
        mainClass: "net.minecraft.launchwrapper.Launch",
      },
    };

    if (settings.javaPath && settings.javaPath.trim()) {
      launchOpts.javaPath = settings.javaPath.trim();
    }

    launcher.on("debug", (e) => sendLog(`[DEBUG] ${e}`));
    launcher.on("data", (e) => sendLog(e.toString()));
    launcher.on("progress", (e) => mainWindow?.webContents.send("launch-progress", e));
    launcher.on("close", (code) => {
      sendLog(`[Launcher] Game exited with code ${code}`);
      sendStatus("Ready");
    });

    await launcher.launch(launchOpts);
    sendStatus("Running");
    return { ok: true };
  } catch (err) {
    sendLog(`[ERROR] ${err.message}`);
    sendStatus("Error");
    return { ok: false, error: err.message };
  }
});
