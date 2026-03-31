const next = new URLSearchParams(window.location.search).get("next");
if (next) {
  document.getElementById("nextReminder").textContent = `Next reminder at ${next}`;
}
setTimeout(() => window.close(), 8000);
