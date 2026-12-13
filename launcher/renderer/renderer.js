const $ = (id) => document.getElementById(id);

const tabs = document.querySelectorAll(".rail-tab");
const sidebarRail = $("sidebar-rail");
const btnToggleRail = $("btn-toggle-rail");
const railIndicator = $("rail-indicator");
const views = {
  home: $("view-home"),
  library: $("view-library"),
  screenshots: $("view-screenshots"),
  settings: $("view-settings"),
  console: $("view-console"),
};

const statusDot = $("status-dot");
const btnPlay = $("btn-play");
const btnUpdateAvailable = $("btn-update-available");
const heroProgressWrap = $("hero-progress-wrap");
const heroProgressLabel = $("hero-progress-label");
const progressFill = $("progress-fill");

const packsList = $("packs-list");
const packsCard = $("packs-card");
const packsDropOverlay = $("packs-drop-overlay");
const btnDisableAllPacks = $("btn-disable-all-packs");
const packsSearch = $("packs-search");
const packsFilterBtns = document.querySelectorAll("[data-pack-filter]");
const profilesList = $("profiles-list");

const screenshotsGrid = $("screenshots-grid");
const btnRefreshShots = $("btn-refresh-shots");
const btnOpenShotsFolder = $("btn-open-shots-folder");
const shotLightbox = $("shot-lightbox");
const shotLightboxTitle = $("shot-lightbox-title");
const shotLightboxImg = $("shot-lightbox-img");
const btnShotCopy = $("btn-shot-copy");
const btnShotDelete = $("btn-shot-delete");
const btnShotClose = $("btn-shot-close");

const accentSwatches = document.querySelectorAll(".accent-swatch");
const btnExportBackup = $("btn-export-backup");
const btnImportBackup = $("btn-import-backup");
const crashBanner = $("crash-banner");
const crashBannerTitle = $("crash-banner-title");
const crashBannerDesc = $("crash-banner-desc");
const btnCrashAction = $("btn-crash-action");
const btnRefreshLib = $("btn-refresh-lib");
const btnCheckUpdates = $("btn-check-updates");
const libUpdateBox = $("lib-update-progress");
const libProgressFill = $("lib-progress-fill");
const libProgressLabel = $("lib-progress-label");

const ramSlider = $("ram-slider");
const ramValue = $("ram-value");
const javaPath = $("java-path");
const jvmArgs = $("jvm-args");
const gameDir = $("game-dir");
const winWidth = $("win-width");
const winHeight = $("win-height");
const toggleFullscreen = $("toggle-fullscreen");
const toggleCloseOnLaunch = $("toggle-close-on-launch");
const toggleAutoConsole = $("toggle-auto-console");
const toggleAutoUpdates = $("toggle-auto-updates");
const btnDetectJava = $("btn-detect-java");
const btnClearCache = $("btn-clear-cache");
const btnResetSettings = $("btn-reset-settings");
const btnSettingsCheckUpdates = $("btn-settings-check-updates");
const settingsUpdateStatus = $("settings-update-status");

const consoleEl = $("console");
const btnCopyLog = $("btn-copy-log");
const btnClearLog = $("btn-clear-log");

const releaseBadge = $("release-badge");
const heroVer = $("hero-ver");
const heroPlaytimeVal = $("hero-playtime-val");
const changelogTag = $("changelog-tag");

const accountModal = $("account-modal");
const btnAccountModal = $("btn-account-modal");
const btnCloseModal = $("btn-close-modal");
const btnRailLogout = $("btn-rail-logout");
const railAvatar = $("rail-avatar");
const railAvatarFallback = $("rail-avatar-fallback");
const railAccountDot = $("rail-account-dot");
const accountsListEl = $("accounts-list");
const btnMsLogin = $("btn-ms-login");
const btnOffline = $("btn-offline");
const offlineName = $("offline-name");
const toastEl = $("toast");

let toastTimer = null;
const MAX_LOG_LINES = 500;
let logLines = [];
let logFlushPending = false;
let currentAccounts = [];
let currentActiveKey = null;

let currentTabIndex = 0;

function switchTab(tabName) {
  let nextIndex = currentTabIndex;
  tabs.forEach((t) => {
    const isActive = t.dataset.tab === tabName;
    t.classList.toggle("active", isActive);
    if (isActive) {
      nextIndex = Number(t.dataset.index || 0);
      if (railIndicator) {
        railIndicator.style.transform = `translateY(${nextIndex * 50}px)`;
      }
    }
  });
  const dirClass = nextIndex >= currentTabIndex ? "enter-down" : "enter-up";
  currentTabIndex = nextIndex;

  Object.entries(views).forEach(([name, el]) => {
    el.classList.remove("active", "enter-down", "enter-up");
    if (name === tabName) {
      void el.offsetWidth;
      el.classList.add("active", dirClass);
    }
  });
  if (tabName === "library") {
    refreshLibrary();
  } else if (tabName === "screenshots") {
    refreshScreenshots();
  }
}

tabs.forEach((tab) => {
  tab.addEventListener("click", () => switchTab(tab.dataset.tab));
});

function showToast(message) {
  toastEl.textContent = message;
  toastEl.classList.add("visible");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toastEl.classList.remove("visible"), 2200);
}

function setStatus(status) {
  statusDot.classList.remove("busy", "error");
  statusDot.title = status;
  if (status === "Running" || status === "Ready") {
    // Green dot
  } else if (status === "Error" || status === "Auth failed") {
    statusDot.classList.add("error");
  } else {
    statusDot.classList.add("busy");
  }
}

function flushLogs() {
  logFlushPending = false;
  consoleEl.textContent = logLines.length ? `${logLines.join("\n")}\n` : "";
  consoleEl.scrollTop = consoleEl.scrollHeight;
}

function appendLog(line) {
  const parts = String(line).replace(/\r\n/g, "\n").split("\n");
  for (const part of parts) {
    if (part.length > 0) {
      logLines.push(part.length > 2000 ? `${part.slice(0, 2000)}...` : part);
    }
  }
  if (logLines.length > MAX_LOG_LINES) {
    logLines = logLines.slice(-MAX_LOG_LINES);
  }
  if (!logFlushPending) {
    logFlushPending = true;
    requestAnimationFrame(flushLogs);
  }
}

function renderAccountsState(activeAccount, accounts = []) {
  currentAccounts = accounts || [];
  currentActiveKey = activeAccount ? activeAccount.key : null;

  if (!activeAccount) {
    railAvatar.classList.add("hidden");
    railAvatarFallback.classList.remove("hidden");
    railAccountDot.classList.remove("online");
    btnRailLogout.classList.add("hidden");
  } else {
    railAccountDot.classList.add("online");
    btnRailLogout.classList.remove("hidden");
    if (activeAccount.uuid) {
      railAvatar.src = `https://mc-heads.net/avatar/${activeAccount.uuid}/32`;
      railAvatar.classList.remove("hidden");
      railAvatarFallback.classList.add("hidden");
    }
  }

  accountsListEl.innerHTML = "";
  if (currentAccounts.length === 0) {
    const empty = document.createElement("div");
    empty.className = "lib-empty";
    empty.textContent = "No saved accounts yet";
    accountsListEl.appendChild(empty);
    return;
  }

  for (const acc of currentAccounts) {
    const item = document.createElement("div");
    item.className = `acc-item${acc.key === currentActiveKey ? " active" : ""}`;

    const left = document.createElement("div");
    left.className = "acc-item-left";
    const img = document.createElement("img");
    img.className = "rail-avatar";
    img.width = 28;
    img.height = 28;
    img.src = `https://mc-heads.net/avatar/${acc.uuid || "MHF_Steve"}/28`;
    img.alt = "";

    const info = document.createElement("div");
    const n = document.createElement("div");
    n.className = "modal-acc-name";
    n.textContent = acc.name;
    const m = document.createElement("div");
    m.className = "modal-acc-mode";
    m.textContent = `${acc.type === "microsoft" ? "Microsoft" : "Offline"}${acc.key === currentActiveKey ? " • Active" : ""}`;
    info.appendChild(n);
    info.appendChild(m);
    left.appendChild(img);
    left.appendChild(info);

    const rm = document.createElement("button");
    rm.className = "acc-remove";
    rm.title = "Remove account";
    rm.textContent = "✕";
    rm.addEventListener("click", async (e) => {
      e.stopPropagation();
      const updated = await window.zylosh.removeAccount(acc.key);
      renderAccountsState(updated.account, updated.accounts);
    });

    item.appendChild(left);
    item.appendChild(rm);
    item.addEventListener("click", async () => {
      if (acc.key === currentActiveKey) return;
      setStatus("Switching account");
      const res = await window.zylosh.switchAccount(acc.key);
      if (res.ok && res.account) {
        renderAccountsState(res.account, res.accounts || currentAccounts);
        showToast(`Switched to ${res.account.name}`);
      } else {
        showToast(res.reason || "Failed to switch account");
      }
      setStatus("Ready");
    });

    accountsListEl.appendChild(item);
  }
}

let loadedPacks = [];
let packsFilterMode = "all";
let packsSearchQuery = "";

const MC_COLORS = {
  "0": "#6C7086",
  "1": "#5E81AC",
  "2": "#40A02B",
  "3": "#179299",
  "4": "#D20F39",
  "5": "#8839EF",
  "6": "#FE640B",
  "7": "#BAC2DE",
  "8": "#7F849C",
  "9": "#89B4FA",
  "a": "#A6E3A1",
  "b": "#89DCEB",
  "c": "#F38BA8",
  "d": "#F5C2E7",
  "e": "#F9E2AF",
  "f": "#CDD6F4",
};

function stripMinecraftCodes(str) {
  return String(str || "").replace(/§[0-9a-fklmnor]/gi, "");
}

function renderFormattedPackName(container, rawName) {
  const cleanName = String(rawName || "").replace(/\.zip$/i, "");
  const parts = cleanName.split(/(§[0-9a-fklmnor])/gi);
  let color = null;
  let bold = false;
  let italic = false;
  let underline = false;
  let strike = false;

  for (const part of parts) {
    if (!part) continue;
    if (part.length === 2 && part[0] === "§") {
      const code = part[1].toLowerCase();
      if (MC_COLORS[code]) {
        color = MC_COLORS[code];
        bold = false;
        italic = false;
        underline = false;
        strike = false;
      } else if (code === "l") {
        bold = true;
      } else if (code === "o") {
        italic = true;
      } else if (code === "n") {
        underline = true;
      } else if (code === "m") {
        strike = true;
      } else if (code === "r") {
        color = null;
        bold = false;
        italic = false;
        underline = false;
        strike = false;
      }
      continue;
    }
    const span = document.createElement("span");
    span.textContent = part;
    if (color) span.style.color = color;
    if (bold) span.style.fontWeight = "700";
    if (italic) span.style.fontStyle = "italic";
    const decos = [];
    if (underline) decos.push("underline");
    if (strike) decos.push("line-through");
    if (decos.length) span.style.textDecoration = decos.join(" ");
    container.appendChild(span);
  }
}

function formatPlaytime(ms) {
  const totalMin = Math.floor((Number(ms) || 0) / 60000);
  const hours = Math.floor(totalMin / 60);
  const mins = totalMin % 60;
  return hours > 0 ? `${hours}h ${mins}m` : `${mins}m`;
}

function renderPacks() {
  packsList.innerHTML = "";
  const query = packsSearchQuery.trim().toLowerCase();
  const filtered = loadedPacks.filter((pack) => {
    if (packsFilterMode === "enabled" && !pack.enabled) return false;
    if (query) {
      const plain = stripMinecraftCodes(pack.name).toLowerCase();
      if (!plain.includes(query) && !pack.name.toLowerCase().includes(query)) return false;
    }
    return true;
  });

  if (filtered.length === 0) {
    const empty = document.createElement("div");
    empty.className = "lib-empty";
    empty.textContent =
      loadedPacks.length === 0
        ? "No resource packs found in .minecraft/resourcepacks"
        : "No resource packs match your filter";
    packsList.appendChild(empty);
    return;
  }

  for (const pack of filtered) {
    const row = document.createElement("div");
    row.className = "lib-row";

    if (pack.icon) {
      const img = document.createElement("img");
      img.className = "pack-icon";
      img.src = pack.icon;
      img.alt = "";
      row.appendChild(img);
    } else {
      const fallback = document.createElement("div");
      fallback.className = "pack-icon-fallback";
      fallback.innerHTML =
        '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><path d="m12 3 8 4.5v9L12 21l-8-4.5v-9z"/></svg>';
      row.appendChild(fallback);
    }

    const info = document.createElement("div");
    info.className = "lib-row-info";
    const title = document.createElement("div");
    title.className = "lib-row-title";
    renderFormattedPackName(title, pack.name);
    const sub = document.createElement("div");
    sub.className = "lib-row-sub";
    sub.textContent = pack.enabled ? "Enabled" : "Disabled";
    info.appendChild(title);
    info.appendChild(sub);

    const actionsWrap = document.createElement("div");
    actionsWrap.className = "lib-row-actions";

    const delBtn = document.createElement("button");
    delBtn.className = "pack-delete-btn";
    delBtn.type = "button";
    delBtn.title = "Delete pack";
    delBtn.innerHTML =
      '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M3 6h18M8 6V4h8v2m-1 0v14a1 1 0 0 1-1 1H10a1 1 0 0 1-1-1V6"/></svg>';
    delBtn.addEventListener("click", async () => {
      await window.zylosh.deleteResourcePack(gameDir.value, pack.name);
      showToast("Resource pack deleted");
      refreshLibrary();
    });

    const label = document.createElement("label");
    label.className = "toggle-row";
    const input = document.createElement("input");
    input.type = "checkbox";
    input.className = "toggle-input";
    input.checked = pack.enabled;
    const track = document.createElement("span");
    track.className = "toggle-track";
    input.addEventListener("change", async () => {
      await window.zylosh.toggleResourcePack(gameDir.value, pack.name);
      pack.enabled = input.checked;
      sub.textContent = input.checked ? "Enabled" : "Disabled";
      if (packsFilterMode === "enabled" && !pack.enabled) {
        renderPacks();
      }
    });
    label.appendChild(input);
    label.appendChild(track);

    actionsWrap.appendChild(delBtn);
    actionsWrap.appendChild(label);
    row.appendChild(info);
    row.appendChild(actionsWrap);
    packsList.appendChild(row);
  }
}

async function refreshLibrary() {
  const data = await window.zylosh.listLibrary(gameDir.value);
  loadedPacks = data.packs || [];
  renderPacks();

  profilesList.innerHTML = "";
  if (!data.profiles || data.profiles.length === 0) {
    const empty = document.createElement("div");
    empty.className = "lib-empty";
    empty.textContent = "No ZyloshClient profiles saved yet";
    profilesList.appendChild(empty);
  } else {
    for (const prof of data.profiles) {
      const row = document.createElement("div");
      row.className = "lib-row";
      const info = document.createElement("div");
      info.className = "lib-row-info";
      const title = document.createElement("div");
      title.className = "lib-row-title";
      title.textContent = prof.name;
      const sub = document.createElement("div");
      sub.className = "lib-row-sub";
      sub.textContent = `${prof.enabledMods} mods${prof.isDefault ? " • Active default" : ""}`;
      info.appendChild(title);
      info.appendChild(sub);

      const actions = document.createElement("div");
      actions.className = "lib-row-actions";
      if (!prof.isDefault) {
        const applyBtn = document.createElement("button");
        applyBtn.className = "btn-inline";
        applyBtn.textContent = "Use";
        applyBtn.addEventListener("click", async () => {
          const res = await window.zylosh.activateProfile(gameDir.value, prof.fileName);
          if (res.ok) {
            showToast(`Applied ${prof.name}`);
            refreshLibrary();
          }
        });
        const delBtn = document.createElement("button");
        delBtn.className = "btn-inline danger";
        delBtn.textContent = "Delete";
        delBtn.addEventListener("click", async () => {
          await window.zylosh.deleteProfile(gameDir.value, prof.fileName);
          showToast(`Deleted ${prof.name}`);
          refreshLibrary();
        });
        actions.appendChild(applyBtn);
        actions.appendChild(delBtn);
      }
      row.appendChild(info);
      row.appendChild(actions);
      profilesList.appendChild(row);
    }
  }
}

function collectSettings() {
  return {
    ramGb: Number(ramSlider.value),
    javaPath: javaPath.value,
    jvmArgs: jvmArgs.value,
    gameDir: gameDir.value,
    windowWidth: Number(winWidth.value) || 1280,
    windowHeight: Number(winHeight.value) || 720,
    fullscreen: toggleFullscreen.checked,
    closeOnLaunch: toggleCloseOnLaunch.checked,
    autoSwitchConsole: toggleAutoConsole.checked,
    autoCheckUpdates: toggleAutoUpdates.checked,
    accentColor: currentAccentColor,
  };
}

function persistSettings() {
  window.zylosh.saveSettings(collectSettings());
}

$("btn-min").addEventListener("click", () => window.zylosh.minimize());
$("btn-max").addEventListener("click", () => window.zylosh.maximize());
$("btn-close").addEventListener("click", () => window.zylosh.close());

const accountPopoverCard = accountModal.querySelector(".modal-card");
let popoverCloseTimer = null;

function openAccountPopover() {
  if (popoverCloseTimer) {
    clearTimeout(popoverCloseTimer);
    popoverCloseTimer = null;
  }
  const rect = btnAccountModal.getBoundingClientRect();
  accountPopoverCard.style.left = `${Math.round(rect.right + 12)}px`;
  accountPopoverCard.style.bottom = `${Math.max(12, Math.round(window.innerHeight - rect.bottom))}px`;
  accountModal.classList.remove("closing", "hidden");
}

function closeAccountPopover() {
  if (accountModal.classList.contains("hidden") || accountModal.classList.contains("closing")) return;
  accountModal.classList.add("closing");
  popoverCloseTimer = setTimeout(() => {
    accountModal.classList.add("hidden");
    accountModal.classList.remove("closing");
    popoverCloseTimer = null;
  }, 150);
}

btnAccountModal.addEventListener("click", () => {
  if (accountModal.classList.contains("hidden")) {
    openAccountPopover();
  } else {
    closeAccountPopover();
  }
});
btnCloseModal.addEventListener("click", closeAccountPopover);
accountModal.addEventListener("click", (e) => {
  if (e.target === accountModal) closeAccountPopover();
});
let currentAccentColor = "#B4BEFE";
let activeLightboxShot = null;
let crashActionHandler = null;

function applyAccentColor(hex) {
  const palette = {
    "#B4BEFE": { hover: "#C6CEFF", soft: "rgba(180, 190, 254, 0.14)" },
    "#89B4FA": { hover: "#A3C6FF", soft: "rgba(137, 180, 250, 0.14)" },
    "#F5C2E7": { hover: "#F8D3EE", soft: "rgba(245, 194, 231, 0.14)" },
    "#A6E3A1": { hover: "#BCEBB8", soft: "rgba(166, 227, 161, 0.14)" },
  };
  const chosen = palette[hex] ? hex : "#B4BEFE";
  currentAccentColor = chosen;
  document.documentElement.style.setProperty("--accent", chosen);
  document.documentElement.style.setProperty("--accent-hover", palette[chosen].hover);
  document.documentElement.style.setProperty("--accent-soft", palette[chosen].soft);
  accentSwatches.forEach((sw) => {
    sw.classList.toggle("active", sw.dataset.accent === chosen);
  });
}

accentSwatches.forEach((sw) => {
  sw.addEventListener("click", () => {
    applyAccentColor(sw.dataset.accent);
    persistSettings();
    showToast(`Accent set to ${sw.title}`);
  });
});

btnExportBackup.addEventListener("click", async () => {
  const res = await window.zylosh.exportBackup(gameDir.value);
  if (res.ok) showToast(`Backup exported (${res.count} files)`);
  else if (!res.canceled) showToast(res.error || "Backup export failed");
});

btnImportBackup.addEventListener("click", async () => {
  const res = await window.zylosh.importBackup(gameDir.value);
  if (res.ok) {
    showToast(`Backup restored (${res.count} files)`);
    refreshLibrary();
  } else if (!res.canceled) {
    showToast(res.error || "Backup import failed");
  }
});

btnDisableAllPacks.addEventListener("click", async () => {
  await window.zylosh.disableAllPacks(gameDir.value);
  showToast("All resource packs disabled");
  refreshLibrary();
});

let dragCounter = 0;
packsCard.addEventListener("dragenter", (e) => {
  e.preventDefault();
  dragCounter++;
  packsDropOverlay.classList.remove("hidden");
});
packsCard.addEventListener("dragover", (e) => {
  e.preventDefault();
});
packsCard.addEventListener("dragleave", () => {
  dragCounter = Math.max(0, dragCounter - 1);
  if (dragCounter === 0) packsDropOverlay.classList.add("hidden");
});
packsCard.addEventListener("drop", async (e) => {
  e.preventDefault();
  dragCounter = 0;
  packsDropOverlay.classList.add("hidden");
  const files = Array.from(e.dataTransfer?.files || [])
    .map((f) => window.zylosh.getFilePath(f))
    .filter((p) => p && p.toLowerCase().endsWith(".zip"));
  if (files.length === 0) {
    showToast("Drop .zip resource pack files");
    return;
  }
  const res = await window.zylosh.installResourcePacks(gameDir.value, files);
  if (res.ok && res.added > 0) {
    showToast(`Installed ${res.added} resource pack(s)`);
    refreshLibrary();
  }
});

async function refreshScreenshots() {
  const res = await window.zylosh.listScreenshots(gameDir.value);
  screenshotsGrid.innerHTML = "";
  const shots = res.screenshots || [];
  if (shots.length === 0) {
    const empty = document.createElement("div");
    empty.className = "lib-empty";
    empty.textContent = "No screenshots found in .minecraft/screenshots";
    screenshotsGrid.appendChild(empty);
    return;
  }
  for (const shot of shots) {
    const card = document.createElement("div");
    card.className = "shot-card";
    const img = document.createElement("img");
    img.className = "shot-thumb";
    img.src = shot.thumbUrl;
    img.alt = shot.name;
    const name = document.createElement("div");
    name.className = "shot-name";
    name.textContent = shot.name;
    card.appendChild(img);
    card.appendChild(name);
    card.addEventListener("click", async () => {
      activeLightboxShot = shot;
      shotLightboxTitle.textContent = shot.name;
      shotLightboxImg.src = shot.thumbUrl;
      shotLightbox.classList.remove("hidden");
      const full = await window.zylosh.readScreenshotFull(shot.path);
      if (full.ok && full.dataUrl && activeLightboxShot === shot) {
        shotLightboxImg.src = full.dataUrl;
      }
    });
    screenshotsGrid.appendChild(card);
  }
}

btnRefreshShots.addEventListener("click", refreshScreenshots);
btnOpenShotsFolder.addEventListener("click", () => window.zylosh.openFolder("screenshots", gameDir.value));
btnShotClose.addEventListener("click", () => {
  shotLightbox.classList.add("hidden");
  activeLightboxShot = null;
});
shotLightbox.addEventListener("click", (e) => {
  if (e.target === shotLightbox) {
    shotLightbox.classList.add("hidden");
    activeLightboxShot = null;
  }
});
btnShotCopy.addEventListener("click", async () => {
  if (!activeLightboxShot) return;
  const res = await window.zylosh.copyScreenshot(activeLightboxShot.path);
  if (res.ok) {
    showToast("Screenshot copied to clipboard");
    return;
  }
  try {
    const resp = await fetch(shotLightboxImg.src);
    const blob = await resp.blob();
    await navigator.clipboard.write([new ClipboardItem({ [blob.type || "image/png"]: blob })]);
    showToast("Screenshot copied to clipboard");
  } catch (err) {
    showToast(res.error || err.message || "Copy failed");
  }
});
btnShotDelete.addEventListener("click", async () => {
  if (!activeLightboxShot) return;
  await window.zylosh.deleteScreenshot(activeLightboxShot.path);
  shotLightbox.classList.add("hidden");
  activeLightboxShot = null;
  showToast("Screenshot deleted");
  refreshScreenshots();
});

function diagnoseCrash() {
  const joined = logLines.join("\n");
  let title = "Minecraft exited unexpectedly";
  let desc = "Check the console output below for details.";
  let actionLabel = "";
  crashActionHandler = null;

  if (/OutOfMemoryError|Java heap space/i.test(joined)) {
    title = "Out of Memory (RAM)";
    desc = "Increase Allocated RAM in Settings (e.g. 4–6 GB).";
    actionLabel = "Open Settings";
    crashActionHandler = () => switchTab("settings");
  } else if (/UnsupportedClassVersionError|Unsupported major\.minor version/i.test(joined)) {
    title = "Incompatible Java Version";
    desc = "Minecraft 1.8.9 requires Java 8 (JDK/JRE 8).";
    actionLabel = "Open Settings";
    crashActionHandler = () => switchTab("settings");
  } else if (/NoClassDefFoundError|ClassNotFoundException/i.test(joined)) {
    title = "Missing Library / Corrupted Cache";
    desc = "Clear the client cache in Settings and relaunch.";
    actionLabel = "Clear cache";
    crashActionHandler = async () => {
      await window.zylosh.clearClientCache(gameDir.value);
      showToast("Client cache cleared");
    };
  } else if (/MixinApplyError|InvalidInjectionException/i.test(joined)) {
    title = "Mixin Injection Error";
    desc = "A Mixin patch failed to apply. Try Clear cache or check logs.";
    actionLabel = "Clear cache";
    crashActionHandler = async () => {
      await window.zylosh.clearClientCache(gameDir.value);
      showToast("Client cache cleared");
    };
  } else if (/EXCEPTION_ACCESS_VIOLATION|nvoglv64|atio6axx|ig75icd64/i.test(joined)) {
    title = "Graphics / OpenGL Crash";
    desc = "Update your GPU drivers or disable VBOs in Minecraft video settings.";
  }

  crashBannerTitle.textContent = title;
  crashBannerDesc.textContent = desc;
  if (actionLabel && crashActionHandler) {
    btnCrashAction.textContent = actionLabel;
    btnCrashAction.classList.remove("hidden");
  } else {
    btnCrashAction.classList.add("hidden");
  }
  crashBanner.classList.remove("hidden");
}

btnCrashAction.addEventListener("click", () => {
  if (crashActionHandler) crashActionHandler();
});

document.addEventListener("keydown", (e) => {
  if (e.key === "Escape") {
    closeAccountPopover();
    shotLightbox.classList.add("hidden");
    activeLightboxShot = null;
  }
});

btnClearLog.addEventListener("click", () => {
  logLines = [];
  consoleEl.textContent = "";
  crashBanner.classList.add("hidden");
});
btnCopyLog.addEventListener("click", async () => {
  if (!consoleEl.textContent.trim()) return;
  await navigator.clipboard.writeText(consoleEl.textContent);
  showToast("Logs copied");
});

ramSlider.addEventListener("input", () => {
  ramValue.textContent = `${ramSlider.value} GB`;
});
[ramSlider, javaPath, jvmArgs, gameDir, winWidth, winHeight, toggleFullscreen, toggleCloseOnLaunch, toggleAutoConsole, toggleAutoUpdates].forEach((el) => {
  el.addEventListener("change", persistSettings);
});

document.querySelectorAll("[data-res]").forEach((btn) => {
  btn.addEventListener("click", () => {
    const [w, h] = btn.dataset.res.split("x");
    winWidth.value = w;
    winHeight.value = h;
    persistSettings();
    showToast(`Resolution set to ${w}×${h}`);
  });
});

document.querySelectorAll("[data-jvm]").forEach((btn) => {
  btn.addEventListener("click", () => {
    jvmArgs.value = btn.dataset.jvm;
    persistSettings();
    showToast("JVM preset applied");
  });
});

btnClearCache.addEventListener("click", async () => {
  const res = await window.zylosh.clearClientCache(gameDir.value);
  showToast(res.ok ? "Client cache cleared" : (res.error || "Failed to clear cache"));
});

btnResetSettings.addEventListener("click", () => {
  ramSlider.value = 4;
  ramValue.textContent = "4 GB";
  javaPath.value = "";
  jvmArgs.value = "";
  winWidth.value = 1280;
  winHeight.value = 720;
  toggleFullscreen.checked = false;
  toggleCloseOnLaunch.checked = false;
  toggleAutoConsole.checked = true;
  toggleAutoUpdates.checked = true;
  persistSettings();
  showToast("Settings reset");
});

btnDetectJava.addEventListener("click", async () => {
  const found = await window.zylosh.detectJava8();
  if (found) {
    javaPath.value = found;
    persistSettings();
    showToast("Java 8 detected");
  } else {
    showToast("No Java 8 installation found");
  }
});

$("btn-dir-mc").addEventListener("click", () => window.zylosh.openFolder("mc", gameDir.value));
$("btn-dir-zylosh").addEventListener("click", () => window.zylosh.openFolder("zylosh", gameDir.value));
$("btn-dir-shots").addEventListener("click", () => window.zylosh.openFolder("screenshots", gameDir.value));
$("btn-dir-packs").addEventListener("click", () => window.zylosh.openFolder("resourcepacks", gameDir.value));

btnRefreshLib.addEventListener("click", refreshLibrary);

btnToggleRail.addEventListener("click", () => {
  const expanded = sidebarRail.classList.toggle("expanded");
  btnToggleRail.title = expanded ? "Collapse sidebar" : "Expand sidebar";
});

packsSearch.addEventListener("input", () => {
  packsSearchQuery = packsSearch.value;
  renderPacks();
});

packsFilterBtns.forEach((btn) => {
  btn.addEventListener("click", () => {
    packsFilterBtns.forEach((b) => b.classList.remove("active"));
    btn.classList.add("active");
    packsFilterMode = btn.dataset.packFilter || "all";
    renderPacks();
  });
});

async function checkForUpdates(silent = false) {
  settingsUpdateStatus.textContent = "Checking GitHub Releases...";
  const rel = await window.zylosh.checkRelease();
  if (!rel.ok) {
    settingsUpdateStatus.textContent = `Check failed (${rel.error || "offline"})`;
    if (!silent) showToast("Update check failed");
    return rel;
  }
  if (!rel.noReleases && rel.hasUpdate && (rel.jarUrl || rel.exeUrl)) {
    btnUpdateAvailable.textContent = `Update available (${rel.tag}) — Download`;
    btnUpdateAvailable.classList.remove("hidden");
    settingsUpdateStatus.textContent = `Update available: ${rel.tag} (installed: ${rel.installedTag})`;
    if (!silent) showToast(`Update available: ${rel.tag}`);
  } else {
    settingsUpdateStatus.textContent = `Up to date (${rel.installedTag})`;
    if (!silent) showToast("ZyloshClient is up to date");
  }
  return rel;
}

async function runClientUpdate() {
  libUpdateBox.classList.remove("hidden");
  heroProgressWrap.classList.remove("hidden");
  libProgressLabel.textContent = "Checking GitHub Releases...";
  settingsUpdateStatus.textContent = "Downloading update...";
  const res = await window.zylosh.updateClient(gameDir.value);
  if (res.ok) {
    if (res.installerLaunched) {
      showToast(`Launching ${res.tag} installer...`);
      settingsUpdateStatus.textContent = `Launching ${res.tag} installer...`;
    } else {
      showToast(`Updated to ${res.tag}`);
      btnUpdateAvailable.classList.add("hidden");
      releaseBadge.textContent = res.tag;
      heroVer.textContent = res.tag;
      changelogTag.textContent = res.tag;
      settingsUpdateStatus.textContent = `Up to date (${res.tag})`;
    }
  } else {
    showToast(res.error || "Update failed");
    settingsUpdateStatus.textContent = res.error || "Update failed";
  }
  setTimeout(() => {
    libUpdateBox.classList.add("hidden");
    heroProgressWrap.classList.add("hidden");
  }, 1500);
}

btnCheckUpdates.addEventListener("click", runClientUpdate);
btnUpdateAvailable.addEventListener("click", runClientUpdate);
btnSettingsCheckUpdates.addEventListener("click", async () => {
  btnSettingsCheckUpdates.disabled = true;
  const rel = await checkForUpdates(false);
  if (rel && rel.ok && !rel.noReleases && rel.hasUpdate && (rel.jarUrl || rel.exeUrl)) {
    await runClientUpdate();
  }
  btnSettingsCheckUpdates.disabled = false;
});

btnMsLogin.addEventListener("click", async () => {
  try {
    setStatus("Signing in");
    const payload = await window.zylosh.loginMicrosoft();
    renderAccountsState(payload.account, payload.accounts);
    setStatus("Ready");
    accountModal.classList.add("hidden");
    showToast(`Signed in as ${payload.account.name}`);
  } catch (err) {
    appendLog(`[AUTH ERROR] ${err.message}`);
    setStatus("Auth failed");
  }
});

btnOffline.addEventListener("click", async () => {
  const payload = await window.zylosh.loginOffline(offlineName.value);
  renderAccountsState(payload.account, payload.accounts);
  offlineName.value = "";
  accountModal.classList.add("hidden");
  showToast(`Switched to ${payload.account.name}`);
});

btnRailLogout.addEventListener("click", async () => {
  const payload = await window.zylosh.logout();
  renderAccountsState(payload.account, payload.accounts);
  showToast("Signed out");
});

btnPlay.addEventListener("click", async () => {
  btnPlay.disabled = true;
  crashBanner.classList.add("hidden");
  heroProgressWrap.classList.remove("hidden");
  heroProgressLabel.textContent = "Preparing...";
  progressFill.style.width = "10%";

  const res = await window.zylosh.launchGame(collectSettings());

  if (!res.ok) {
    btnPlay.disabled = false;
    heroProgressWrap.classList.add("hidden");
    if (res.error && res.error.includes("sign in")) {
      openAccountPopover();
    } else {
      diagnoseCrash();
      if (toggleAutoConsole.checked) switchTab("console");
    }
  }
});

window.zylosh.onLog(appendLog);
window.zylosh.onStatus((status) => {
  setStatus(status);
  heroProgressLabel.textContent = status;
  if (status === "Ready") {
    btnPlay.disabled = false;
    heroProgressWrap.classList.add("hidden");
    progressFill.style.width = "0%";
  } else if (status === "Error") {
    btnPlay.disabled = false;
    heroProgressWrap.classList.add("hidden");
    diagnoseCrash();
    if (toggleAutoConsole.checked) {
      switchTab("console");
    }
  } else if (status === "Running") {
    progressFill.style.width = "100%";
  }
});
window.zylosh.onProgress((data) => {
  if (data && data.total > 0) {
    const pct = Math.min(100, Math.round((data.task / data.total) * 100));
    progressFill.style.width = `${pct}%`;
    libProgressFill.style.width = `${pct}%`;
    if (data.label) {
      heroProgressLabel.textContent = data.label;
      libProgressLabel.textContent = data.label;
    }
  }
});

window.zylosh.onPlaytimeUpdated((ms) => {
  heroPlaytimeVal.textContent = formatPlaytime(ms);
});

(async function init() {
  const settings = await window.zylosh.getSettings();
  applyAccentColor(settings.accentColor || "#B4BEFE");
  heroPlaytimeVal.textContent = formatPlaytime(settings.totalPlaytimeMs || 0);
  const activeTag = settings.installedTag || "v1.0.7";
  releaseBadge.textContent = activeTag;
  heroVer.textContent = activeTag;
  changelogTag.textContent = activeTag;
  ramSlider.value = settings.ramGb || 4;
  ramValue.textContent = `${ramSlider.value} GB`;
  javaPath.value = settings.javaPath || "";
  jvmArgs.value = settings.jvmArgs || "";
  gameDir.value = settings.gameDir || "";
  winWidth.value = settings.windowWidth || 1280;
  winHeight.value = settings.windowHeight || 720;
  toggleFullscreen.checked = Boolean(settings.fullscreen);
  toggleCloseOnLaunch.checked = Boolean(settings.closeOnLaunch);
  toggleAutoConsole.checked = settings.autoSwitchConsole !== false;
  toggleAutoUpdates.checked = settings.autoCheckUpdates !== false;
  renderAccountsState(settings.account, settings.accounts);

  if (settings.account) {
    setStatus("Restoring session");
    const restored = await window.zylosh.restoreSession();
    if (restored.ok && restored.account) {
      renderAccountsState(restored.account, currentAccounts);
    } else if (restored.reason) {
      appendLog(`[AUTH] Session expired (${restored.reason}). Please sign in again.`);
    }
    setStatus("Ready");
  }

  if (toggleAutoUpdates.checked) {
    await checkForUpdates(true);
  } else {
    settingsUpdateStatus.textContent = `Auto-check disabled (${settings.installedTag || "v1.0.7"})`;
  }
})();
