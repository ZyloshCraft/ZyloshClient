const { app, BrowserWindow, ipcMain, shell, safeStorage, dialog, clipboard, nativeImage } = require("electron");
const path = require("path");
const fs = require("fs");
const https = require("https");
const zlib = require("zlib");
const { spawn, execFileSync } = require("child_process");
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

function accountKey(acc) {
  return `${acc.type}:${(acc.uuid || acc.name || "").toLowerCase()}`;
}

function loadSettings() {
  let data = {
    ramGb: 4,
    javaPath: "",
    jvmArgs: "",
    gameDir: path.join(app.getPath("appData"), ".minecraft"),
    windowWidth: 1280,
    windowHeight: 720,
    fullscreen: false,
    closeOnLaunch: false,
    autoSwitchConsole: true,
    autoCheckUpdates: true,
    installedTag: `v${app.getVersion()}`,
    totalPlaytimeMs: 0,
    accentColor: "#B4BEFE",
    accounts: [],
    activeAccountKey: null,
  };
  try {
    if (fs.existsSync(getSettingsPath())) {
      const parsed = JSON.parse(fs.readFileSync(getSettingsPath(), "utf8"));
      data = { ...data, ...parsed };
      if (!Array.isArray(data.accounts)) data.accounts = [];
      // Migrate legacy single account field
      if (parsed.account && data.accounts.length === 0) {
        const key = accountKey(parsed.account);
        data.accounts.push({ ...parsed.account, key });
        data.activeAccountKey = key;
        delete data.account;
      }
    }
  } catch (_) {}
  const appTag = `v${app.getVersion()}`;
  if (!data.installedTag || compareTags(appTag, data.installedTag) > 0) {
    data.installedTag = appTag;
  }
  return data;
}

function compareTags(a, b) {
  const pa = String(a || "").replace(/^v/i, "").split(".").map((n) => parseInt(n, 10) || 0);
  const pb = String(b || "").replace(/^v/i, "").split(".").map((n) => parseInt(n, 10) || 0);
  const len = Math.max(pa.length, pb.length);
  for (let i = 0; i < len; i++) {
    const da = pa[i] || 0;
    const db = pb[i] || 0;
    if (da > db) return 1;
    if (da < db) return -1;
  }
  return 0;
}

function saveSettings(data) {
  fs.mkdirSync(getDataRoot(), { recursive: true });
  fs.writeFileSync(getSettingsPath(), JSON.stringify(data, null, 2), "utf8");
}

function sanitizeAccountForUI(acc) {
  if (!acc) return null;
  return {
    key: acc.key || accountKey(acc),
    type: acc.type,
    name: acc.name,
    uuid: acc.uuid,
  };
}

function getActiveAccount(settings) {
  if (!settings.accounts || settings.accounts.length === 0) return null;
  return settings.accounts.find((a) => (a.key || accountKey(a)) === settings.activeAccountKey) || null;
}

function buildSettingsPayload(settings) {
  const active = getActiveAccount(settings);
  return {
    ...settings,
    account: sanitizeAccountForUI(active),
    accounts: (settings.accounts || []).map(sanitizeAccountForUI),
  };
}

function upsertAccount(settings, newAcc) {
  const key = accountKey(newAcc);
  const entry = { ...newAcc, key };
  const idx = settings.accounts.findIndex((a) => (a.key || accountKey(a)) === key);
  if (idx >= 0) {
    settings.accounts[idx] = entry;
  } else {
    settings.accounts.push(entry);
  }
  settings.activeAccountKey = key;
  return entry;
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

function emitProgress(pct, label) {
  if (mainWindow && !mainWindow.isDestroyed()) {
    mainWindow.webContents.send("launch-progress", {
      task: Math.max(0, Math.min(100, pct)),
      total: 100,
      label,
    });
  }
}

function downloadFile(url, dest, label = "Downloading...") {
  return new Promise((resolve, reject) => {
    fs.mkdirSync(path.dirname(dest), { recursive: true });
    https
      .get(url, { headers: { "User-Agent": "ZyloshClient-Launcher/1.0.0" } }, (res) => {
        if (res.statusCode >= 300 && res.statusCode < 400 && res.headers.location) {
          return resolve(downloadFile(res.headers.location, dest, label));
        }
        if (res.statusCode !== 200) {
          return reject(new Error(`Download failed: HTTP ${res.statusCode}`));
        }
        const total = parseInt(res.headers["content-length"] || "0", 10);
        let received = 0;
        const start = Date.now();
        let lastEmit = 0;

        const file = fs.createWriteStream(dest);
        res.on("data", (chunk) => {
          received += chunk.length;
          const now = Date.now();
          if (now - lastEmit >= 100) {
            lastEmit = now;
            const elapsedSec = Math.max(0.1, (now - start) / 1000);
            const speedMb = (received / 1048576 / elapsedSec).toFixed(1);
            if (total > 0) {
              const pct = Math.round((received / total) * 100);
              const recMb = (received / 1048576).toFixed(1);
              const totMb = (total / 1048576).toFixed(1);
              emitProgress(pct, `${label} ${pct}% (${recMb}/${totMb} MB • ${speedMb} MB/s)`);
            } else {
              emitProgress(50, `${label} ${(received / 1048576).toFixed(1)} MB (${speedMb} MB/s)`);
            }
          }
        });
        res.pipe(file);
        file.on("finish", () => {
          emitProgress(100, `${label} 100%`);
          file.close(() => resolve(dest));
        });
        file.on("error", reject);
      })
      .on("error", reject);
  });
}

function findJava8Executables() {
  const roots = [
    process.env.JAVA_HOME ? path.dirname(process.env.JAVA_HOME) : null,
    "C:\\Program Files\\Eclipse Adoptium",
    "C:\\Program Files\\Java",
    "C:\\Program Files\\Zulu",
    "C:\\Program Files\\Microsoft",
    "C:\\Program Files\\AdoptOpenJDK",
    "C:\\Program Files\\Amazon Corretto",
    "C:\\Program Files\\BellSoft",
    "C:\\Program Files (x86)\\Java",
  ].filter(Boolean);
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

function resolveJavaPair(customPath) {
  const raw = (customPath && customPath.trim()) || findJava8Executables();
  if (!raw) {
    return { javaExe: "java", javawExe: "javaw" };
  }
  const lower = raw.toLowerCase();
  if (lower.endsWith("javaw.exe")) {
    const siblingJava = raw.slice(0, -9) + "java.exe";
    return {
      javaExe: fs.existsSync(siblingJava) ? siblingJava : raw,
      javawExe: raw,
    };
  }
  if (lower.endsWith("java.exe")) {
    const siblingJavaw = raw.slice(0, -8) + "javaw.exe";
    return {
      javaExe: raw,
      javawExe: fs.existsSync(siblingJavaw) ? siblingJavaw : raw,
    };
  }
  return { javaExe: raw, javawExe: raw };
}

function getOptionsResourcePacks(optionsPath) {
  if (!fs.existsSync(optionsPath)) return [];
  try {
    const lines = fs.readFileSync(optionsPath, "utf8").split(/\r?\n/);
    const rpLine = lines.find((l) => l.startsWith("resourcePacks:"));
    if (rpLine) {
      return JSON.parse(rpLine.slice("resourcePacks:".length));
    }
  } catch (_) {}
  return [];
}

function setOptionsResourcePacks(optionsPath, packs) {
  let lines = [];
  if (fs.existsSync(optionsPath)) {
    lines = fs.readFileSync(optionsPath, "utf8").split(/\r?\n/);
  }
  const newLine = `resourcePacks:${JSON.stringify(packs)}`;
  const idx = lines.findIndex((l) => l.startsWith("resourcePacks:"));
  if (idx >= 0) {
    lines[idx] = newLine;
  } else {
    lines.push(newLine);
  }
  fs.mkdirSync(path.dirname(optionsPath), { recursive: true });
  fs.writeFileSync(optionsPath, lines.join("\n"), "utf8");
}

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 980,
    height: 640,
    minWidth: 740,
    minHeight: 520,
    resizable: true,
    frame: false,
    backgroundColor: "#181825",
    icon: path.join(__dirname, "assets", "icon.ico"),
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

ipcMain.handle("get-settings", () => buildSettingsPayload(loadSettings()));

ipcMain.handle("save-settings", (_, partial) => {
  const current = loadSettings();
  const merged = {
    ...current,
    ...partial,
    accounts: current.accounts,
    activeAccountKey: current.activeAccountKey,
  };
  saveSettings(merged);
  return buildSettingsPayload(merged);
});

async function resolveAccountAuth(acc, settings) {
  if (!acc) return null;
  if (acc.type === "offline") {
    cachedAuth = Authenticator.getAuth(acc.name);
    return { ok: true, account: sanitizeAccountForUI(acc) };
  }
  if (acc.type === "microsoft") {
    const refreshToken = decodeSecret(acc.refreshToken);
    if (!refreshToken) return { ok: false, reason: "Missing saved token" };
    const authManager = new Auth("select_account");
    const xboxManager = await authManager.refresh(refreshToken);
    const token = await xboxManager.getMinecraft();
    cachedAuth = token.mclc();
    const updated = upsertAccount(settings, {
      type: "microsoft",
      name: token.profile.name,
      uuid: token.profile.id,
      refreshToken: encodeSecret(xboxManager.save()),
    });
    saveSettings(settings);
    return { ok: true, account: sanitizeAccountForUI(updated) };
  }
  return { ok: false };
}

ipcMain.handle("restore-session", async () => {
  const settings = loadSettings();
  const active = getActiveAccount(settings);
  if (!active) return { ok: false };
  try {
    return await resolveAccountAuth(active, settings);
  } catch (err) {
    return { ok: false, reason: err.message };
  }
});

ipcMain.handle("switch-account", async (_, key) => {
  const settings = loadSettings();
  const target = settings.accounts.find((a) => (a.key || accountKey(a)) === key);
  if (!target) return { ok: false, reason: "Account not found" };
  settings.activeAccountKey = key;
  saveSettings(settings);
  cachedAuth = null;
  try {
    const res = await resolveAccountAuth(target, settings);
    return { ...res, accounts: loadSettings().accounts.map(sanitizeAccountForUI) };
  } catch (err) {
    return { ok: false, reason: err.message, accounts: settings.accounts.map(sanitizeAccountForUI) };
  }
});

ipcMain.handle("remove-account", (_, key) => {
  const settings = loadSettings();
  settings.accounts = settings.accounts.filter((a) => (a.key || accountKey(a)) !== key);
  if (settings.activeAccountKey === key) {
    settings.activeAccountKey = settings.accounts[0]?.key || null;
    cachedAuth = null;
  }
  saveSettings(settings);
  return buildSettingsPayload(settings);
});

ipcMain.handle("login-microsoft", async () => {
  const authManager = new Auth("select_account");
  const xboxManager = await authManager.launch("electron");
  const token = await xboxManager.getMinecraft();
  cachedAuth = token.mclc();

  const settings = loadSettings();
  upsertAccount(settings, {
    type: "microsoft",
    name: token.profile.name,
    uuid: token.profile.id,
    refreshToken: encodeSecret(xboxManager.save()),
  });
  saveSettings(settings);
  return buildSettingsPayload(settings);
});

ipcMain.handle("login-offline", (_, username) => {
  const cleanName = (username || "Player").trim().slice(0, 16) || "Player";
  cachedAuth = Authenticator.getAuth(cleanName);
  const settings = loadSettings();
  upsertAccount(settings, { type: "offline", name: cleanName, uuid: cachedAuth.uuid });
  saveSettings(settings);
  return buildSettingsPayload(settings);
});

ipcMain.handle("logout", () => {
  const settings = loadSettings();
  const key = settings.activeAccountKey;
  if (key) {
    settings.accounts = settings.accounts.filter((a) => (a.key || accountKey(a)) !== key);
  }
  settings.activeAccountKey = settings.accounts[0]?.key || null;
  cachedAuth = null;
  saveSettings(settings);
  return buildSettingsPayload(settings);
});

ipcMain.handle("detect-java8", () => findJava8Executables());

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

const packIconCache = new Map();

function extractZipPackPng(zipPath) {
  const buf = fs.readFileSync(zipPath);
  const minEocd = Math.max(0, buf.length - 65557);
  let eocdOffset = -1;
  for (let i = buf.length - 22; i >= minEocd; i--) {
    if (buf.readUInt32LE(i) === 0x06054b50) {
      eocdOffset = i;
      break;
    }
  }
  if (eocdOffset < 0) return null;

  const totalEntries = buf.readUInt16LE(eocdOffset + 10);
  let cdOffset = buf.readUInt32LE(eocdOffset + 16);

  for (let i = 0; i < totalEntries && cdOffset + 46 <= buf.length; i++) {
    if (buf.readUInt32LE(cdOffset) !== 0x02014b50) break;
    const compression = buf.readUInt16LE(cdOffset + 10);
    const compressedSize = buf.readUInt32LE(cdOffset + 20);
    const nameLen = buf.readUInt16LE(cdOffset + 28);
    const extraLen = buf.readUInt16LE(cdOffset + 30);
    const commentLen = buf.readUInt16LE(cdOffset + 32);
    const localHeaderOffset = buf.readUInt32LE(cdOffset + 42);
    const entryName = buf
      .toString("utf8", cdOffset + 46, cdOffset + 46 + nameLen)
      .replace(/^\.?\//, "")
      .toLowerCase();

    if (entryName === "pack.png" && localHeaderOffset + 30 <= buf.length) {
      if (buf.readUInt32LE(localHeaderOffset) !== 0x04034b50) return null;
      const lNameLen = buf.readUInt16LE(localHeaderOffset + 26);
      const lExtraLen = buf.readUInt16LE(localHeaderOffset + 28);
      const dataStart = localHeaderOffset + 30 + lNameLen + lExtraLen;
      const slice = buf.subarray(dataStart, dataStart + compressedSize);
      const out = compression === 0 ? slice : compression === 8 ? zlib.inflateRawSync(slice) : null;
      return out ? `data:image/png;base64,${out.toString("base64")}` : null;
    }
    cdOffset += 46 + nameLen + extraLen + commentLen;
  }
  return null;
}

function getPackIconDataUrl(fullPath, isDirectory) {
  try {
    const stat = fs.statSync(fullPath);
    const cacheKey = `${fullPath}:${stat.mtimeMs}`;
    if (packIconCache.has(cacheKey)) return packIconCache.get(cacheKey);
    let icon = null;
    if (isDirectory) {
      const pngPath = path.join(fullPath, "pack.png");
      if (fs.existsSync(pngPath)) {
        icon = `data:image/png;base64,${fs.readFileSync(pngPath).toString("base64")}`;
      }
    } else if (fullPath.toLowerCase().endsWith(".zip")) {
      icon = extractZipPackPng(fullPath);
    }
    packIconCache.set(cacheKey, icon);
    return icon;
  } catch (_) {
    return null;
  }
}

ipcMain.handle("list-library", (_, customGameDir) => {
  const settings = loadSettings();
  const baseDir = (customGameDir || settings.gameDir || path.join(app.getPath("appData"), ".minecraft")).trim();

  // Resource Packs
  const rpDir = path.join(baseDir, "resourcepacks");
  const optionsPath = path.join(baseDir, "options.txt");
  const activePacks = getOptionsResourcePacks(optionsPath);
  let packs = [];
  if (fs.existsSync(rpDir)) {
    const entries = fs.readdirSync(rpDir, { withFileTypes: true });
    packs = entries
      .filter((e) => e.isDirectory() || e.name.toLowerCase().endsWith(".zip"))
      .map((e) => ({
        name: e.name,
        enabled: activePacks.includes(e.name),
        icon: getPackIconDataUrl(path.join(rpDir, e.name), e.isDirectory()),
      }))
      .sort((a, b) => Number(b.enabled) - Number(a.enabled) || a.name.localeCompare(b.name));
  }

  // ZyloshClient Profiles
  const profDir = path.join(baseDir, "zyloshclient", "profile");
  let profiles = [];
  if (fs.existsSync(profDir)) {
    const files = fs.readdirSync(profDir).filter((f) => f.toLowerCase().endsWith(".json"));
    for (const f of files) {
      let enabledMods = 0;
      let serverIp = "";
      try {
        const parsed = JSON.parse(fs.readFileSync(path.join(profDir, f), "utf8"));
        if (parsed.Mods) {
          enabledMods = Object.values(parsed.Mods).filter((m) => m && m.Toggle === true).length;
        }
        if (parsed["Profile Data"] && parsed["Profile Data"].Server) {
          serverIp = parsed["Profile Data"].Server;
        }
      } catch (_) {}
      profiles.push({
        fileName: f,
        name: f.replace(/\.json$/i, ""),
        isDefault: f === "Default.json",
        enabledMods,
        serverIp,
      });
    }
    profiles.sort((a, b) => Number(b.isDefault) - Number(a.isDefault) || a.name.localeCompare(b.name));
  }

  return { packs, profiles };
});

ipcMain.handle("toggle-resource-pack", (_, customGameDir, packName) => {
  const settings = loadSettings();
  const baseDir = (customGameDir || settings.gameDir || path.join(app.getPath("appData"), ".minecraft")).trim();
  const optionsPath = path.join(baseDir, "options.txt");
  const active = getOptionsResourcePacks(optionsPath);
  const idx = active.indexOf(packName);
  if (idx >= 0) {
    active.splice(idx, 1);
  } else {
    active.push(packName);
  }
  setOptionsResourcePacks(optionsPath, active);
  return active;
});

ipcMain.handle("install-resource-packs", (_, customGameDir, filePaths) => {
  const settings = loadSettings();
  const baseDir = (customGameDir || settings.gameDir || path.join(app.getPath("appData"), ".minecraft")).trim();
  const rpDir = path.join(baseDir, "resourcepacks");
  fs.mkdirSync(rpDir, { recursive: true });
  let added = 0;
  for (const src of filePaths || []) {
    if (typeof src !== "string" || !src.toLowerCase().endsWith(".zip") || !fs.existsSync(src)) continue;
    const dest = path.join(rpDir, path.basename(src));
    fs.copyFileSync(src, dest);
    added++;
  }
  return { ok: true, added };
});

ipcMain.handle("delete-resource-pack", (_, customGameDir, packName) => {
  const settings = loadSettings();
  const baseDir = (customGameDir || settings.gameDir || path.join(app.getPath("appData"), ".minecraft")).trim();
  const optionsPath = path.join(baseDir, "options.txt");
  const active = getOptionsResourcePacks(optionsPath).filter((p) => p !== packName);
  setOptionsResourcePacks(optionsPath, active);
  const target = path.join(baseDir, "resourcepacks", path.basename(packName));
  if (fs.existsSync(target)) {
    fs.rmSync(target, { recursive: true, force: true });
  }
  return { ok: true };
});

ipcMain.handle("disable-all-packs", (_, customGameDir) => {
  const settings = loadSettings();
  const baseDir = (customGameDir || settings.gameDir || path.join(app.getPath("appData"), ".minecraft")).trim();
  setOptionsResourcePacks(path.join(baseDir, "options.txt"), []);
  return { ok: true };
});

ipcMain.handle("list-screenshots", (_, customGameDir) => {
  const settings = loadSettings();
  const baseDir = (customGameDir || settings.gameDir || path.join(app.getPath("appData"), ".minecraft")).trim();
  const shotsDir = path.join(baseDir, "screenshots");
  if (!fs.existsSync(shotsDir)) return { ok: true, screenshots: [] };
  const files = fs
    .readdirSync(shotsDir)
    .filter((f) => /\.(png|jpe?g)$/i.test(f))
    .map((f) => {
      const fullPath = path.join(shotsDir, f);
      const stat = fs.statSync(fullPath);
      return { name: f, path: fullPath, mtimeMs: stat.mtimeMs };
    })
    .sort((a, b) => b.mtimeMs - a.mtimeMs)
    .slice(0, 60);

  const screenshots = files.map((f) => {
    let thumbUrl = "";
    try {
      const img = nativeImage.createFromPath(f.path);
      if (!img.isEmpty()) {
        thumbUrl = img.resize({ width: 420 }).toDataURL();
      }
    } catch (_) {}
    return { ...f, thumbUrl };
  });
  return { ok: true, screenshots };
});

ipcMain.handle("read-screenshot-full", (_, filePath) => {
  try {
    if (!filePath || !fs.existsSync(filePath)) return { ok: false };
    const ext = path.extname(filePath).toLowerCase() === ".png" ? "png" : "jpeg";
    return { ok: true, dataUrl: `data:image/${ext};base64,${fs.readFileSync(filePath).toString("base64")}` };
  } catch (err) {
    return { ok: false, error: err.message };
  }
});

ipcMain.handle("copy-screenshot", (_, filePath) => {
  try {
    if (!filePath || !fs.existsSync(filePath)) return { ok: false, error: "File not found" };
    const elec = require("electron");
    if (elec.clipboard && typeof elec.clipboard.writeImage === "function") {
      const img = elec.nativeImage.createFromPath(filePath);
      if (!img.isEmpty()) {
        elec.clipboard.writeImage(img);
        return { ok: true };
      }
    }
    const safePath = filePath.replace(/'/g, "''");
    execFileSync("powershell.exe", [
      "-NoProfile",
      "-STA",
      "-Command",
      `Add-Type -AssemblyName System.Windows.Forms; Add-Type -AssemblyName System.Drawing; [System.Windows.Forms.Clipboard]::SetImage([System.Drawing.Image]::FromFile('${safePath}'))`,
    ]);
    return { ok: true };
  } catch (err) {
    return { ok: false, error: err.message };
  }
});

ipcMain.handle("delete-screenshot", (_, filePath) => {
  try {
    if (filePath && fs.existsSync(filePath)) fs.unlinkSync(filePath);
    return { ok: true };
  } catch (err) {
    return { ok: false, error: err.message };
  }
});

function crc32(buf) {
  let crc = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    crc ^= buf[i];
    for (let j = 0; j < 8; j++) {
      crc = (crc >>> 1) ^ (crc & 1 ? 0xedb88320 : 0);
    }
  }
  return (crc ^ 0xffffffff) >>> 0;
}

function createZipBuffer(entries) {
  const localParts = [];
  const centralParts = [];
  let offset = 0;
  for (const { name, data } of entries) {
    const nameBuf = Buffer.from(name.replace(/\\/g, "/"), "utf8");
    const crc = crc32(data);
    const compressed = zlib.deflateRawSync(data);
    const local = Buffer.alloc(30 + nameBuf.length);
    local.writeUInt32LE(0x04034b50, 0);
    local.writeUInt16LE(20, 4);
    local.writeUInt16LE(0, 6);
    local.writeUInt16LE(8, 8);
    local.writeUInt16LE(0, 10);
    local.writeUInt16LE(0, 12);
    local.writeUInt32LE(crc, 14);
    local.writeUInt32LE(compressed.length, 18);
    local.writeUInt32LE(data.length, 22);
    local.writeUInt16LE(nameBuf.length, 26);
    local.writeUInt16LE(0, 28);
    nameBuf.copy(local, 30);
    localParts.push(local, compressed);

    const central = Buffer.alloc(46 + nameBuf.length);
    central.writeUInt32LE(0x02014b50, 0);
    central.writeUInt16LE(20, 4);
    central.writeUInt16LE(20, 6);
    central.writeUInt16LE(0, 8);
    central.writeUInt16LE(8, 10);
    central.writeUInt16LE(0, 12);
    central.writeUInt16LE(0, 14);
    central.writeUInt32LE(crc, 16);
    central.writeUInt32LE(compressed.length, 20);
    central.writeUInt32LE(data.length, 24);
    central.writeUInt16LE(nameBuf.length, 28);
    central.writeUInt16LE(0, 30);
    central.writeUInt16LE(0, 32);
    central.writeUInt16LE(0, 34);
    central.writeUInt16LE(0, 36);
    central.writeUInt32LE(0, 38);
    central.writeUInt32LE(offset, 42);
    nameBuf.copy(central, 46);
    centralParts.push(central);
    offset += local.length + compressed.length;
  }
  const cdBuf = Buffer.concat(centralParts);
  const eocd = Buffer.alloc(22);
  eocd.writeUInt32LE(0x06054b50, 0);
  eocd.writeUInt16LE(0, 4);
  eocd.writeUInt16LE(0, 6);
  eocd.writeUInt16LE(entries.length, 8);
  eocd.writeUInt16LE(entries.length, 10);
  eocd.writeUInt32LE(cdBuf.length, 12);
  eocd.writeUInt32LE(offset, 16);
  eocd.writeUInt16LE(0, 20);
  return Buffer.concat([...localParts, cdBuf, eocd]);
}

function collectFilesRecursive(dir, relPrefix, out) {
  if (!fs.existsSync(dir)) return;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    const rel = `${relPrefix}/${entry.name}`;
    if (entry.isDirectory()) {
      collectFilesRecursive(full, rel, out);
    } else {
      out.push({ name: rel, data: fs.readFileSync(full) });
    }
  }
}

ipcMain.handle("export-backup", async (_, customGameDir) => {
  try {
    const settings = loadSettings();
    const baseDir = (customGameDir || settings.gameDir || path.join(app.getPath("appData"), ".minecraft")).trim();
    const stamp = new Date().toISOString().slice(0, 10);
    const res = await dialog.showSaveDialog(mainWindow, {
      title: "Export ZyloshClient Backup",
      defaultPath: path.join(app.getPath("desktop"), `ZyloshClient-Backup-${stamp}.zip`),
      filters: [{ name: "ZIP Archive", extensions: ["zip"] }],
    });
    if (res.canceled || !res.filePath) return { ok: false, canceled: true };

    const entries = [];
    collectFilesRecursive(path.join(baseDir, "zyloshclient", "profile"), "zyloshclient/profile", entries);
    collectFilesRecursive(path.join(baseDir, "zyloshclient", "capes"), "zyloshclient/capes", entries);
    for (const cfg of ["options.txt", "optionsof.txt"]) {
      const p = path.join(baseDir, cfg);
      if (fs.existsSync(p)) entries.push({ name: cfg, data: fs.readFileSync(p) });
    }
    if (entries.length === 0) return { ok: false, error: "Nothing to export in .minecraft" };
    fs.writeFileSync(res.filePath, createZipBuffer(entries));
    return { ok: true, filePath: res.filePath, count: entries.length };
  } catch (err) {
    return { ok: false, error: err.message };
  }
});

ipcMain.handle("import-backup", async (_, customGameDir) => {
  try {
    const settings = loadSettings();
    const baseDir = (customGameDir || settings.gameDir || path.join(app.getPath("appData"), ".minecraft")).trim();
    const res = await dialog.showOpenDialog(mainWindow, {
      title: "Import ZyloshClient Backup",
      filters: [{ name: "ZIP Archive", extensions: ["zip"] }],
      properties: ["openFile"],
    });
    if (res.canceled || !res.filePaths || !res.filePaths[0]) return { ok: false, canceled: true };

    const buf = fs.readFileSync(res.filePaths[0]);
    const minEocd = Math.max(0, buf.length - 65557);
    let eocdOffset = -1;
    for (let i = buf.length - 22; i >= minEocd; i--) {
      if (buf.readUInt32LE(i) === 0x06054b50) {
        eocdOffset = i;
        break;
      }
    }
    if (eocdOffset < 0) return { ok: false, error: "Invalid ZIP archive" };

    const totalEntries = buf.readUInt16LE(eocdOffset + 10);
    let cdOffset = buf.readUInt32LE(eocdOffset + 16);
    let restored = 0;

    for (let i = 0; i < totalEntries && cdOffset + 46 <= buf.length; i++) {
      if (buf.readUInt32LE(cdOffset) !== 0x02014b50) break;
      const compression = buf.readUInt16LE(cdOffset + 10);
      const compressedSize = buf.readUInt32LE(cdOffset + 20);
      const nameLen = buf.readUInt16LE(cdOffset + 28);
      const extraLen = buf.readUInt16LE(cdOffset + 30);
      const commentLen = buf.readUInt16LE(cdOffset + 32);
      const localHeaderOffset = buf.readUInt32LE(cdOffset + 42);
      const rawName = buf.toString("utf8", cdOffset + 46, cdOffset + 46 + nameLen).replace(/\\/g, "/");
      cdOffset += 46 + nameLen + extraLen + commentLen;

      if (rawName.endsWith("/") || rawName.includes("..")) continue;
      const allowed =
        rawName.startsWith("zyloshclient/") ||
        rawName === "options.txt" ||
        rawName === "optionsof.txt";
      if (!allowed || localHeaderOffset + 30 > buf.length) continue;
      if (buf.readUInt32LE(localHeaderOffset) !== 0x04034b50) continue;

      const lNameLen = buf.readUInt16LE(localHeaderOffset + 26);
      const lExtraLen = buf.readUInt16LE(localHeaderOffset + 28);
      const dataStart = localHeaderOffset + 30 + lNameLen + lExtraLen;
      const slice = buf.subarray(dataStart, dataStart + compressedSize);
      const out = compression === 0 ? slice : compression === 8 ? zlib.inflateRawSync(slice) : null;
      if (!out) continue;

      const destPath = path.resolve(baseDir, rawName);
      if (!destPath.startsWith(path.resolve(baseDir))) continue;
      fs.mkdirSync(path.dirname(destPath), { recursive: true });
      fs.writeFileSync(destPath, out);
      restored++;
    }
    return { ok: true, count: restored };
  } catch (err) {
    return { ok: false, error: err.message };
  }
});

ipcMain.handle("activate-profile", (_, customGameDir, fileName) => {
  const settings = loadSettings();
  const baseDir = (customGameDir || settings.gameDir || path.join(app.getPath("appData"), ".minecraft")).trim();
  const profDir = path.join(baseDir, "zyloshclient", "profile");
  const src = path.join(profDir, fileName);
  const dest = path.join(profDir, "Default.json");
  if (!fs.existsSync(src)) return { ok: false, error: "Profile not found" };
  fs.copyFileSync(src, dest);
  return { ok: true };
});

ipcMain.handle("delete-profile", (_, customGameDir, fileName) => {
  if (fileName === "Default.json") return { ok: false, error: "Cannot delete Default.json" };
  const settings = loadSettings();
  const baseDir = (customGameDir || settings.gameDir || path.join(app.getPath("appData"), ".minecraft")).trim();
  const target = path.join(baseDir, "zyloshclient", "profile", fileName);
  if (fs.existsSync(target)) fs.unlinkSync(target);
  return { ok: true };
});

async function fetchLatestRelease() {
  try {
    return await fetchJson(`https://api.github.com/repos/${GITHUB_REPO}/releases/latest`);
  } catch (err) {
    if (String(err.message).includes("404")) {
      try {
        const list = await fetchJson(`https://api.github.com/repos/${GITHUB_REPO}/releases?per_page=1`);
        if (Array.isArray(list) && list.length > 0) {
          return list[0];
        }
        return null;
      } catch (_) {
        return null;
      }
    }
    throw err;
  }
}

ipcMain.handle("check-release", async () => {
  try {
    const settings = loadSettings();
    const installedTag = settings.installedTag || `v${app.getVersion()}`;
    const release = await fetchLatestRelease();
    if (!release) {
      return {
        ok: true,
        noReleases: true,
        hasUpdate: false,
        tag: installedTag,
        installedTag,
        jarUrl: null,
        jarName: null,
      };
    }
    const jarAsset = (release.assets || []).find((a) => a.name.endsWith(".jar"));
    const exeAsset = (release.assets || []).find(
      (a) => a.name.endsWith(".exe") && !a.name.includes("__uninstaller")
    );
    const hasUpdate =
      compareTags(release.tag_name, installedTag) > 0 ||
      compareTags(release.tag_name, `v${app.getVersion()}`) > 0;
    return {
      ok: true,
      noReleases: false,
      hasUpdate,
      tag: release.tag_name,
      installedTag,
      url: release.html_url,
      jarUrl: jarAsset ? jarAsset.browser_download_url : null,
      jarName: jarAsset ? jarAsset.name : null,
      exeUrl: exeAsset ? exeAsset.browser_download_url : null,
      exeName: exeAsset ? exeAsset.name : null,
    };
  } catch (err) {
    return { ok: false, error: err.message };
  }
});

ipcMain.handle("update-client", async (_, customGameDir) => {
  try {
    const settings = loadSettings();
    const baseDir = (customGameDir || settings.gameDir || path.join(app.getPath("appData"), ".minecraft")).trim();
    const release = await fetchLatestRelease();
    if (!release) {
      return { ok: false, error: "No GitHub Release published yet" };
    }
    const jarAsset = (release.assets || []).find((a) => a.name.endsWith(".jar"));
    const exeAsset = (release.assets || []).find(
      (a) => a.name.endsWith(".exe") && !a.name.includes("__uninstaller")
    );
    if (!jarAsset && !exeAsset) {
      return { ok: false, error: "No update assets found in latest GitHub Release" };
    }
    if (jarAsset) {
      const clientLibDir = path.join(baseDir, "libraries", "fr", "zylosh", "client", "ZyloshClient", "1.0.0");
      const targetJar = path.join(clientLibDir, "ZyloshClient-1.0.0.jar");
      await downloadFile(jarAsset.browser_download_url, targetJar, `Updating ${release.tag_name} client...`);
    }
    let installerLaunched = false;
    if (exeAsset && compareTags(release.tag_name, `v${app.getVersion()}`) > 0) {
      const installerPath = path.join(app.getPath("temp"), exeAsset.name);
      await downloadFile(exeAsset.browser_download_url, installerPath, `Downloading ${exeAsset.name}...`);
      const openErr = await shell.openPath(installerPath);
      if (openErr) {
        const child = spawn("cmd.exe", ["/c", "start", "", installerPath], { detached: true, stdio: "ignore" });
        child.unref();
      }
      installerLaunched = true;
      settings.installedTag = release.tag_name;
      saveSettings(settings);
      setTimeout(() => app.quit(), 1000);
    } else {
      settings.installedTag = release.tag_name;
      saveSettings(settings);
    }

    return { ok: true, tag: release.tag_name, installerLaunched };
  } catch (err) {
    return { ok: false, error: err.message };
  }
});

ipcMain.handle("clear-client-cache", (_, customGameDir) => {
  const settings = loadSettings();
  const baseDir = (customGameDir || settings.gameDir || path.join(app.getPath("appData"), ".minecraft")).trim();
  const clientLibDir = path.join(baseDir, "libraries", "fr", "zylosh", "client", "ZyloshClient");
  const customDir = path.join(baseDir, "versions", "ZyloshClient-1.8.9");
  try {
    if (fs.existsSync(clientLibDir)) fs.rmSync(clientLibDir, { recursive: true, force: true });
    if (fs.existsSync(customDir)) fs.rmSync(customDir, { recursive: true, force: true });
    return { ok: true };
  } catch (err) {
    return { ok: false, error: err.message };
  }
});

ipcMain.handle("launch-game", async (_, opts) => {
  const sendLog = (msg) => mainWindow?.webContents.send("launch-log", msg);
  const sendStatus = (status) => mainWindow?.webContents.send("launch-status", status);

  try {
    const current = loadSettings();
    const settings = {
      ...current,
      ...opts,
      accounts: current.accounts,
      activeAccountKey: current.activeAccountKey,
    };
    saveSettings(settings);

    const active = getActiveAccount(settings);
    if (!cachedAuth) {
      if (!active) {
        throw new Error("Please sign in with Microsoft or select Offline mode first.");
      }
      if (active.type === "microsoft") {
        sendStatus("Refreshing Microsoft session...");
      }
      const res = await resolveAccountAuth(active, settings);
      if (!res || !res.ok) {
        throw new Error("Please sign in with Microsoft or select Offline mode first.");
      }
    }

    sendStatus("Preparing ZyloshClient...");
    const customId = "ZyloshClient-1.8.9";
    const clientLibDir = path.join(settings.gameDir, "libraries", "fr", "zylosh", "client", "ZyloshClient", "1.0.0");
    const targetJar = path.join(clientLibDir, "ZyloshClient-1.0.0.jar");
    const libsDir = path.join(__dirname, "../build/libs");
    let devJar = null;
    if (fs.existsSync(libsDir)) {
      const jars = fs.readdirSync(libsDir).filter((f) => /^ZyloshClient-.*\.jar$/i.test(f));
      if (jars.length > 0) devJar = path.join(libsDir, jars[0]);
    }

    fs.mkdirSync(clientLibDir, { recursive: true });
    if (devJar && fs.existsSync(devJar)) {
      fs.copyFileSync(devJar, targetJar);
      sendLog(`[Launcher] Using local build: ${devJar}`);
      emitProgress(25, "Using local build...");
    } else if (!fs.existsSync(targetJar)) {
      sendLog("[Launcher] Checking GitHub Releases for ZyloshClient...");
      const release = await fetchLatestRelease();
      if (!release) {
        throw new Error("No GitHub Release published yet. Push a v* tag (e.g. v1.0.0) to publish ZyloshClient.jar.");
      }
      const jarAsset = (release.assets || []).find((a) => a.name.endsWith(".jar"));
      if (!jarAsset) {
        throw new Error("No ZyloshClient .jar asset found in the latest GitHub Release.");
      }
      sendLog(`[Launcher] Downloading ${jarAsset.name}...`);
      await downloadFile(jarAsset.browser_download_url, targetJar, "Downloading ZyloshClient...");
      settings.installedTag = release.tag_name;
      saveSettings(settings);
    }

    const lwPath = path.join(settings.gameDir, "libraries", "net", "minecraft", "launchwrapper", "1.12", "launchwrapper-1.12.jar");
    if (!fs.existsSync(lwPath)) {
      sendLog("[Launcher] Downloading launchwrapper-1.12.jar...");
      await downloadFile("https://libraries.minecraft.net/net/minecraft/launchwrapper/1.12/launchwrapper-1.12.jar", lwPath, "Downloading LaunchWrapper...");
    }

    const asmPath = path.join(settings.gameDir, "libraries", "org", "ow2", "asm", "asm-all", "5.0.3", "asm-all-5.0.3.jar");
    if (!fs.existsSync(asmPath)) {
      sendLog("[Launcher] Downloading asm-all-5.0.3.jar...");
      await downloadFile("https://repo1.maven.org/maven2/org/ow2/asm/asm-all/5.0.3/asm-all-5.0.3.jar", asmPath, "Downloading ASM 5.0.3...");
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
      await downloadFile(baseJson.downloads.client.url, vanillaJarPath, "Downloading Minecraft 1.8.9...");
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

    const { javaExe, javawExe } = resolveJavaPair(settings.javaPath);
    launchOpts.javaPath = javaExe;

    let sessionStartMs = null;
    launcher.on("debug", (e) => {
      if (typeof e === "string" && e.includes("Using Java version") && javawExe && launcher.options) {
        launcher.options.javaPath = javawExe;
      }
      sendLog(`[DEBUG] ${e}`);
    });
    launcher.on("data", (e) => sendLog(e.toString()));
    launcher.on("progress", (e) => {
      if (e && e.total > 0) {
        const pct = Math.min(100, Math.round((e.task / e.total) * 100));
        emitProgress(pct, `${e.type || "Assets"} ${pct}%`);
      }
    });
    launcher.on("close", (code) => {
      sendLog(`[Launcher] Game exited with code ${code}`);
      if (sessionStartMs) {
        const elapsed = Math.max(0, Date.now() - sessionStartMs);
        const latest = loadSettings();
        latest.totalPlaytimeMs = (latest.totalPlaytimeMs || 0) + elapsed;
        saveSettings(latest);
        mainWindow?.webContents.send("playtime-updated", latest.totalPlaytimeMs);
        sessionStartMs = null;
      }
      if (settings.closeOnLaunch && mainWindow && !mainWindow.isDestroyed()) {
        mainWindow.show();
      }
      sendStatus(code !== 0 && code !== null ? "Error" : "Ready");
    });

    await launcher.launch(launchOpts);
    sessionStartMs = Date.now();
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
