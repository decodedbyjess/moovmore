const { handleMessage, handleAlarm, showNotification, formatTime } = require("../background");

beforeEach(() => jest.clearAllMocks());

describe("handleMessage — start", () => {
  test("saves minutes and running:true to storage", () => {
    handleMessage({ action: "start", minutes: 30 });
    expect(chrome.storage.local.set).toHaveBeenCalledWith({ minutes: 30, running: true });
  });

  test("clears existing alarm before creating a new one", () => {
    handleMessage({ action: "start", minutes: 30 });
    expect(chrome.alarms.clear).toHaveBeenCalledWith("moveReminder", expect.any(Function));
  });

  test("creates a repeating alarm with the correct interval", () => {
    handleMessage({ action: "start", minutes: 45 });
    expect(chrome.alarms.create).toHaveBeenCalledWith("moveReminder", {
      delayInMinutes: 45,
      periodInMinutes: 45
    });
  });
});

describe("handleMessage — stop", () => {
  test("clears the alarm", () => {
    handleMessage({ action: "stop" });
    expect(chrome.alarms.clear).toHaveBeenCalledWith("moveReminder");
  });

  test("saves running:false to storage", () => {
    handleMessage({ action: "stop" });
    expect(chrome.storage.local.set).toHaveBeenCalledWith({ running: false });
  });
});

describe("handleMessage — test", () => {
  test("looks up the live alarm for the next scheduled time", () => {
    handleMessage({ action: "test" });
    expect(chrome.alarms.get).toHaveBeenCalledWith("moveReminder", expect.any(Function));
  });

  test("sends showBanner to the active tab", () => {
    chrome.tabs.query.mockImplementation((_q, cb) => cb([{ id: 1 }]));
    chrome.alarms.get.mockImplementation((_n, cb) => cb(null));
    handleMessage({ action: "test" });
    expect(chrome.tabs.sendMessage).toHaveBeenCalledWith(1, expect.objectContaining({ action: "showBanner" }), expect.any(Function));
  });

  test("includes next time when alarm is active", () => {
    chrome.tabs.query.mockImplementation((_q, cb) => cb([{ id: 1 }]));
    const scheduledTime = new Date("2026-01-01T14:30:00").getTime();
    chrome.alarms.get.mockImplementation((_n, cb) => cb({ scheduledTime }));
    handleMessage({ action: "test" });
    expect(chrome.tabs.sendMessage).toHaveBeenCalledWith(1, expect.objectContaining({ nextTime: expect.any(String) }), expect.any(Function));
  });

  test("does not touch alarms.create or storage", () => {
    handleMessage({ action: "test" });
    expect(chrome.alarms.create).not.toHaveBeenCalled();
    expect(chrome.storage.local.set).not.toHaveBeenCalled();
  });
});

describe("handleMessage — snooze", () => {
  test("creates a one-time 5-minute alarm", () => {
    handleMessage({ action: "snooze" });
    expect(chrome.alarms.create).toHaveBeenCalledWith("moovmoreSnooze", { delayInMinutes: 5 });
  });

  test("does not clear the regular moveReminder alarm", () => {
    handleMessage({ action: "snooze" });
    expect(chrome.alarms.clear).not.toHaveBeenCalled();
  });
});

describe("handleAlarm — moveReminder", () => {
  test("sends a showBanner message to the active tab", () => {
    chrome.tabs.query.mockImplementation((_q, cb) => cb([{ id: 42 }]));
    handleAlarm({ name: "moveReminder", scheduledTime: Date.now(), periodInMinutes: 30 });
    expect(chrome.tabs.sendMessage).toHaveBeenCalledWith(42, expect.objectContaining({ action: "showBanner" }), expect.any(Function));
  });

  test("includes the next reminder time in the message", () => {
    chrome.tabs.query.mockImplementation((_q, cb) => cb([{ id: 1 }]));
    const scheduledTime = new Date("2026-01-01T14:00:00").getTime();
    handleAlarm({ name: "moveReminder", scheduledTime, periodInMinutes: 30 });
    expect(chrome.tabs.sendMessage).toHaveBeenCalledWith(1, expect.objectContaining({ nextTime: expect.any(String) }), expect.any(Function));
  });

  test("unrelated alarms are ignored", () => {
    handleAlarm({ name: "someOtherAlarm", scheduledTime: Date.now(), periodInMinutes: 10 });
    expect(chrome.tabs.sendMessage).not.toHaveBeenCalled();
  });
});

describe("handleAlarm — moovmoreSnooze", () => {
  test("shows banner after snooze expires", () => {
    chrome.tabs.query.mockImplementation((_q, cb) => cb([{ id: 1 }]));
    chrome.alarms.get.mockImplementation((_n, cb) => cb(null));
    handleAlarm({ name: "moovmoreSnooze" });
    expect(chrome.tabs.sendMessage).toHaveBeenCalledWith(1, expect.objectContaining({ action: "showBanner" }), expect.any(Function));
  });

  test("includes next regular reminder time if alarm is still active", () => {
    chrome.tabs.query.mockImplementation((_q, cb) => cb([{ id: 1 }]));
    const scheduledTime = new Date("2026-01-01T15:00:00").getTime();
    chrome.alarms.get.mockImplementation((_n, cb) => cb({ scheduledTime }));
    handleAlarm({ name: "moovmoreSnooze" });
    expect(chrome.tabs.sendMessage).toHaveBeenCalledWith(1, expect.objectContaining({ nextTime: expect.any(String) }), expect.any(Function));
  });
});

describe("showNotification", () => {
  test("queries for the active tab using lastFocusedWindow", () => {
    showNotification("2:30 PM");
    expect(chrome.tabs.query).toHaveBeenCalledWith({ active: true, lastFocusedWindow: true }, expect.any(Function));
  });

  test("sends showBanner to the active tab with nextTime", () => {
    chrome.tabs.query.mockImplementation((_q, cb) => cb([{ id: 7 }]));
    showNotification("3:00 PM");
    expect(chrome.tabs.sendMessage).toHaveBeenCalledWith(7, { action: "showBanner", nextTime: "3:00 PM" }, expect.any(Function));
  });

  test("does nothing when no tabs are open", () => {
    chrome.tabs.query.mockImplementation((_q, cb) => cb([]));
    showNotification("3:00 PM");
    expect(chrome.tabs.sendMessage).not.toHaveBeenCalled();
  });
});

describe("formatTime", () => {
  test("returns a non-empty string from a timestamp", () => {
    const result = formatTime(new Date("2026-01-01T14:30:00").getTime());
    expect(typeof result).toBe("string");
    expect(result.length).toBeGreaterThan(0);
  });
});
