const $ = (id) => document.getElementById(id);

const accountStatus = $("account-status");
const btnMsLogin = $("btn-ms-login");
const btnOffline = $("btn-offline");
const btnLogout = $("btn-logout");
const offlineName = $("offline-name");
const ramSlider = $("ram-slider");
const ramValue = $("ram-value");
const javaPath = $("java-path");
const gameDir = $("game-dir");
const btnPlay = $("btn-play");
const statusText = $("status-text");
const statusDot = $("status-dot");
const specsLine = $("specs-line");
const progressFill = $("progress-fill");
const consoleEl = $("console");
const releaseBadge = $("release-badge");
const btnClearLog = $("btn-clear-log");

let currentTag = "v1.0.0";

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
    accountStatus.textContent = "Not signed in";
    btnLogout.classList.add("hidden");
  } else {
    const mode = account.type === "microsoft" ? "Microsoft" : "Offline";
    accountStatus.textContent = `${account.name} (${mode})`;
    btnLogout.classList.remove("hidden");
  }
}

$("btn-min").addEventListener("click", () => window.zylosh.minimize());
$("btn-close").addEventListener("click", () => window.zylosh.close());
btnClearLog.addEventListener("click", () => {
  consoleEl.textContent = "";
});

ramSlider.addEventListener("input", () => {
  ramValue.textContent = `${ramSlider.value} GB`;
  updateSpecs();
});

btnMsLogin.addEventListener("click", async () => {
  try {
    setStatus("Signing in...");
    const account = await window.zylosh.loginMicrosoft();
    renderAccount(account);
    setStatus("Ready");
  } catch (err) {
    appendLog(`[AUTH ERROR] ${err.message}`);
    setStatus("Auth failed");
  }
});

btnOffline.addEventListener("click", async () => {
  const account = await window.zylosh.loginOffline(offlineName.value);
  renderAccount(account);
});

btnLogout.addEventListener("click", async () => {
  await window.zylosh.logout();
  renderAccount(null);
});

btnPlay.addEventListener("click", async () => {
  btnPlay.disabled = true;
  progressFill.style.width = "10%";
  const res = await window.zylosh.launchGame({
    ramGb: Number(ramSlider.value),
    javaPath: javaPath.value,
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
  gameDir.value = settings.gameDir || "";
  renderAccount(settings.account);
  updateSpecs();

  const rel = await window.zylosh.checkRelease();
  if (rel.ok && rel.tag) {
    currentTag = rel.tag;
    releaseBadge.textContent = rel.tag;
    updateSpecs();
  }
})();
