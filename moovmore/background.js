function formatTime(ms) {
  return new Date(ms).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
}

function sendBannerToTab(tabId, nextTime) {
  chrome.tabs.sendMessage(tabId, { action: "showBanner", nextTime: nextTime || null }, () => {
    if (chrome.runtime.lastError) {
      // Content script not loaded yet — inject it on demand then retry
      chrome.scripting.executeScript({ target: { tabId }, files: ["content.js"] }, () => {
        if (!chrome.runtime.lastError) {
          chrome.tabs.sendMessage(tabId, { action: "showBanner", nextTime: nextTime || null });
        }
      });
    }
  });
}

function showNotification(nextTime, tabId) {
  if (tabId) {
    // Tab ID already known (passed from popup) — use it directly
    sendBannerToTab(tabId, nextTime);
    return;
  }
  // Alarm-triggered: find the active tab in the last focused browser window
  chrome.tabs.query({ active: true, lastFocusedWindow: true }, (tabs) => {
    if (tabs.length > 0) sendBannerToTab(tabs[0].id, nextTime);
  });
}

function handleMessage(message) {
  if (message.action === "start") {
    const minutes = message.minutes;
    chrome.storage.local.set({ minutes, running: true });
    chrome.alarms.clear("moveReminder", () => {
      chrome.alarms.create("moveReminder", {
        delayInMinutes: minutes,
        periodInMinutes: minutes
      });
    });
  }

  if (message.action === "stop") {
    chrome.alarms.clear("moveReminder");
    chrome.storage.local.set({ running: false });
  }

  if (message.action === "test") {
    chrome.alarms.get("moveReminder", (alarm) => {
      const nextTime = alarm ? formatTime(alarm.scheduledTime) : null;
      showNotification(nextTime, message.tabId);
    });
  }

  if (message.action === "snooze") {
    chrome.alarms.create("moovmoreSnooze", { delayInMinutes: 5 });
  }
}

function handleAlarm(alarm) {
  if (alarm.name === "moveReminder") {
    const nextMs = alarm.scheduledTime + alarm.periodInMinutes * 60 * 1000;
    showNotification(formatTime(nextMs));
  }

  if (alarm.name === "moovmoreSnooze") {
    chrome.alarms.get("moveReminder", (regularAlarm) => {
      const nextTime = regularAlarm ? formatTime(regularAlarm.scheduledTime) : null;
      showNotification(nextTime);
    });
  }
}

if (typeof chrome !== "undefined" && chrome.runtime) {
  chrome.runtime.onMessage.addListener(handleMessage);
  chrome.alarms.onAlarm.addListener(handleAlarm);
}

if (typeof module !== "undefined") {
  module.exports = { handleMessage, handleAlarm, showNotification, formatTime };
}
