const $ = (id) => document.getElementById(id);

const accountName = $("account-name");
const accountMode = $("account-mode");
const accountAvatar = $("account-avatar");
const btnMsLogin = $("btn-ms-login");
const btnOffline = $("btn-offline");
const btnLogout = $("btn-logout");
const offlineName = $("offline-name");
const ramSlider = $("ram-slider");
const ramValue = $("ram-value");
const javaPath = $("java-path");
const jvmArgs = $("jvm-args");
const gameDir = $("game-dir");
const btnDetectJava = $("btn-detect-java");
const btnPlay = $("btn-play");
const statusText = $("status-text");
const statusDot = $("status-dot");
const specsLine = $("specs-line");
const progressFill = $("progress-fill");
const consoleEl = $("console");
const releaseBadge = $("release-badge");
const btnClearLog = $("btn-clear-log");
const btnCopyLog = $("btn-copy-log");
const toastEl = $("toast");

let currentTag = "v1.0.0";
let toastTimer = null;

function showToast(message) {
  toastEl.textContent = message;
  toastEl.classList.add("visible");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toastEl.classList.remove("visible"), 2200);
}

function updateSpecs() {
  specsLine.textContent = `1.8.9 · ${ramSlider.value} GB · ${currentTag}`;
}

function setStatus(status) {
  statusText.textContent = status;
  statusDot.classList.remove("running", "error");
  if (status === "Running") {
    statusDot.classList.add("running");
  } else if (status === "Error" || status === "Auth failed") {
    statusDot.classList.add("error");
  }
}

function appendLog(line) {
  consoleEl.textContent += line.endsWith("\n") ? line : `${line}\n`;
  requestAnimationFrame(() => {
    consoleEl.scrollTop = consoleEl.scrollHeight;
  });
}

function renderAccount(account) {
  if (!account) {
    accountName.textContent = "Not signed in";
    accountMode.textContent = "Select an account below";
    accountAvatar.classList.add("hidden");
    accountAvatar.removeAttribute("src");
    btnLogout.classList.add("hidden");
  } else {
    accountName.textContent = account.name;
    accountMode.textContent = account.type === "microsoft" ? "Microsoft account" : "Offline profile";
    if (account.uuid) {
      accountAvatar.src = `https://mc-heads.net/avatar/${account.uuid}/28`;
      accountAvatar.classList.remove("hidden");
    } else {
      accountAvatar.classList.add("hidden");
    }
    btnLogout.classList.remove("hidden");
  }
}

function persistSettings() {
  window.zylosh.saveSettings({
    ramGb: Number(ramSlider.value),
    javaPath: javaPath.value,
    jvmArgs: jvmArgs.value,
    gameDir: gameDir.value,
  });
}

$("btn-min").addEventListener("click", () => window.zylosh.minimize());
$("btn-close").addEventListener("click", () => window.zylosh.close());
btnClearLog.addEventListener("click", () => {
  consoleEl.textContent = "";
});
btnCopyLog.addEventListener("click", async () => {
  if (!consoleEl.textContent.trim()) return;
  await navigator.clipboard.writeText(consoleEl.textContent);
  showToast("Logs copied");
});

ramSlider.addEventListener("input", () => {
  ramValue.textContent = `${ramSlider.value} GB`;
  updateSpecs();
});
ramSlider.addEventListener("change", persistSettings);
javaPath.addEventListener("change", persistSettings);
jvmArgs.addEventListener("change", persistSettings);
gameDir.addEventListener("change", persistSettings);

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

btnMsLogin.addEventListener("click", async () => {
  try {
    setStatus("Signing in...");
    const account = await window.zylosh.loginMicrosoft();
    renderAccount(account);
    setStatus("Ready");
    showToast(`Signed in as ${account.name}`);
  } catch (err) {
    appendLog(`[AUTH ERROR] ${err.message}`);
    setStatus("Auth failed");
  }
});

btnOffline.addEventListener("click", async () => {
  const account = await window.zylosh.loginOffline(offlineName.value);
  renderAccount(account);
  showToast(`Offline profile: ${account.name}`);
});

btnLogout.addEventListener("click", async () => {
  await window.zylosh.logout();
  renderAccount(null);
  showToast("Signed out");
});

btnPlay.addEventListener("click", async () => {
  btnPlay.disabled = true;
  progressFill.style.width = "10%";
  const res = await window.zylosh.launchGame({
    ramGb: Number(ramSlider.value),
    javaPath: javaPath.value,
    jvmArgs: jvmArgs.value,
    gameDir: gameDir.value,
  });
  if (!res.ok) {
    btnPlay.disabled = false;
  }
});

window.zylosh.onLog(appendLog);
window.zylosh.onStatus((status) => {
  setStatus(status);
  if (status === "Ready" || status === "Error") {
    btnPlay.disabled = false;
    progressFill.style.width = status === "Ready" ? "0%" : "100%";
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
  renderAccount(settings.account);
  updateSpecs();

  if (settings.account) {
    setStatus("Restoring session...");
    const restored = await window.zylosh.restoreSession();
    if (restored.ok && restored.account) {
      renderAccount(restored.account);
      setStatus("Ready");
    } else {
      setStatus("Ready");
      if (restored.reason) {
        appendLog(`[AUTH] Session expired (${restored.reason}). Please sign in again.`);
      }
    }
  }

  const rel = await window.zylosh.checkRelease();
  if (rel.ok && rel.tag) {
    currentTag = rel.tag;
    releaseBadge.textContent = rel.tag;
    updateSpecs();
  }
})();
