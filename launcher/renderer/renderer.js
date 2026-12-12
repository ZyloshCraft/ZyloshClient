const $ = (id) => document.getElementById(id);

const tabs = document.querySelectorAll(".rail-tab");
const railIndicator = $("rail-indicator");
const views = {
  home: $("view-home"),
  settings: $("view-settings"),
  console: $("view-console"),
};

const statusDot = $("status-dot");
const btnPlay = $("btn-play");
const heroProgressWrap = $("hero-progress-wrap");
const heroProgressLabel = $("hero-progress-label");
const progressFill = $("progress-fill");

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
const btnDetectJava = $("btn-detect-java");
const btnResetSettings = $("btn-reset-settings");

const consoleEl = $("console");
const btnCopyLog = $("btn-copy-log");
const btnClearLog = $("btn-clear-log");

const releaseBadge = $("release-badge");
const heroVer = $("hero-ver");
const changelogTag = $("changelog-tag");

const accountModal = $("account-modal");
const btnAccountModal = $("btn-account-modal");
const btnCloseModal = $("btn-close-modal");
const btnRailLogout = $("btn-rail-logout");
const railAvatar = $("rail-avatar");
const railAvatarFallback = $("rail-avatar-fallback");
const railAccountDot = $("rail-account-dot");
const modalAvatar = $("modal-avatar");
const accountName = $("account-name");
const accountMode = $("account-mode");
const btnMsLogin = $("btn-ms-login");
const btnOffline = $("btn-offline");
const btnLogout = $("btn-logout");
const offlineName = $("offline-name");
const toastEl = $("toast");

let toastTimer = null;
const MAX_LOG_LINES = 500;
let logLines = [];
let logFlushPending = false;

function switchTab(tabName) {
  tabs.forEach((t) => {
    const isActive = t.dataset.tab === tabName;
    t.classList.toggle("active", isActive);
    if (isActive && railIndicator) {
      const idx = Number(t.dataset.index || 0);
      railIndicator.style.transform = `translateY(${idx * 50}px)`;
    }
  });
  Object.entries(views).forEach(([name, el]) => {
    if (name === tabName) {
      el.classList.remove("active");
      void el.offsetWidth;
      el.classList.add("active");
    } else {
      el.classList.remove("active");
    }
  });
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

function renderAccount(account) {
  if (!account) {
    accountName.textContent = "Not signed in";
    accountMode.textContent = "Choose Microsoft or Offline below";
    railAvatar.classList.add("hidden");
    modalAvatar.classList.add("hidden");
    railAvatarFallback.classList.remove("hidden");
    railAccountDot.classList.remove("online");
    btnLogout.classList.add("hidden");
    btnRailLogout.classList.add("hidden");
  } else {
    accountName.textContent = account.name;
    accountMode.textContent = account.type === "microsoft" ? "Microsoft account" : "Offline profile";
    railAccountDot.classList.add("online");
    btnLogout.classList.remove("hidden");
    btnRailLogout.classList.remove("hidden");
    if (account.uuid) {
      const url = `https://mc-heads.net/avatar/${account.uuid}/32`;
      railAvatar.src = url;
      modalAvatar.src = url;
      railAvatar.classList.remove("hidden");
      modalAvatar.classList.remove("hidden");
      railAvatarFallback.classList.add("hidden");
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
  };
}

function persistSettings() {
  window.zylosh.saveSettings(collectSettings());
}

$("btn-min").addEventListener("click", () => window.zylosh.minimize());
$("btn-max").addEventListener("click", () => window.zylosh.maximize());
$("btn-close").addEventListener("click", () => window.zylosh.close());

btnAccountModal.addEventListener("click", () => accountModal.classList.remove("hidden"));
btnCloseModal.addEventListener("click", () => accountModal.classList.add("hidden"));
accountModal.addEventListener("click", (e) => {
  if (e.target === accountModal) accountModal.classList.add("hidden");
});

btnClearLog.addEventListener("click", () => {
  logLines = [];
  consoleEl.textContent = "";
});
btnCopyLog.addEventListener("click", async () => {
  if (!consoleEl.textContent.trim()) return;
  await navigator.clipboard.writeText(consoleEl.textContent);
  showToast("Logs copied");
});

ramSlider.addEventListener("input", () => {
  ramValue.textContent = `${ramSlider.value} GB`;
});
[ramSlider, javaPath, jvmArgs, gameDir, winWidth, winHeight, toggleFullscreen, toggleCloseOnLaunch, toggleAutoConsole].forEach((el) => {
  el.addEventListener("change", persistSettings);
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

btnMsLogin.addEventListener("click", async () => {
  try {
    setStatus("Signing in");
    const account = await window.zylosh.loginMicrosoft();
    renderAccount(account);
    setStatus("Ready");
    accountModal.classList.add("hidden");
    showToast(`Signed in as ${account.name}`);
  } catch (err) {
    appendLog(`[AUTH ERROR] ${err.message}`);
    setStatus("Auth failed");
  }
});

btnOffline.addEventListener("click", async () => {
  const account = await window.zylosh.loginOffline(offlineName.value);
  renderAccount(account);
  accountModal.classList.add("hidden");
  showToast(`Offline profile: ${account.name}`);
});

async function handleLogout() {
  await window.zylosh.logout();
  renderAccount(null);
  showToast("Signed out");
}

btnLogout.addEventListener("click", handleLogout);
btnRailLogout.addEventListener("click", handleLogout);

btnPlay.addEventListener("click", async () => {
  btnPlay.disabled = true;
  heroProgressWrap.classList.remove("hidden");
  heroProgressLabel.textContent = "Preparing...";
  progressFill.style.width = "12%";

  const res = await window.zylosh.launchGame(collectSettings());

  if (!res.ok) {
    btnPlay.disabled = false;
    heroProgressWrap.classList.add("hidden");
    if (res.error && res.error.includes("sign in")) {
      accountModal.classList.remove("hidden");
    } else if (toggleAutoConsole.checked) {
      switchTab("console");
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
  }
});

(async function init() {
  const settings = await window.zylosh.getSettings();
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
  renderAccount(settings.account);

  if (settings.account) {
    setStatus("Restoring session");
    const restored = await window.zylosh.restoreSession();
    if (restored.ok && restored.account) {
      renderAccount(restored.account);
    } else if (restored.reason) {
      appendLog(`[AUTH] Session expired (${restored.reason}). Please sign in again.`);
    }
    setStatus("Ready");
  }

  const rel = await window.zylosh.checkRelease();
  if (rel.ok && rel.tag) {
    releaseBadge.textContent = rel.tag;
    heroVer.textContent = rel.tag;
    changelogTag.textContent = rel.tag;
  }
})();
