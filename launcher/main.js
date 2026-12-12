const { app, BrowserWindow, ipcMain, shell, safeStorage } = require("electron");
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

function encodeSecret(raw) {
  if (!raw) return null;
  try {
    if (safeStorage.isEncryptionAvailable()) {
      return { enc: true, data: safeStorage.encryptString(raw).toString("base64") };
    }
  } catch (_) {}
  return { enc: false, data: raw };
}

function decodeSecret(stored) {
  if (!stored) return null;
  if (typeof stored === "string") return stored;
  try {
    if (stored.enc && safeStorage.isEncryptionAvailable()) {
      return safeStorage.decryptString(Buffer.from(stored.data, "base64"));
    }
    return stored.data || null;
  } catch (_) {
    return null;
  }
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
    jvmArgs: "",
    gameDir: path.join(app.getPath("appData"), ".minecraft"),
    windowWidth: 1280,
    windowHeight: 720,
    fullscreen: false,
    closeOnLaunch: false,
    autoSwitchConsole: true,
    account: null,
  };
}

function saveSettings(data) {
  fs.mkdirSync(getDataRoot(), { recursive: true });
  fs.writeFileSync(getSettingsPath(), JSON.stringify(data, null, 2), "utf8");
}

function sanitizeAccountForUI(account) {
  if (!account) return null;
  return {
    type: account.type,
    name: account.name,
    uuid: account.uuid,
  };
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

function findJava8Executables() {
  const roots = [
    "C:\\Program Files\\Eclipse Adoptium",
    "C:\\Program Files\\Java",
    "C:\\Program Files\\Zulu",
    "C:\\Program Files\\Microsoft",
    "C:\\Program Files (x86)\\Java",
  ];
  for (const root of roots) {
    if (!fs.existsSync(root)) continue;
    try {
      const dirs = fs.readdirSync(root, { withFileTypes: true }).filter((d) => d.isDirectory());
      for (const dir of dirs) {
        const name = dir.name.toLowerCase();
        if (name.includes("8") || name.includes("1.8")) {
          const javaw = path.join(root, dir.name, "bin", "javaw.exe");
          if (fs.existsSync(javaw)) return javaw;
          const java = path.join(root, dir.name, "bin", "java.exe");
          if (fs.existsSync(java)) return java;
        }
      }
    } catch (_) {}
  }
  return null;
}

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 980,
    height: 640,
    minWidth: 740,
    minHeight: 520,
    resizable: true,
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
ipcMain.on("window-maximize", () => {
  if (!mainWindow) return;
  if (mainWindow.isMaximized()) {
    mainWindow.unmaximize();
  } else {
    mainWindow.maximize();
  }
});
ipcMain.on("window-close", () => app.quit());

ipcMain.handle("get-settings", () => {
  const settings = loadSettings();
  return {
    ...settings,
    account: sanitizeAccountForUI(settings.account),
  };
});

ipcMain.handle("save-settings", (_, partial) => {
  const current = loadSettings();
  const merged = {
    ...current,
    ...partial,
    account: current.account,
  };
  saveSettings(merged);
  return {
    ...merged,
    account: sanitizeAccountForUI(merged.account),
  };
});

ipcMain.handle("restore-session", async () => {
  const settings = loadSettings();
  if (!settings.account) {
    return { ok: false };
  }
  if (settings.account.type === "offline") {
    cachedAuth = Authenticator.getAuth(settings.account.name);
    return { ok: true, account: sanitizeAccountForUI(settings.account) };
  }
  if (settings.account.type === "microsoft") {
    const refreshToken = decodeSecret(settings.account.refreshToken);
    if (!refreshToken) {
      return { ok: false, reason: "Missing saved token" };
    }
    try {
      const authManager = new Auth("select_account");
      const xboxManager = await authManager.refresh(refreshToken);
      const token = await xboxManager.getMinecraft();
      cachedAuth = token.mclc();
      settings.account = {
        type: "microsoft",
        name: token.profile.name,
        uuid: token.profile.id,
        refreshToken: encodeSecret(xboxManager.save()),
      };
      saveSettings(settings);
      return { ok: true, account: sanitizeAccountForUI(settings.account) };
    } catch (err) {
      return { ok: false, reason: err.message };
    }
  }
  return { ok: false };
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
    refreshToken: encodeSecret(xboxManager.save()),
  };
  const settings = loadSettings();
  settings.account = account;
  saveSettings(settings);
  return sanitizeAccountForUI(account);
});

ipcMain.handle("login-offline", (_, username) => {
  const cleanName = (username || "Player").trim().slice(0, 16) || "Player";
  cachedAuth = Authenticator.getAuth(cleanName);
  const account = { type: "offline", name: cleanName, uuid: cachedAuth.uuid };
  const settings = loadSettings();
  settings.account = account;
  saveSettings(settings);
  return sanitizeAccountForUI(account);
});

ipcMain.handle("logout", () => {
  cachedAuth = null;
  const settings = loadSettings();
  settings.account = null;
  saveSettings(settings);
  return true;
});

ipcMain.handle("detect-java8", () => {
  return findJava8Executables();
});

ipcMain.handle("open-folder", async (_, kind, customGameDir) => {
  const settings = loadSettings();
  const baseDir = (customGameDir || settings.gameDir || path.join(app.getPath("appData"), ".minecraft")).trim();
  let target = baseDir;
  if (kind === "zylosh") {
    target = path.join(baseDir, "zyloshclient");
  } else if (kind === "screenshots") {
    target = path.join(baseDir, "zyloshclient", "screenshots");
  } else if (kind === "resourcepacks") {
    target = path.join(baseDir, "resourcepacks");
  }
  fs.mkdirSync(target, { recursive: true });
  await shell.openPath(target);
  return target;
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
    const current = loadSettings();
    const settings = { ...current, ...opts, account: current.account };
    saveSettings(settings);

    if (!cachedAuth) {
      if (settings.account && settings.account.type === "offline") {
        cachedAuth = Authenticator.getAuth(settings.account.name);
      } else if (settings.account && settings.account.type === "microsoft") {
        const refreshToken = decodeSecret(settings.account.refreshToken);
        if (refreshToken) {
          sendStatus("Refreshing Microsoft session...");
          const authManager = new Auth("select_account");
          const xboxManager = await authManager.refresh(refreshToken);
          const token = await xboxManager.getMinecraft();
          cachedAuth = token.mclc();
          settings.account.refreshToken = encodeSecret(xboxManager.save());
          saveSettings(settings);
        } else {
          throw new Error("Please sign in with Microsoft or select Offline mode first.");
        }
      } else {
        throw new Error("Please sign in with Microsoft or select Offline mode first.");
      }
    }

    sendStatus("Preparing ZyloshClient...");
    const customId = "ZyloshClient-1.8.9";
    const clientLibDir = path.join(settings.gameDir, "libraries", "fr", "zylosh", "client", "ZyloshClient", "1.0.0");
    const targetJar = path.join(clientLibDir, "ZyloshClient-1.0.0.jar");
    const devJar = path.join(__dirname, "../build/libs/ZyloshClient-1.0.0.jar");

    fs.mkdirSync(clientLibDir, { recursive: true });
    if (fs.existsSync(devJar)) {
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

    const lwPath = path.join(settings.gameDir, "libraries", "net", "minecraft", "launchwrapper", "1.12", "launchwrapper-1.12.jar");
    if (!fs.existsSync(lwPath)) {
      sendLog("[Launcher] Downloading launchwrapper-1.12.jar...");
      await downloadFile("https://libraries.minecraft.net/net/minecraft/launchwrapper/1.12/launchwrapper-1.12.jar", lwPath);
    }

    const asmPath = path.join(settings.gameDir, "libraries", "org", "ow2", "asm", "asm-all", "5.0.3", "asm-all-5.0.3.jar");
    if (!fs.existsSync(asmPath)) {
      sendLog("[Launcher] Downloading asm-all-5.0.3.jar...");
      await downloadFile("https://repo1.maven.org/maven2/org/ow2/asm/asm-all/5.0.3/asm-all-5.0.3.jar", asmPath);
    }

    const vanillaDir = path.join(settings.gameDir, "versions", "1.8.9");
    const vanillaJsonPath = path.join(vanillaDir, "1.8.9.json");
    const vanillaJarPath = path.join(vanillaDir, "1.8.9.jar");
    if (!fs.existsSync(vanillaJsonPath)) {
      sendLog("[Launcher] Fetching 1.8.9 version manifest...");
      const manifest = await fetchJson("https://launchermeta.mojang.com/mc/game/version_manifest.json");
      const v189 = (manifest.versions || []).find((v) => v.id === "1.8.9");
      if (!v189) throw new Error("Minecraft 1.8.9 not found in Mojang version manifest.");
      const vJson = await fetchJson(v189.url);
      fs.mkdirSync(vanillaDir, { recursive: true });
      fs.writeFileSync(vanillaJsonPath, JSON.stringify(vJson, null, 2), "utf8");
    }

    const customDir = path.join(settings.gameDir, "versions", customId);
    const customJsonPath = path.join(customDir, `${customId}.json`);
    const baseJson = JSON.parse(fs.readFileSync(vanillaJsonPath, "utf8"));
    baseJson.id = "1.8.9";
    baseJson.mainClass = "net.minecraft.launchwrapper.Launch";
    baseJson.libraries = [
      { name: "fr.zylosh.client:ZyloshClient:1.0.0" },
      { name: "net.minecraft:launchwrapper:1.12" },
      { name: "org.ow2.asm:asm-all:5.0.3" },
      ...(baseJson.libraries || []),
    ];
    fs.mkdirSync(customDir, { recursive: true });
    fs.writeFileSync(customJsonPath, JSON.stringify(baseJson, null, 2), "utf8");

    if (!fs.existsSync(vanillaJarPath) && baseJson.downloads?.client?.url) {
      sendLog("[Launcher] Downloading Minecraft 1.8.9 client.jar...");
      await downloadFile(baseJson.downloads.client.url, vanillaJarPath);
    }

    sendStatus("Launching Minecraft 1.8.9...");
    const launcher = new Client();
    const extraJvm = (settings.jvmArgs || "")
      .trim()
      .split(/\s+/)
      .filter(Boolean);

    const launchOpts = {
      authorization: cachedAuth,
      root: settings.gameDir,
      version: {
        number: "1.8.9",
        type: "release",
        custom: customId,
      },
      memory: {
        max: `${settings.ramGb || 4}G`,
        min: "1G",
      },
      window: {
        width: Number(settings.windowWidth) || 1280,
        height: Number(settings.windowHeight) || 720,
        fullscreen: Boolean(settings.fullscreen),
      },
      customArgs: extraJvm,
      customLaunchArgs: ["--tweakClass", TWEAK_CLASS],
      overrides: {
        minecraftJar: vanillaJarPath,
        assetIndex: "1.8",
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
      if (settings.closeOnLaunch && mainWindow && !mainWindow.isDestroyed()) {
        mainWindow.show();
      }
      sendStatus(code !== 0 && code !== null ? "Error" : "Ready");
    });

    await launcher.launch(launchOpts);
    if (settings.closeOnLaunch && mainWindow && !mainWindow.isDestroyed()) {
      mainWindow.hide();
    }
    sendStatus("Running");
    return { ok: true };
  } catch (err) {
    sendLog(`[ERROR] ${err.message}`);
    sendStatus("Error");
    return { ok: false, error: err.message };
  }
});
