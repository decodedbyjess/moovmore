function validateMinutes(value) {
  const n = parseInt(value, 10);
  return !n || n < 1 ? null : n;
}

function showRunning(statusEl, minutes) {
  statusEl.textContent = `Running \u2014 every ${minutes} min`;
  statusEl.className = "active";
}

// Returns the currently selected minutes from either a preset or the custom input
function getSelectedMinutes() {
  const activePreset = document.querySelector(".preset.active:not(#customBtn)");
  if (activePreset) return parseInt(activePreset.dataset.minutes, 10);
  return validateMinutes(document.getElementById("minutes").value);
}

// Highlights a preset button and shows/hides the custom input accordingly
function activatePreset(btn) {
  document.querySelectorAll(".preset").forEach((b) => b.classList.remove("active"));
  btn.classList.add("active");
  const isCustom = btn.id === "customBtn";
  document.getElementById("customInput").style.display = isCustom ? "block" : "none";
}

// Restore saved state: highlight the matching preset or fall back to custom
function restorePreset(savedMinutes) {
  if (!savedMinutes) {
    activatePreset(document.querySelector(".preset[data-minutes='30']"));
    return;
  }
  const match = document.querySelector(`.preset[data-minutes='${savedMinutes}']`);
  if (match) {
    activatePreset(match);
  } else {
    activatePreset(document.getElementById("customBtn"));
    document.getElementById("minutes").value = savedMinutes;
  }
}

function initPopup() {
  const startBtn = document.getElementById("startBtn");
  const stopBtn = document.getElementById("stopBtn");
  const testBtn = document.getElementById("testBtn");
  const status = document.getElementById("status");

  // Wire up preset buttons
  document.querySelectorAll(".preset").forEach((btn) => {
    btn.addEventListener("click", () => activatePreset(btn));
  });

  // Restore saved state when popup opens
  chrome.storage.local.get(["minutes", "running"], (data) => {
    restorePreset(data.minutes);
    if (data.running) showRunning(status, data.minutes);
  });

  startBtn.addEventListener("click", () => {
    const minutes = getSelectedMinutes();
    if (!minutes) {
      status.textContent = "Please enter a valid number of minutes.";
      status.className = "error";
      return;
    }
    chrome.runtime.sendMessage({ action: "start", minutes });
    window.close();
  });

  stopBtn.addEventListener("click", () => {
    chrome.runtime.sendMessage({ action: "stop" });
    status.textContent = "Not running";
    status.className = "";
  });

  testBtn.addEventListener("click", () => {
    // Query from the popup page — currentWindow here means the browser window
    // the popup is attached to, which is reliable even while the popup is open
    chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
      chrome.runtime.sendMessage({ action: "test", tabId: tabs[0]?.id });
    });
    window.close();
  });
}

// Auto-run in browser, not in Jest
if (typeof window !== "undefined" && typeof module === "undefined") {
  initPopup();
}

if (typeof module !== "undefined") {
  module.exports = { validateMinutes, showRunning, getSelectedMinutes, activatePreset, restorePreset, initPopup };
}
