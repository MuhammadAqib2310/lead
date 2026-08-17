# Requirements Document

## Introduction

This document defines requirements for 12 high-impact features to be added to the existing LeadGen SaaS application (FastAPI/Python backend). The features span lead capture, email verification, AI qualification, team collaboration, integrations, developer API access, white-labeling, data enrichment, landing page improvements, onboarding, weekly reports, and duplicate detection. All features build on the existing Company, Contact, User, Subscription, and APIUsage models.

---

## Glossary

- **LeadGen_System**: The existing FastAPI-based lead generation SaaS backend
- **Chrome_Extension**: The browser extension installed by users for 1-click lead capture
- **Email_Verifier**: The subsystem that validates email deliverability via third-party APIs
- **AI_Qualifier**: The subsystem that processes natural-language lead criteria and scores companies
- **Team_Manager**: The subsystem that manages multi-user accounts, member roles, and lead assignments
- **Integration_Hub**: The subsystem that manages outbound webhooks to Zapier, HubSpot, Salesforce, and Slack
- **Developer_API**: The public REST API with API-key authentication for third-party developers
- **White_Label_System**: The subsystem that applies custom branding per agency account
- **Enrichment_Engine**: The subsystem that fills missing fields on uploaded CSV lead data
- **Onboarding_Flow**: The guided tour shown to newly registered users
- **Report_Scheduler**: The Celery-based weekly email report system
- **Duplicate_Detector**: The subsystem that identifies and merges duplicate company records
- **User**: An authenticated account holder in the LeadGen_System
- **Team_Owner**: A User who created a team and holds administrative rights over it
- **Team_Member**: A User who has been invited to join a team by a Team_Owner
- **Lead**: A Company record stored in the LeadGen_System
- **API_Key**: A unique 64-character token assigned to a Developer_API user
- **Verification_Badge**: A UI indicator showing whether an email address passed deliverability checks
- **AI_Score**: A numeric value between 0 and 100 representing how well a Lead matches the user's ideal customer profile
- **Webhook_Event**: A JSON payload sent by the Integration_Hub to a registered endpoint URL when a trigger condition is met
- **White_Label_Config**: A record containing a custom domain, logo URL, and color scheme for a white-label agency

---

## Requirements

### Requirement 1: Chrome Extension — 1-Click Lead Capture

**User Story:** As a sales professional, I want a Chrome extension that captures leads from LinkedIn and any website directly into my LeadGen account, so that I can build my lead list without switching between tabs.

#### Acceptance Criteria

1. THE Chrome_Extension SHALL provide a browser action button visible on all web pages.
2. WHEN the User clicks the browser action button on a LinkedIn profile page, THE Chrome_Extension SHALL auto-fill company name, job title, full name, email, LinkedIn URL, and website from the page DOM into a capture form.
3. WHEN the User clicks the browser action button on a non-LinkedIn web page, THE Chrome_Extension SHALL auto-fill the company name, website URL, and any visible email addresses into the capture form.
4. WHEN the User submits the capture form, THE Chrome_Extension SHALL send the lead data to the `POST /api/v1/companies` endpoint using the User's stored API key.
5. IF the submission request returns HTTP 200, THEN THE Chrome_Extension SHALL display a "Lead saved ✅" confirmation message for 3 seconds.
6. IF the submission request returns an error status code, THEN THE Chrome_Extension SHALL display the error message returned by the LeadGen_System.
7. THE Chrome_Extension SHALL store the User's API key in Chrome's `chrome.storage.sync` namespace after the User logs in via the extension popup.
8. WHEN the User is not authenticated, THE Chrome_Extension SHALL display a login form and SHALL NOT allow lead capture until authentication succeeds.
9. THE Chrome_Extension SHALL support Chrome browser version 114 and above using Manifest V3.

---

### Requirement 2: Email Verification

**User Story:** As a lead researcher, I want to verify scraped email addresses before outreach, so that I can avoid bounce rates and protect my sender reputation.

#### Acceptance Criteria

1. WHEN a User requests verification of a single email address via `POST /api/v1/email-verify/single`, THE Email_Verifier SHALL return a verification result within 10 seconds containing: `email`, `status` (valid / invalid / risky / unknown), `reason`, and `provider`.
2. WHEN a User requests bulk verification via `POST /api/v1/email-verify/bulk`, THE Email_Verifier SHALL accept a list of up to 500 email addresses and return a verification result for each address.
3. THE Email_Verifier SHALL call the ZeroBounce API for verification and SHALL fall back to Hunter.io if ZeroBounce returns an error.
4. WHEN an email is verified with status "valid", THE LeadGen_System SHALL store a `email_verified = true` flag and `email_verified_at` timestamp on the associated Contact record.
5. WHEN an email is verified with status "invalid" or "risky", THE LeadGen_System SHALL store `email_verified = false` on the associated Contact record.
6. THE LeadGen_System SHALL display a "✅ Verified" badge next to email addresses where `email_verified = true` in all lead and contact list views.
7. THE LeadGen_System SHALL display a "⚠️ Risky" badge next to email addresses where the verification status is "risky".
8. IF a User's subscription plan does not include email verification, THEN THE Email_Verifier SHALL return HTTP 403 with the message "Email verification requires Pro plan or above."
9. THE Email_Verifier SHALL cache verification results for 30 days so that re-verifying the same address within 30 days returns the cached result without an API call.

---

### Requirement 3: AI Lead Qualification

**User Story:** As a sales manager, I want to describe my ideal customer in plain English and have the AI automatically find and score matching leads, so that I can focus on high-probability prospects.

#### Acceptance Criteria

1. WHEN a User submits a natural-language query to `POST /api/v1/ai/qualify-leads`, THE AI_Qualifier SHALL parse the query to extract filters including: industry, country, employee count range, revenue range, and technology keywords.
2. WHEN filters are extracted, THE AI_Qualifier SHALL query the Company table using the extracted filters and return a paginated list of matching companies, up to 100 per page.
3. THE AI_Qualifier SHALL assign an AI_Score between 0 and 100 to each returned company based on how well it matches the natural-language criteria.
4. THE AI_Qualifier SHALL use the existing `OPENAI_MODEL` configured in `Settings` to process natural-language queries.
5. WHEN a natural-language query cannot be parsed into any filter, THE AI_Qualifier SHALL return HTTP 422 with a descriptive error message explaining which part of the query was not understood.
6. THE AI_Qualifier SHALL count each natural-language qualification request against the User's `monthly_ai_limit` in the Subscription model.
7. WHEN a User's `ai_used` count reaches `monthly_ai_limit`, THE AI_Qualifier SHALL return HTTP 429 with the message "Monthly AI credit limit reached. Please upgrade your plan."
8. THE AI_Qualifier SHALL return results sorted by AI_Score in descending order by default.

---

### Requirement 4: Team Collaboration

**User Story:** As a sales team lead, I want to share a LeadGen account with my team members, assign leads, leave comments, and track activity, so that my team can collaborate efficiently on the same lead database.

#### Acceptance Criteria

1. WHEN a Team_Owner sends `POST /api/v1/teams/invite` with a valid email address, THE Team_Manager SHALL create a pending invitation record and send an invitation email to that address.
2. WHEN an invited User accepts the invitation via the invitation link, THE Team_Manager SHALL add the User as a Team_Member under the Team_Owner's account with a default role of "member".
3. THE Team_Manager SHALL support two team roles: "admin" (can invite/remove members and assign leads) and "member" (can view and comment on leads).
4. WHEN a Team_Owner or team admin assigns a Lead to a Team_Member via `POST /api/v1/teams/leads/{lead_id}/assign`, THE Team_Manager SHALL record the assignment and send an in-app notification to the assigned Team_Member.
5. WHEN a Team_Member posts a comment on a Lead via `POST /api/v1/teams/leads/{lead_id}/comments`, THE Team_Manager SHALL store the comment with the author's user ID and timestamp.
6. THE Team_Manager SHALL provide `GET /api/v1/teams/activity-log` returning team activity events (lead assigned, comment added, lead status changed) sorted by timestamp descending, paginated at 50 events per page.
7. WHEN a Team_Member is removed from the team via `DELETE /api/v1/teams/members/{member_id}`, THE Team_Manager SHALL revoke the member's access to shared team leads and reassign their open leads to the Team_Owner.
8. THE Team_Manager SHALL enforce team size limits based on the Team_Owner's subscription plan: Free = 1 member, Starter = 3 members, Pro = 10 members, Enterprise = unlimited.
9. WHILE a User is a Team_Member, THE LeadGen_System SHALL scope all lead searches and list views to show the shared team lead database.

---

### Requirement 5: Webhook Integrations (Zapier, HubSpot, Salesforce, Slack)

**User Story:** As a RevOps engineer, I want leads to automatically sync to my CRM and notify my Slack channel, so that my team is always working from up-to-date data.

#### Acceptance Criteria

1. WHEN a User registers a webhook endpoint via `POST /api/v1/integrations/webhooks`, THE Integration_Hub SHALL store the endpoint URL, secret token, and list of subscribed event types (lead.created, lead.updated, lead.assigned, lead.status_changed).
2. WHEN a subscribed event occurs, THE Integration_Hub SHALL deliver a Webhook_Event to all registered endpoints for that event type within 30 seconds.
3. THE Integration_Hub SHALL sign each Webhook_Event payload with an HMAC-SHA256 signature using the stored secret token and include it in the `X-LeadGen-Signature` header.
4. IF a webhook delivery attempt returns a non-2xx HTTP status, THEN THE Integration_Hub SHALL retry the delivery up to 3 times with exponential backoff (10s, 30s, 90s).
5. THE Integration_Hub SHALL provide a `GET /api/v1/integrations/webhooks/{webhook_id}/logs` endpoint returning the last 100 delivery attempts with status, timestamp, and response body.
6. WHERE the User has enabled Zapier integration, THE Integration_Hub SHALL expose a Zapier-compatible REST trigger endpoint at `GET /api/v1/integrations/zapier/trigger` that returns the 10 most recently created leads.
7. WHERE the User has enabled HubSpot integration, THE Integration_Hub SHALL sync new leads to HubSpot Contacts using the HubSpot v3 Contacts API upon `lead.created` events.
8. WHERE the User has enabled Slack integration, THE Integration_Hub SHALL post a formatted message to the configured Slack channel via Slack Incoming Webhooks upon `lead.created` and `lead.assigned` events.
9. THE Integration_Hub SHALL allow Users to delete registered webhooks via `DELETE /api/v1/integrations/webhooks/{webhook_id}`.

---

### Requirement 6: Developer API Access

**User Story:** As a developer, I want to access lead data through a documented public API using an API key, so that I can integrate LeadGen data into my own applications and workflows.

#### Acceptance Criteria

1. THE Developer_API SHALL authenticate requests using an API_Key passed in the `X-API-Key` HTTP header.
2. WHEN a User requests a new API_Key via `POST /api/v1/developer/api-key`, THE Developer_API SHALL generate a cryptographically random 64-character key, store its SHA-256 hash in the User model, and return the plaintext key once.
3. THE Developer_API SHALL expose the following endpoints: `GET /api/v1/developer/companies` (search), `GET /api/v1/developer/companies/{id}`, `GET /api/v1/developer/contacts`, `POST /api/v1/developer/companies` (create lead).
4. THE Developer_API SHALL track each API call in the `api_usage` table with: `user_id`, `endpoint`, `method`, `status_code`, `response_time_ms`, and `created_at`.
5. WHEN a User's monthly API call count reaches the plan limit, THE Developer_API SHALL return HTTP 429 with the message "API rate limit exceeded."
6. THE Developer_API SHALL apply a rate limit of 60 requests per minute per API_Key using the existing SlowAPI limiter.
7. IF an invalid or expired API_Key is provided, THEN THE Developer_API SHALL return HTTP 401 with the message "Invalid API key."
8. THE LeadGen_System SHALL provide `GET /api/v1/developer/usage` returning the current month's API call count, broken down by endpoint, for the authenticated User.
9. THE Developer_API SHALL return all responses in JSON format conforming to the existing Pydantic schemas.

---

### Requirement 7: White Label for Agencies

**User Story:** As a marketing agency owner, I want to rebrand the LeadGen platform with my own logo, colors, and domain, so that I can resell the service to my clients under my brand.

#### Acceptance Criteria

1. THE White_Label_System SHALL allow Enterprise plan Users to create a White_Label_Config via `POST /api/v1/white-label/config` containing: `custom_domain`, `logo_url`, `primary_color` (hex), `secondary_color` (hex), and `brand_name`.
2. WHEN a request arrives at a registered `custom_domain`, THE White_Label_System SHALL serve the frontend application with the corresponding White_Label_Config applied to all UI elements.
3. THE White_Label_System SHALL replace the default "LeadGen SaaS" name, logo, and color scheme with the White_Label_Config values in all pages, email templates, and PDF exports.
4. WHEN an agency client registers via the white-label domain, THE White_Label_System SHALL associate the new User's account with the agency's team and SHALL apply the agency's subscription plan limits.
5. IF a User on a non-Enterprise plan attempts to create a White_Label_Config, THEN THE White_Label_System SHALL return HTTP 403 with the message "White-label requires Enterprise plan."
6. THE White_Label_System SHALL allow the agency to set a custom SMTP sender address for all outbound emails sent to their sub-users via `PATCH /api/v1/white-label/config`.
7. WHEN a White_Label_Config is deleted, THE White_Label_System SHALL revert all associated sub-user accounts to the default LeadGen branding.

---

### Requirement 8: Data Enrichment via CSV Upload

**User Story:** As a data analyst, I want to upload a CSV of company names and have the system automatically fill in missing contact info, so that I can enrich incomplete lead lists without manual research.

#### Acceptance Criteria

1. WHEN a User uploads a CSV file via `POST /api/v1/enrichment/upload`, THE Enrichment_Engine SHALL accept files up to 10 MB and containing up to 5,000 rows.
2. THE Enrichment_Engine SHALL parse the CSV and map columns to Company fields using header name matching (case-insensitive).
3. WHEN a CSV row contains a company name or website, THE Enrichment_Engine SHALL attempt to fill missing fields (email, phone, LinkedIn, employee_count, industry, description, technologies) by calling the existing `scrape_website` service.
4. THE Enrichment_Engine SHALL process CSV rows asynchronously via Celery and SHALL provide a job status endpoint at `GET /api/v1/enrichment/jobs/{job_id}` returning: `status` (pending / processing / completed / failed), `total_rows`, `processed_rows`, and `enriched_count`.
5. WHEN enrichment is complete, THE Enrichment_Engine SHALL make the enriched data available for download as a CSV via `GET /api/v1/enrichment/jobs/{job_id}/download`.
6. IF a CSV row cannot be matched to a company, THEN THE Enrichment_Engine SHALL mark that row as "not_enriched" in the output file with a reason column.
7. IF the uploaded file is not valid CSV format or exceeds 10 MB, THEN THE Enrichment_Engine SHALL return HTTP 422 with a descriptive validation error.
8. THE Enrichment_Engine SHALL count one enrichment credit per successfully enriched row against the User's monthly export limit.

---

### Requirement 9: Landing Page Upgrade

**User Story:** As a marketing manager, I want a professional landing page with testimonials, pricing comparison, demo video, and trust badges, so that visitor-to-trial conversion rates improve.

#### Acceptance Criteria

1. THE LeadGen_System SHALL serve a landing page at the root URL (`/`) containing: a hero section, features section, testimonials section, pricing comparison table, demo video embed, and trust badges section.
2. THE LeadGen_System SHALL display at least 3 customer testimonials on the landing page, each containing: customer name, company, avatar image, and testimonial text.
3. THE LeadGen_System SHALL display a pricing comparison table showing Free, Starter, Pro, and Enterprise plans side by side with feature checkmarks and monthly/annual price options.
4. THE LeadGen_System SHALL embed a product demo video (YouTube or self-hosted) in the landing page that loads lazily and does not block page rendering.
5. THE LeadGen_System SHALL display trust badges including: SSL Secured, GDPR Compliant, SOC2 badge placeholder, and a customer count indicator.
6. THE LeadGen_System SHALL achieve a Lighthouse performance score of 80 or above on the landing page for both mobile and desktop viewports.
7. WHEN a visitor clicks any "Start Free Trial" call-to-action button, THE LeadGen_System SHALL navigate the visitor to the registration page.

---

### Requirement 10: Onboarding Flow for New Users

**User Story:** As a new user, I want a guided step-by-step tour after I register, so that I can understand the core workflow and start generating leads quickly.

#### Acceptance Criteria

1. WHEN a new User completes registration for the first time, THE Onboarding_Flow SHALL automatically start a guided tour on the dashboard.
2. THE Onboarding_Flow SHALL consist of exactly 3 steps presented as sequential modal overlays: Step 1 "Search Leads", Step 2 "Save to List", Step 3 "Generate Cold Email".
3. WHEN the User completes a step by performing the described action, THE Onboarding_Flow SHALL advance to the next step automatically.
4. THE Onboarding_Flow SHALL allow the User to skip the tour at any step by clicking a "Skip Tour" button.
5. WHEN the User completes or skips the tour, THE LeadGen_System SHALL set an `onboarding_completed` flag on the User record and SHALL NOT show the tour again.
6. IF the User closes the browser during the tour without completing it, THEN THE Onboarding_Flow SHALL resume from the last incomplete step on the User's next login.
7. THE Onboarding_Flow SHALL display a progress indicator showing the current step number out of total steps (e.g., "Step 2 of 3").
8. WHEN a User completes Step 3, THE Onboarding_Flow SHALL display a congratulations screen with a "Go to Dashboard" button and a pre-filled cold email sample.

---

### Requirement 11: Weekly Report Email

**User Story:** As an account holder, I want a weekly summary email every Monday, so that I can review my lead generation progress, pipeline status, and upcoming follow-ups without logging in.

#### Acceptance Criteria

1. THE Report_Scheduler SHALL send a weekly report email to every active User with a verified email address every Monday at 09:00 UTC.
2. THE weekly report email SHALL contain: total leads scraped in the past 7 days, total leads added to saved lists, pipeline stage summary (counts per stage), and a list of up to 10 leads flagged for follow-up in the next 7 days.
3. THE Report_Scheduler SHALL use the existing `email_service` to send reports via the configured SMTP settings.
4. WHEN a User opts out of weekly reports via `PATCH /api/v1/users/me/preferences` with `weekly_report_enabled: false`, THE Report_Scheduler SHALL exclude that User from all future report sends.
5. THE weekly report email SHALL include an unsubscribe link that calls `GET /api/v1/reports/unsubscribe?token={token}` to opt the User out without requiring login.
6. IF no leads were scraped or added in the past 7 days, THEN THE Report_Scheduler SHALL still send the email with zero-value counts and a motivational call-to-action to start prospecting.
7. THE Report_Scheduler SHALL log each email send attempt (success or failure) in the existing notification model with type "weekly_report".
8. THE Report_Scheduler SHALL use Celery beat to schedule the Monday 09:00 UTC recurring task, using the existing `celery_app` configuration.

---

### Requirement 12: Lead Duplicate Detection

**User Story:** As a lead researcher, I want the system to detect and merge duplicate company entries, so that my lead database stays clean and I don't waste time on redundant outreach.

#### Acceptance Criteria

1. WHEN a new Company record is created or updated, THE Duplicate_Detector SHALL check for existing records with a name similarity score above 85% (using fuzzy string matching) or identical website domain.
2. WHEN a duplicate is detected during creation, THE Duplicate_Detector SHALL return HTTP 409 with a `duplicate_of` field containing the ID and name of the existing record, and SHALL NOT create the duplicate.
3. THE Duplicate_Detector SHALL provide `GET /api/v1/duplicates` returning a paginated list of all detected duplicate pairs in the database, with similarity score and both record IDs.
4. WHEN a User confirms a merge via `POST /api/v1/duplicates/merge`, THE Duplicate_Detector SHALL merge the two records by: keeping the record with more non-null fields, copying any unique non-null values from the discarded record, reassigning all related Contact, Favorite, SavedList, and Pipeline records to the surviving record, then deleting the discarded record.
5. WHEN a User dismisses a duplicate pair via `POST /api/v1/duplicates/dismiss`, THE Duplicate_Detector SHALL mark that pair as intentionally distinct and SHALL NOT flag it again in future scans.
6. THE LeadGen_System SHALL display a "Similar companies" suggestion panel on the Company detail page showing up to 5 companies with a similarity score above 70%.
7. THE Duplicate_Detector SHALL run a full database deduplication scan asynchronously via Celery, triggerable via `POST /api/v1/duplicates/scan`, and SHALL return a job ID for progress tracking.
8. IF a merge target record ID does not exist, THEN THE Duplicate_Detector SHALL return HTTP 404 with the message "Company record not found."
