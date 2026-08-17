// LeadGen SaaS Chrome Extension - Popup Script

const DEFAULT_API_URL = "http://localhost:8000/api/v1";

let apiUrl = DEFAULT_API_URL;
let authToken = null;

// ---- Init ----
document.addEventListener("DOMContentLoaded", async () => {
  const stored = await chrome.storage.local.get(["auth_token", "api_url"]);
  authToken = stored.auth_token || null;
  apiUrl = stored.api_url || DEFAULT_API_URL;

  if (authToken) {
    document.getElementById("not-logged").style.display = "none";
    document.getElementById("main-content").style.display = "block";
    document.getElementById("auth-token").value = authToken;
    document.getElementById("api-url").value = apiUrl;
    await autofillFromPage();
  } else {
    document.getElementById("not-logged").style.display = "block";
    document.getElementById("main-content").style.display = "none";
  }
});

// ---- Auto-fill from current page ----
async function autofillFromPage() {
  try {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    if (!tab) return;

    // Inject content script to extract page data
    let results;
    try {
      results = await chrome.scripting.executeScript({
        target: { tabId: tab.id },
        func: extractPageData,
      });
    } catch (e) {
      // Can't inject on some pages
      setField("company-website", tab.url || "");
      return;
    }

    const data = results?.[0]?.result;
    if (data && data.name) {
      setField("company-name", data.name || "");
      setField("company-website", data.website || tab.url || "");
      setField("company-email", data.email || "");
      setField("company-industry", data.industry || "");
      setField("company-country", data.country || "");

      // Show auto-detected banner
      document.getElementById("auto-filled-section").style.display = "block";
      document.getElementById("detected-name").textContent = data.name;
      document.getElementById("detected-meta").textContent = [data.industry, data.country].filter(Boolean).join(" · ");
      document.getElementById("status-text").textContent = "Auto-detected ✓";
    } else {
      setField("company-website", tab.url || "");
    }
  } catch (err) {
    console.error("Autofill error:", err);
  }
}

// ---- Data extraction (runs in page context) ----
function extractPageData() {
  const isLinkedIn = window.location.hostname.includes("linkedin.com");
  
  if (isLinkedIn) {
    // LinkedIn company page
    const name = document.querySelector("h1.org-top-card-summary__title, .org-top-card-primary-content__name")?.innerText?.trim()
                 || document.querySelector("h1")?.innerText?.trim() || "";
    
    const website = document.querySelector("a[data-control-name='visit_company_website']")?.href
                    || document.querySelector(".org-top-card-summary-info-list__info-item a")?.href || "";
    
    const industry = document.querySelector(".org-top-card-summary-info-list__info-item:nth-child(2)")?.innerText?.trim()
                     || document.querySelector(".org-page-details__definition-text")?.innerText?.trim() || "";
    
    const headquarters = document.querySelector(".org-top-card-summary-info-list__info-item:nth-child(3)")?.innerText?.trim() || "";
    
    return { name, website, industry, country: headquarters, email: "", source: "linkedin" };
  }

  // Generic page
  const name = document.querySelector('meta[property="og:site_name"]')?.content
               || document.querySelector('meta[name="application-name"]')?.content
               || document.title?.split(" - ")[0]?.split(" | ")[0]?.trim() || "";

  const email = [...document.querySelectorAll("a[href^='mailto:']")]
    .map(a => a.href.replace("mailto:", "").split("?")[0])
    .find(e => e && !e.includes("example")) || "";

  const phone = [...document.querySelectorAll("a[href^='tel:']")]
    .map(a => a.href.replace("tel:", ""))[0] || "";

  const description = document.querySelector('meta[name="description"]')?.content || "";

  return { name, website: window.location.origin, email, phone, description, source: "generic" };
}

// ---- Save Lead ----
async function saveLead() {
  const name = document.getElementById("company-name").value.trim();
  if (!name) { showToast("Company name is required", "error"); return; }

  const btn = document.getElementById("save-btn");
  btn.disabled = true;
  btn.textContent = "Saving...";

  const payload = {
    name,
    website: document.getElementById("company-website").value.trim() || null,
    email: document.getElementById("company-email").value.trim() || null,
    industry: document.getElementById("company-industry").value.trim() || null,
    country: document.getElementById("company-country").value.trim() || null,
    description: document.getElementById("company-notes").value.trim() || null,
  };

  try {
    const resp = await fetch(`${apiUrl}/companies/`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${authToken}`,
      },
      body: JSON.stringify(payload),
    });

    if (resp.ok) {
      showToast("✅ Lead saved successfully!", "success");
      clearForm();
      document.getElementById("status-text").textContent = "Lead saved ✓";
    } else if (resp.status === 401) {
      showToast("Session expired. Please login again.", "error");
      authToken = null;
      await chrome.storage.local.remove("auth_token");
    } else {
      const err = await resp.json();
      showToast(err.detail || "Failed to save lead", "error");
    }
  } catch (e) {
    showToast("Connection error. Is the server running?", "error");
  } finally {
    btn.disabled = false;
    btn.textContent = "💾 Save Lead to LeadGen";
  }
}

// ---- Tab switching ----
function switchTab(tab) {
  document.querySelectorAll(".tab").forEach(t => t.classList.remove("active"));
  document.querySelectorAll("[id^='tab-']").forEach(t => t.style.display = "none");
  event.target.classList.add("active");
  document.getElementById(`tab-${tab}`).style.display = "block";
}

// ---- Settings ----
async function saveSettings() {
  const token = document.getElementById("auth-token").value.trim();
  const url = document.getElementById("api-url").value.trim() || DEFAULT_API_URL;

  await chrome.storage.local.set({ auth_token: token, api_url: url });
  authToken = token;
  apiUrl = url;

  if (token) {
    document.getElementById("not-logged").style.display = "none";
    document.getElementById("main-content").style.display = "block";
    showToast("Settings saved!", "success");
    switchTab("capture");
  }
}

async function logout() {
  await chrome.storage.local.remove(["auth_token"]);
  authToken = null;
  document.getElementById("not-logged").style.display = "block";
  document.getElementById("main-content").style.display = "none";
}

function openDashboard() {
  chrome.tabs.create({ url: "http://localhost:3000/dashboard/settings" });
}

// ---- Helpers ----
function setField(id, value) {
  const el = document.getElementById(id);
  if (el && value) el.value = value;
}

function clearForm() {
  ["company-name", "company-website", "company-email", "company-industry",
   "company-country", "company-notes"].forEach(id => {
    document.getElementById(id).value = "";
  });
  document.getElementById("auto-filled-section").style.display = "none";
}

function showToast(msg, type = "info") {
  const t = document.getElementById("toast");
  t.textContent = msg;
  t.className = `toast ${type} show`;
  setTimeout(() => t.classList.remove("show"), 3000);
}
