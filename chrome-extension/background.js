// LeadGen SaaS - Service Worker

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.type === "OPEN_POPUP") {
    chrome.action.openPopup();
  }
});

// Handle install
chrome.runtime.onInstalled.addListener((details) => {
  if (details.reason === "install") {
    chrome.tabs.create({ url: "http://localhost:3000/dashboard/settings" });
  }
});
