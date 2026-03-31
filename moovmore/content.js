const BANNER_ID = "moovmore-host";
const DISMISS_MS = 8000;
let dismissTimer = null;

function removeBanner() {
  const existing = document.getElementById(BANNER_ID);
  if (existing) existing.remove();
  if (dismissTimer) clearTimeout(dismissTimer);
}

function showBanner(nextTime) {
  removeBanner(); // clear any existing banner first

  const host = document.createElement("div");
  host.id = BANNER_ID;

  // Shadow DOM isolates our styles from the page completely
  const shadow = host.attachShadow({ mode: "open" });

  shadow.innerHTML = `
    <style>
      :host-context(body) {}

      .banner {
        position: fixed;
        top: 20px;
        right: 20px;
        z-index: 2147483647;
        width: 300px;
        background: linear-gradient(160deg, #f3e5f5, #e8f5e9);
        border-radius: 14px;
        box-shadow: 0 8px 30px rgba(0,0,0,0.15);
        font-family: system-ui, sans-serif;
        overflow: hidden;
        animation: slideIn 0.3s cubic-bezier(0.34, 1.56, 0.64, 1);
      }

      @keyframes slideIn {
        from { transform: translateX(120%); opacity: 0; }
        to   { transform: translateX(0);   opacity: 1; }
      }

      .progress {
        height: 3px;
        background: linear-gradient(90deg, #66bb6a, #ab47bc);
        animation: drain ${DISMISS_MS}ms linear forwards;
        transform-origin: left;
      }

      @keyframes drain {
        from { transform: scaleX(1); }
        to   { transform: scaleX(0); }
      }

      .body {
        display: flex;
        align-items: center;
        gap: 12px;
        padding: 14px 16px 10px;
      }

      .emoji {
        font-size: 34px;
        animation: bounce 0.8s ease infinite alternate;
        flex-shrink: 0;
      }

      @keyframes bounce {
        from { transform: translateY(0); }
        to   { transform: translateY(-4px); }
      }

      .text { flex: 1; }

      .brand {
        font-size: 10px;
        font-weight: 700;
        letter-spacing: 0.1em;
        text-transform: uppercase;
        color: #ab47bc;
        margin-bottom: 2px;
      }

      .title {
        font-size: 15px;
        font-weight: 700;
        color: #2e2e2e;
        margin: 0 0 2px;
      }

      .sub {
        font-size: 12px;
        color: #666;
        margin: 0;
      }

      .next {
        font-size: 11px;
        color: #ab47bc;
        font-weight: 500;
        margin-top: 3px;
      }

      .footer {
        display: flex;
        gap: 8px;
        padding: 0 16px 14px;
      }

      button {
        flex: 1;
        padding: 7px 10px;
        font-size: 12px;
        font-weight: 600;
        border: none;
        border-radius: 8px;
        cursor: pointer;
        transition: opacity 0.15s;
      }

      button:hover { opacity: 0.8; }

      .snooze {
        background: white;
        color: #7b1fa2;
        border: 1.5px solid #ce93d8 !important;
      }

      .close {
        background: #ede7f6;
        color: #7b1fa2;
        flex: 0 0 auto;
        padding: 7px 12px;
      }
    </style>

    <div class="banner">
      <div class="progress"></div>
      <div class="body">
        <div class="emoji">🏃‍♀️</div>
        <div class="text">
          <div class="brand">moovmore</div>
          <p class="title">Time to move!</p>
          <p class="sub">Stand up, stretch, take a walk.</p>
          ${nextTime ? `<p class="next">Next reminder at ${nextTime}</p>` : ""}
        </div>
      </div>
      <div class="footer">
        <button class="snooze" id="snoozeBtn">💤 Snooze 5 min</button>
        <button class="close" id="closeBtn">✕</button>
      </div>
    </div>
  `;

  document.body.appendChild(host);

  shadow.getElementById("snoozeBtn").addEventListener("click", () => {
    chrome.runtime.sendMessage({ action: "snooze" });
    removeBanner();
  });

  shadow.getElementById("closeBtn").addEventListener("click", removeBanner);

  dismissTimer = setTimeout(removeBanner, DISMISS_MS);
}

function handleMessage(message) {
  if (message.action === "showBanner") {
    showBanner(message.nextTime);
  }
}

chrome.runtime.onMessage.addListener(handleMessage);

if (typeof module !== "undefined") {
  module.exports = { showBanner, removeBanner, handleMessage };
}
