// LeadGen SaaS - Content Script
// Runs on LinkedIn pages to inject quick-capture button

(function() {
  "use strict";

  // Avoid double injection
  if (document.getElementById("leadgen-capture-btn")) return;

  function injectCaptureButton() {
    // On LinkedIn company pages
    const topCard = document.querySelector(".org-top-card-primary-content__actions, .org-top-card-summary-info-list");
    if (!topCard) return;

    const btn = document.createElement("button");
    btn.id = "leadgen-capture-btn";
    btn.innerHTML = `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="display:inline;margin-right:6px;vertical-align:middle"><path d="M12 5v14M5 12h14"/></svg>Save to LeadGen`;
    btn.style.cssText = `
      background: #1e40af; color: white; border: none; padding: 8px 16px;
      border-radius: 8px; font-size: 13px; font-weight: 600; cursor: pointer;
      display: inline-flex; align-items: center; gap: 4px;
      transition: background 0.2s; margin-left: 8px;
    `;
    btn.onmouseenter = () => btn.style.background = "#1d4ed8";
    btn.onmouseleave = () => btn.style.background = "#1e40af";
    btn.onclick = () => {
      // Open extension popup via message
      chrome.runtime.sendMessage({ type: "OPEN_POPUP" });
    };

    topCard.appendChild(btn);
  }

  // Try on load and after navigation (LinkedIn is SPA)
  setTimeout(injectCaptureButton, 1500);

  const observer = new MutationObserver(() => {
    if (!document.getElementById("leadgen-capture-btn")) {
      setTimeout(injectCaptureButton, 1000);
    }
  });
  observer.observe(document.body, { childList: true, subtree: true });
})();
