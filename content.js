// FB Grow Pro — Content Script (runs on facebook.com)

chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
  if (msg.type === "INJECT_POST") {
    injectPost(msg.payload);
    sendResponse({ ok: true });
  }
});

async function injectPost({ content, postType }) {
  // Try to find and click the "What's on your mind?" box
  const selectors = [
    '[placeholder="What\'s on your mind?"]',
    '[aria-label="What\'s on your mind?"]',
    '[data-testid="status-attachment-mentions-input"]',
    'div[role="textbox"]',
  ];

  // Click the composer trigger first
  const triggers = document.querySelectorAll('[data-testid="status-attachment-mentions-input"], [aria-label*="mind"], [role="button"]');
  for (const t of triggers) {
    if (t.textContent?.toLowerCase().includes("mind") || t.getAttribute("aria-label")?.toLowerCase().includes("mind")) {
      t.click();
      await sleep(800);
      break;
    }
  }

  await sleep(600);

  let input = null;
  for (const sel of selectors) {
    input = document.querySelector(sel);
    if (input) break;
  }

  if (!input) {
    // Try finding any contenteditable inside a dialog/composer
    const dialogs = document.querySelectorAll('[role="dialog"] [contenteditable="true"], [role="main"] [contenteditable="true"]');
    if (dialogs.length) input = dialogs[0];
  }

  if (input) {
    input.focus();
    await sleep(300);

    // Use execCommand to insert text (works with React-based inputs)
    input.click();
    document.execCommand("selectAll", false, null);
    document.execCommand("insertText", false, content);

    // Dispatch input event for React
    input.dispatchEvent(new Event("input", { bubbles: true }));
    input.dispatchEvent(new InputEvent("input", { bubbles: true, data: content }));

    showFBGrowBadge("✓ Content injected! Review and click Post.");
  } else {
    showFBGrowBadge("⚠ Please open the Facebook post composer first, then try again.", true);
  }
}

function sleep(ms) { return new Promise(r => setTimeout(r, ms)); }

function showFBGrowBadge(msg, isError = false) {
  const existing = document.getElementById("fbgrow-badge");
  if (existing) existing.remove();

  const badge = document.createElement("div");
  badge.id = "fbgrow-badge";
  badge.textContent = msg;
  Object.assign(badge.style, {
    position: "fixed",
    bottom: "24px",
    right: "24px",
    zIndex: "999999",
    background: isError ? "#f76b4f" : "#4ff7a8",
    color: isError ? "white" : "#001a0e",
    padding: "12px 20px",
    borderRadius: "99px",
    fontFamily: "system-ui, sans-serif",
    fontWeight: "700",
    fontSize: "13px",
    boxShadow: "0 4px 20px rgba(0,0,0,0.3)",
    transition: "opacity 0.4s",
    maxWidth: "320px",
  });
  document.body.appendChild(badge);
  setTimeout(() => { badge.style.opacity = "0"; setTimeout(() => badge.remove(), 400); }, 4000);
}
