const { validateMinutes, showRunning, getSelectedMinutes, activatePreset, initPopup } = require("../popup");

function setupDOM() {
  document.body.innerHTML = `
    <button class="preset" data-minutes="30">30 min</button>
    <button class="preset" data-minutes="60">1 hr</button>
    <button class="preset" data-minutes="90">90 min</button>
    <button class="preset" id="customBtn">Custom</button>
    <div id="customInput" style="display:none">
      <input type="number" id="minutes" min="1" max="480" placeholder="enter minutes" />
    </div>
    <button id="startBtn">Start</button>
    <button id="stopBtn">Stop</button>
    <button id="testBtn">Test it now</button>
    <p id="status">Not running</p>
  `;
}

beforeEach(() => {
  jest.clearAllMocks();
  setupDOM();
  chrome.storage.local.get.mockImplementation((_keys, cb) => cb({}));
  jest.spyOn(window, "close").mockImplementation(() => {});
});

afterEach(() => {
  jest.restoreAllMocks();
});

// --- validateMinutes ---

describe("validateMinutes", () => {
  test("returns the number for valid input", () => {
    expect(validateMinutes("30")).toBe(30);
  });

  test("returns null for 0", () => {
    expect(validateMinutes("0")).toBeNull();
  });

  test("returns null for a negative number", () => {
    expect(validateMinutes("-10")).toBeNull();
  });

  test("returns null for non-numeric input", () => {
    expect(validateMinutes("abc")).toBeNull();
  });

  test("returns null for an empty string", () => {
    expect(validateMinutes("")).toBeNull();
  });
});

// --- showRunning ---

describe("showRunning", () => {
  test("sets the correct status text", () => {
    const el = document.getElementById("status");
    showRunning(el, 45);
    expect(el.textContent).toBe("Running \u2014 every 45 min");
  });

  test("adds the active class", () => {
    const el = document.getElementById("status");
    showRunning(el, 20);
    expect(el.className).toBe("active");
  });
});

// --- activatePreset + getSelectedMinutes ---

describe("activatePreset", () => {
  test("marks the clicked button as active", () => {
    const btn = document.querySelector(".preset[data-minutes='60']");
    activatePreset(btn);
    expect(btn.classList.contains("active")).toBe(true);
  });

  test("removes active from all other presets", () => {
    const btn30 = document.querySelector(".preset[data-minutes='30']");
    const btn60 = document.querySelector(".preset[data-minutes='60']");
    activatePreset(btn30);
    activatePreset(btn60);
    expect(btn30.classList.contains("active")).toBe(false);
    expect(btn60.classList.contains("active")).toBe(true);
  });

  test("shows custom input when custom is activated", () => {
    activatePreset(document.getElementById("customBtn"));
    expect(document.getElementById("customInput").style.display).toBe("block");
  });

  test("hides custom input when a preset is activated", () => {
    activatePreset(document.getElementById("customBtn"));
    activatePreset(document.querySelector(".preset[data-minutes='30']"));
    expect(document.getElementById("customInput").style.display).toBe("none");
  });
});

describe("getSelectedMinutes", () => {
  test("returns the active preset's minutes", () => {
    activatePreset(document.querySelector(".preset[data-minutes='90']"));
    expect(getSelectedMinutes()).toBe(90);
  });

  test("returns the custom input value when custom is active", () => {
    activatePreset(document.getElementById("customBtn"));
    document.getElementById("minutes").value = "45";
    expect(getSelectedMinutes()).toBe(45);
  });

  test("returns null when custom is active but input is empty", () => {
    activatePreset(document.getElementById("customBtn"));
    document.getElementById("minutes").value = "";
    expect(getSelectedMinutes()).toBeNull();
  });
});

// --- initPopup integration ---

describe("Start button — preset selected", () => {
  test("sends start with the active preset's minutes", () => {
    initPopup();
    // Default preset is 30 after restorePreset with no saved data
    document.getElementById("startBtn").click();
    expect(chrome.runtime.sendMessage).toHaveBeenCalledWith({ action: "start", minutes: 30 });
  });

  test("sends start with custom minutes when custom is active", () => {
    initPopup();
    activatePreset(document.getElementById("customBtn"));
    document.getElementById("minutes").value = "20";
    document.getElementById("startBtn").click();
    expect(chrome.runtime.sendMessage).toHaveBeenCalledWith({ action: "start", minutes: 20 });
  });

  test("shows error and skips message when custom is active but input is invalid", () => {
    initPopup();
    activatePreset(document.getElementById("customBtn"));
    document.getElementById("minutes").value = "0";
    document.getElementById("startBtn").click();
    expect(chrome.runtime.sendMessage).not.toHaveBeenCalled();
    expect(document.getElementById("status").textContent).toMatch(/valid/i);
  });

  test("closes the popup after start", () => {
    initPopup();
    document.getElementById("startBtn").click();
    expect(window.close).toHaveBeenCalled();
  });
});

describe("Stop button", () => {
  test("sends a stop message", () => {
    initPopup();
    document.getElementById("stopBtn").click();
    expect(chrome.runtime.sendMessage).toHaveBeenCalledWith({ action: "stop" });
  });

  test("resets status text and class", () => {
    initPopup();
    document.getElementById("stopBtn").click();
    expect(document.getElementById("status").textContent).toBe("Not running");
    expect(document.getElementById("status").className).toBe("");
  });
});

describe("Test button", () => {
  test("queries the active tab from the popup window before sending", () => {
    chrome.tabs.query.mockImplementation((_q, cb) => cb([{ id: 99 }]));
    initPopup();
    document.getElementById("testBtn").click();
    expect(chrome.tabs.query).toHaveBeenCalledWith({ active: true, currentWindow: true }, expect.any(Function));
  });

  test("sends a test message with the resolved tab id", () => {
    chrome.tabs.query.mockImplementation((_q, cb) => cb([{ id: 99 }]));
    initPopup();
    document.getElementById("testBtn").click();
    expect(chrome.runtime.sendMessage).toHaveBeenCalledWith({ action: "test", tabId: 99 });
  });

  test("closes the popup after sending", () => {
    chrome.tabs.query.mockImplementation((_q, cb) => cb([{ id: 1 }]));
    initPopup();
    document.getElementById("testBtn").click();
    expect(window.close).toHaveBeenCalled();
  });
});

describe("State restoration on open", () => {
  test("highlights a preset button when saved minutes match", () => {
    chrome.storage.local.get.mockImplementation((_keys, cb) => cb({ minutes: 60, running: false }));
    initPopup();
    expect(document.querySelector(".preset[data-minutes='60']").classList.contains("active")).toBe(true);
  });

  test("activates custom and fills input when saved minutes don't match a preset", () => {
    chrome.storage.local.get.mockImplementation((_keys, cb) => cb({ minutes: 25, running: false }));
    initPopup();
    expect(document.getElementById("customBtn").classList.contains("active")).toBe(true);
    expect(document.getElementById("minutes").value).toBe("25");
  });

  test("shows running status if timer was active", () => {
    chrome.storage.local.get.mockImplementation((_keys, cb) => cb({ minutes: 30, running: true }));
    initPopup();
    expect(document.getElementById("status").textContent).toContain("30 min");
    expect(document.getElementById("status").className).toBe("active");
  });

  test("shows not-running when timer is stopped", () => {
    chrome.storage.local.get.mockImplementation((_keys, cb) => cb({ minutes: 30, running: false }));
    initPopup();
    expect(document.getElementById("status").textContent).toBe("Not running");
  });
});
