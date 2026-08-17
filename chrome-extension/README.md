# LeadGen SaaS - Chrome Extension

1-click lead capture from LinkedIn and any website directly into your LeadGen account.

## Installation

1. Open Chrome → go to `chrome://extensions/`
2. Enable **Developer Mode** (top right toggle)
3. Click **Load unpacked**
4. Select the `chrome-extension` folder from this project

## Setup

1. Click the LeadGen extension icon in your browser toolbar
2. Go to **Settings** tab
3. Paste your API URL (default: `http://localhost:8000/api/v1`)
4. Paste your access token from LeadGen Dashboard → Settings → API Key
5. Click **Save Settings**

## Usage

### On LinkedIn
- Visit any company page on LinkedIn
- A **"Save to LeadGen"** button will appear automatically
- Click it to open the extension popup with auto-filled data
- Review/edit and click **Save Lead**

### On any website
- Click the LeadGen extension icon
- Company info auto-detected from the page
- Add any missing details
- Click **Save Lead to LeadGen**

## Features
- ✅ Auto-detect company name, website, industry from any page
- ✅ LinkedIn company page scraping
- ✅ 1-click save with auto-fill
- ✅ Duplicate detection (skips if website already exists)
- ✅ Works offline with stored auth token
