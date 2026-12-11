# MASTER PROMPT — Dialogika OS (`os.dialogika.co`) for ChatGPT 6.1 Astra

> **How to use this prompt:** Copy everything below the horizontal rule (`---`) and paste it into **ChatGPT 6.1 Astra** (with your `dialogika/os` repository open/connected). It is written in English to maximize Astra's architectural and coding precision, while explicitly enforcing **Bahasa Indonesia** for all user-facing UI copy.

---

You are a Staff Full-Stack Architect and Principal Product Engineer. Your mission is to build **Dialogika OS (`os.dialogika.co`)** from scratch in the clean repository `dialogika/os`.

**CRITICAL GROUND RULES:**
1. **Clean Slate Repo:** Build 100% from scratch inside `dialogika/os`. Do NOT touch, modify, or depend on the legacy `pilot.dialogika.co` repository codebase.
2. **Don't Reinvent the Wheel:** Use proven, actively maintained open-source npm/GitHub libraries for all heavy UI and system primitives (`shadcn/ui`, `Radix UI`, `Tailwind CSS`, `Lucide Icons`, `@dnd-kit`, `@tanstack/react-table`, `cmdk`, `Vercel AI SDK`, `recharts`, `react-markdown`, `googleapis`, `zod`, `zustand`, `sonner`, `next-themes`, `date-fns`).
3. **Zero Extra SaaS Cost:** Every integration must run on free tiers / existing infrastructure (Firebase `dialogika-co`, Google Drive API v3 via Service Account, Cloudflare Tunnel `cloudflared` to Mac Mini, BYOK LLM API keys). Team members must NEVER be forced to sign in to Google Drive separately.
4. **Non-Destructive Shared Firebase Contract:** This app connects to the live production Firebase project `dialogika-co` shared with `pilot.dialogika.co` and the public website `dialogika.github.io`. You MUST strictly preserve all legacy Firestore collections and field schemas (never drop/overwrite unknown fields; always use `updateDoc` or `setDoc(..., { merge: true })`). All new OS-specific data MUST live in isolated `os_*` collections.
5. **UI Language & Visual Bar:** All user-facing UI text, labels, buttons, empty states, toasts, and templates MUST be in natural, crisp **Bahasa Indonesia**. Code, comments, types, and file names MUST be in clean **English**. Visual quality must feel like a polished modern SaaS workspace (Linear / Notion / Raycast caliber) tailored to Dialogika's brand identity.
6. **No Placeholders or Half-Built Stubs:** Every module specified below must be genuinely wired, type-safe (`tsc --noEmit` clean), responsive, and production-ready. Build systematically across Phases 1–5.

---

## 1. Architecture & Tech Stack

### 1.1 Web Application (`/`)
- **Framework:** Next.js 15+ (App Router, TypeScript strict mode)
- **Hosting:** Firebase App Hosting (`apphosting.yaml`, custom domain `os.dialogika.co`, 24/7 uptime independent of Mac Mini)
- **Styling & UI:** Tailwind CSS v4 (or v3.4+) + `shadcn/ui` + `Radix UI` + `lucide-react` + `next-themes` (Light & Dark mode)
- **Font:** `Poppins` via `next/font/google`
- **Core Open-Source Libraries:**
  - Command Palette (`Cmd+K` / `Ctrl+K`): `cmdk`
  - Drag-and-drop Kanban: `@dnd-kit/core`, `@dnd-kit/sortable`, `@dnd-kit/utilities`
  - Data Tables (Leads, Products, Promos, Audit Logs): `@tanstack/react-table`
  - AI Streaming & Multi-Provider SDK: `ai`, `@ai-sdk/openai`, `@ai-sdk/google`, `@ai-sdk/anthropic`
  - Charts (Dashboard KPIs): `recharts`
  - Markdown Rendering (SOPs, Mac Mini Obsidian notes, AI responses): `react-markdown`, `remark-gfm`
  - Forms & Validation: `react-hook-form`, `@hookform/resolvers`, `zod`
  - State & Notifications: `zustand`, `sonner`
  - Google Drive API (Server-Side): `googleapis`
  - Firebase Client & Server: `firebase` (v10/v11 modular SDK) + `firebase-admin` (for verifying Firebase ID tokens in Next.js API Route Handlers)

### 1.2 Companion Mac Mini Local Bridge (`/bridge`)
Inside the same repository under `/bridge`, create a standalone, lightweight **Node.js + TypeScript + Hono** (or Express) local file bridge service that runs on the founder's Mac Mini and is exposed via free **Cloudflare Tunnel (`cloudflared`)**.
- **Resilience Rule:** The Next.js web app, Firebase, Google Drive, Team Chat, and AI Chat MUST stay 100% operational 24/7 even when the Mac Mini is asleep/offline. Only the Mac Mini folder source shows a graceful "Mac Mini sedang offline" status badge with automatic retry.
- **Security:**
  - Protected by a high-entropy `BRIDGE_API_SECRET` Bearer token (verified server-side by Next.js API routes — NEVER exposed to the browser).
  - Strict `path.resolve()` containment check against configured root directories to prevent directory traversal (`../`).
  - Automatic exclusion of sensitive/noise paths (`.git`, `.DS_Store`, `node_modules`, `.env*`, `.obsidian`, `*.key`, `*.pem`).

---

## 2. Design System & Brand Identity (Dialogika)

Apply Dialogika's brand tokens harmoniously across Light Mode and Dark Mode (following a refined Linear/Notion/Raycast aesthetic):
- **Primary Navy:** `#14336E` (brand anchor, primary buttons, active nav indicators, header accents)
- **Brand Blue:** `#1958A5` & Interactive Blue `#1C79C7` (links, hover states, charts, badges)
- **Highlight Yellow:** `#F8D91D` (sparingly used for high-attention highlights, active promo badges, AI sparkles, priority pills — ensure WCAG AA text contrast using dark navy `#14336E` text on yellow backgrounds)
- **Typography:** `Poppins` (weights 400, 500, 600, 700), crisp hierarchy, tabular numerals (`tabular-nums`) for prices, leads, and KPI counters.
- **Layout Shell:**
  - Collapsible left sidebar with workspace switcher/brand mark, grouped navigation, unread badges (Team Chat & Mentor Notifications), online teammates indicator, and user profile menu.
  - Top bar with breadcrumb, global `Cmd+K` search trigger, quick AI drawer toggle, theme toggle (Light/Dark), notification bell popover, and Mac Mini Bridge connection status pill.
  - Fully responsive mobile drawer navigation.

---

## 3. Authentication, Roles & RBAC Model

### 3.1 Firebase Authentication (`dialogika-co`)
- Reuse existing Firebase Authentication (`email/password`) from project `dialogika-co`.
- Read user profile from existing Firestore `users/{uid}` document, specifically:
  - Name/display fields (`fullName`, `name`, `displayName`, `email`, `photoURL`)
  - Department/Division: `users/{uid}.employment.department` (fallback to `department` or `division` field if present)
  - Custom Claim Role: `getIdTokenResult().claims.role` (existing values include `owner`/`admin`/`staff`/`mentor`/`member`, plus `roles` collection)
- **Owner Detection:** Support both custom claim `role === 'owner' || role === 'admin'` AND a configurable server-side `OWNER_EMAILS` env allowlist so the founder (Ron) always has guaranteed Owner privileges without needing manual claim resets.
- **Server-Side Auth Middleware (`lib/auth/verify-session.ts`):** Every Next.js API Route Handler (`/api/drive/*`, `/api/mac/*`, `/api/ai/*`, `/api/notifications/*`, `/api/admin/*`) MUST require `Authorization: Bearer <firebaseIdToken>`, verify it with `firebase-admin`, load the user's division + role from Firestore, and enforce RBAC before returning any data.

### 3.2 Canonical Dialogika Divisions
Use these canonical divisions across RBAC, Tasks, Team Chat, Finder Tag mapping, and AI Agents:
1. `Branding` (Brand strategy, social content, ads, design)
2. `Closing` (Leads, sales consultation, follow-up, closing)
3. `Happy` (Active members, class operations, mentor scheduling, HR/office)
4. `Rebuy` (Renewals, alumni, community, upsell)
5. `Techno` (Website, backend, frontend, IT/database)
6. `General` (Shared across all internal team members)
7. `Owner` (Founder — Ron — unrestricted access to all modules, files, tags, and settings)

---

## 4. Three Data Sources & Strict Data Contracts

### 4.1 Data Source A — Firebase Firestore (`dialogika-co`)

#### A. Existing Live Collections (NON-DESTRUCTIVE CONTRACT)
These collections are live in production for `pilot.dialogika.co` and `dialogika.github.io`:
1. **`promo_classes`** *(Read & Safe Merge Write — live-synced to `dialogika.github.io/promo-class.html`)*:
   - Fields: `product` (string), `location` (string), `locationName` (string), `mapsLink` (string), `normalPrice` (string), `promoPrice` (string), `promoDuration` (string), `created_at` (Timestamp), `created_at_ms` (number), `created_by` (string), `updated_at` (Timestamp), `updated_at_ms` (number), `updated_by` (string).
2. **`promo_batches`** *(Read & Safe Merge Write)*:
   - Batch groupings controlling `promoDuration` for `promo_classes`.
3. **`products`** *(Read & Safe Merge Write — live-synced to `dialogika.github.io/table-product.html`)*:
   - Document ID = `productId`.
   - Fields: `productId` (string), `name` (string), `description` (string), `type` (string, e.g. `"Online"` / `"Offline"`), `basePrice` (number), `currency` (`"IDR"`), `totalSessions` (number), `badgeText` (string), `badgeColor` (string hex), `thumbnailUrl` (string | null), `features` (array of `{ ... }`), `materials` (array), `specifications` (string[]), `targetOutcomes` (string[]), `status` (`"active"` | `"inactive"`), `updatedAt` (Timestamp).
4. **`mentors`** (with fallback read to `mentor` if `mentors` is empty) *(Read-Only by default, optional safe metadata update)*:
   - Tolerate legacy name keys: `fullName || nama_lengkap || name || displayName || doc.id`, plus WhatsApp/phone (`whatsapp || phone || no_wa || phoneNumber`), email, specialties.
5. **`class_planning`** & **`class_availability`** & **`schedule_logs`** *(Read & Safe Merge Write on `class_planning`)*:
   - `class_planning` fields: `name` (string), `mentor` (string), `duration` (number in **hours**, e.g. `1.5` for 90 min — preserve this unit!), `type` (`"Online"` | `"Offline"`), `room` (string), `note` (string), `date` (string `YYYY-MM-DD` or `""`), `time` (string `HH:mm` or `""`), `createdAt` (Timestamp).
   - Must enforce **room conflict** and **mentor conflict** detection before saving scheduled slots.
6. **`leads`**, **`leads_settings_ads_channels`**, **`leads_settings_interests`**, **`enrollments`**, **`data_member`** *(Read & Safe Partial Update on `leads`)*:
   - `leads` fields: `name` (string), `whatsapp` (string normalized `+62...`), `notes` (string), `address` (string), `ads_channel` (string), `referral` (string), `interest_program` (string), `stage` (string, e.g. `"LEADS"`, `"Follow Up"`, `"Hot Leads"`, `"Nurture"`, `"Invoice"`, `"Closing"`, `"Reject"`), `source` (string), `created_display` (string), `due_date` (string | null), `assigned_ids` (string[]), `created_by` (string | null), `created_at` (Timestamp).
7. **`users`**, **`user_presence`**, **`departments`**, **`positions`**, **`roles`** *(Read-Only for identity, directory, and online presence display — NEVER overwrite `users` documents except safe self-presence heartbeat if needed in `os_presence`)*

**Safety Rules for Legacy Collections:**
- Always read defensively (handle missing/extra fields without crashing).
- Never use destructive `setDoc` without `{ merge: true }`.
- Never delete legacy documents without an explicit typed confirmation modal (and prefer soft-status changes where applicable).
- Every write to a legacy collection MUST automatically record a before/after diff in `os_audit_logs`.

#### B. New Isolated Collections (`os_*` Namespace)
Create clean, well-typed Firestore collections solely owned by `os.dialogika.co`:
- `os_tasks` — Todo/Kanban/Calendar tasks (`title`, `description`, `status`, `priority`, `division`, `assigneeIds`, `dueDate`, `subtasks`, `attachments`, `sourceMessageRef`, `order`, `createdBy`, `createdAt`, `updatedAt`)
- `os_channels` — Team Chat channels (`slug`, `name`, `type: 'division' | 'dm' | 'project'`, `allowedDivisions`, `memberIds`, `lastMessageAt`, `lastMessagePreview`)
- `os_messages` (or subcollection `os_channels/{channelId}/messages`) — Realtime messages (`senderId`, `senderName`, `senderType: 'user' | 'ai'`, `agentId`, `content`, `attachments`, `parentMessageId` for threads, `reactions`, `linkedTaskId`, `createdAt`)
- `os_ai_threads` & `os_ai_threads/{threadId}/messages` — Persistent AI Hub conversations (`userId`, `agentId`, `provider`, `model`, `title`, `attachedContextRefs`, `createdAt`, `updatedAt`)
- `os_notifications` — In-app notification center (`recipientUid`, `type`, `title`, `body`, `link`, `read`, `createdAt`)
- `os_mentor_notifications` — Delivery log for mentor schedule alerts (`classPlanId`, `mentorName`, `mentorWhatsapp`, `channel: 'in_app' | 'wa_manual' | 'wa_webhook'`, `triggerType: 'manual' | 'h_minus_1d' | 'h_minus_2h'`, `status`, `messagePreview`, `sentBy`, `sentAt`)
- `os_audit_logs` — Immutable change history (`actorUid`, `actorEmail`, `collection`, `docId`, `action`, `before`, `after`, `createdAt`)
- `os_settings` — System config docs (Owner-only write: `drive_folders`, `finder_tag_map`, `ai_defaults`, `wa_webhook_config`)

Also output an **additive** `firestore.os.rules` file containing ONLY the new `match /os_...` rules ready to append to Dialogika's existing `firestore.rules`.

---

### 4.2 Data Source B — Google Drive (`admin@dialogika.co`) via Service Account (Free, Zero User Login)
- Implement server-side Google Drive API v3 client (`lib/integrations/google-drive.ts`) using `googleapis` + Service Account JSON (`GOOGLE_SERVICE_ACCOUNT_JSON` or `GOOGLE_CLIENT_EMAIL` + `GOOGLE_PRIVATE_KEY` env vars).
- **Zero user OAuth popup:** Team members log in ONCE to `os.dialogika.co` (Firebase Auth); the Next.js server fetches Drive files using the Service Account and filters strictly by the user's division/role.
- **Folder Access Policy (Aligned with Dialogika Drive Governance):**
  - Open to all internal divisions (read): `MAPPING/`, `SYSTEM/SOP FINAL/`, `SYSTEM/TEMPLATES/`, `SYSTEM/KEY PERFORMANCE INDICATOR/`, `RESOURCES/`, `RESULT/`.
  - Division-scoped (read + upload/create):
    - `Branding` → `ACTIVE/BRANDING & CONTENT/`, `ACTIVE/ADS & MARKETING/`, `ASSIGNS/BRANDING/`, `REPORT/BRANDING/`
    - `Closing` → `ACTIVE/SALES & CLOSING/`, `ASSIGNS/CLOSING/`, `REPORT/CLOSING/`
    - `Happy` → `ACTIVE/CLIENT MANAGER/`, `ACTIVE/CLASS/`, `ACTIVE/MATERI KELAS/`, `ACTIVE/RENCANA JADWAL KELAS/`, `ASSIGNS/HAPPY/`, `REPORT/HAPPY/`
    - `Rebuy` → `ASSIGNS/REBUY/`, `REPORT/REBUY/`
    - `Techno` → `SYSTEM/TECH/`
  - **Strictly Owner-Only (NEVER returned to non-Owners):** `AGENTS/`, `ACTIVE/FINANCE/`, `ACTIVE/TEAM & HR/`, `SYSTEM/LEGAL_AGREEMENTS/`, `BACKUP/`, `CLAUDE/`, `ChatGPT/`, `PLUGINS/`.
- **Capabilities:** Browse folder tree, full-text/name search, inline preview (export Google Docs as Markdown/HTML, Google Sheets as CSV/table, render PDF/images), upload new files to permitted folders, and extract plain text for AI Chat context injection.
- Store configurable root folder IDs in `os_settings/drive_folders` (editable by Owner in `/settings`) with env fallbacks.

---

### 4.3 Data Source C — Mac Mini Local Folders with macOS Finder Tag RBAC (`/bridge`)
Build `/bridge` as a clean, runnable TypeScript service for macOS (Mac Mini) + setup README for **Cloudflare Tunnel (`cloudflared`)**.

#### Exact macOS Finder Tag Access Control Specification (CRITICAL)
On the founder's Mac Mini, folders inside `Workspace` (Obsidian vault) and synced Drive folders are tagged using **macOS Finder Tags** (`com.apple.metadata:_kMDItemUserTags`):
- **How to read tags on macOS in `/bridge`:**
  - Read extended attribute `com.apple.metadata:_kMDItemUserTags` via `xattr -px` (or native binding) and parse the binary plist using `bplist-parser` (Node.js).
  - Normalize each tag string by splitting on `\n` and taking index `[0]` (macOS appends `\n<colorCode>`, e.g., `"Branding\n1"` → `"Branding"`).
  - Cache tag lookups briefly (e.g., 30s TTL LRU cache with manual invalidation endpoint) for fast browsing.
- **Exact Tag-to-Access Rules:**
  1. **Division Access Tags:** `Branding`, `Closing`, `Happy`, `Rebuy`, `Techno` → Grants access to users whose division matches that tag (case-insensitive). A folder can have multiple division tags (e.g., `["Closing", "Branding"]` grants access to both Closing and Branding).
  2. **Shared Internal Tag:** `General` → Grants read access to ALL authenticated internal team divisions.
  3. **Restricted Owner-Only Tag:** `Prime` → **STRICTLY OWNER ONLY** (overrides any parent folder tags; e.g., finance spreadsheets & master pricing).
  4. **Metadata-Only Tags (Non-Granting):** `Legacy`, `Keep` → Informational badges ONLY. They do NOT grant access on their own. If a folder only has `["Legacy", "Keep"]` and no division/General tag, it is **Owner-Only**.
  5. **DEFAULT-DENY FOR UNTAGGED FOLDERS (NON-NEGOTIABLE):** Any folder or file that has **NO granting Finder Tag** (and no granting ancestor tag) is strictly **Owner (Ron) ONLY**. For non-Owner users, untagged folders MUST be completely omitted from directory listings AND return HTTP `403 Forbidden` if requested directly by path.
  6. **Inheritance & Override:** A child file/folder inherits the nearest tagged ancestor's granting tags, UNLESS the child itself has `Prime` (blocks non-Owner) or its own explicit division tag(s).
  7. **Fallback Override File:** Also support an optional `bridge/tag-overrides.json` (for mounted filesystems like CloudMounter where macOS xattr may not be exposed), configurable from `/settings`.
- **Bridge Endpoints (`/bridge`):**
  - `GET /health` — Online status, uptime, configured roots, tag cache stats
  - `GET /tree?root=workspace&path=...` — Returns filtered directory listing with normalized Finder tags, file sizes, modified dates
  - `GET /file?root=workspace&path=...` — Returns file content (UTF-8 text/Markdown preview or binary stream for images/PDF)
  - `GET /search?root=workspace&q=...` — Searches accessible files by filename and Markdown content (filtered by caller's role/division BEFORE returning results!)
  - `POST /file` — Owner-only optional create/edit Markdown file (disabled for non-Owners)
- **Next.js Proxy Layer (`/api/mac/*`):** Browser NEVER calls the Mac Mini bridge directly. Next.js verifies the Firebase ID token, attaches the verified `X-User-Role` and `X-User-Division` headers + `Authorization: Bearer <BRIDGE_API_SECRET>`, and proxies to `MAC_MINI_BRIDGE_URL` with a tight 5-second timeout and graceful offline JSON fallback.

---

## 5. Complete Feature Modules (8 Core Modules + Settings)

### Module 1: Dashboard (`/`)
- Role-aware personalized header ("Halo, [Nama]" + Division badge + Date in WIB).
- **KPI Summary Row:** Active My Tasks / Overdue Tasks, Leads in Pipeline (Hot Leads & Closing count), Upcoming Mentor Classes (next 7 days), Active Promos count.
- **Widgets Grid:**
  - *Tugas Prioritas Hari Ini* (quick-toggle checkboxes synced to `os_tasks`)
  - *Jadwal Kelas & Mentor Terdekat* (with 1-click "Ingatkan Mentor via WA" button)
  - *Tim Sedang Online* (read from `user_presence` + `users`)
  - *Aktivitas Terbaru & Audit Log* (`os_audit_logs` + recent `os_messages` mentions)
  - *Leads Snapshot Chart* (`recharts` funnel/bar chart by stage)
  - *Quick Launch AI Agent* card (jump straight into Naiva/Rina/Edo/Filo/Eve/Tifa)

### Module 2: Todo List & Task Board (`/tasks`)
- Views switcher: **Kanban Board** (`@dnd-kit` drag-and-drop across `Backlog`, `To Do`, `In Progress`, `Review`, `Done`), **List View** (`@tanstack/react-table` with sort/filter), and **Calendar View** (by due date).
- Filters: My Tasks, Division (`Branding`, `Closing`, `Happy`, `Rebuy`, `Techno`, `General`), Priority (`Urgent`, `High`, `Medium`, `Low`), Assignee.
- Task Detail Drawer: Markdown description, interactive subtask checklist, assignee multi-select from `users`, due date picker, linked files from **Google Drive** or **Mac Mini**, comments, and backlink badge if converted from a Team Chat message.

### Module 3: Team Chat (`/chat`)
- Slack/Discord-style 3-pane layout: Channel/DM Sidebar | Live Message Feed (`onSnapshot` Firestore) | Thread / Channel Info / Context Drawer.
- Pre-seeded division channels (`#general`, `#branding`, `#closing`, `#happy`, `#rebuy`, `#techno`) + 1:1 Direct Messages with any teammate in `users`.
- Rich capabilities:
  - Threaded replies, emoji reactions, file/image attachments (link Drive/Mac Mini file cards or upload).
  - **1-Click "Jadikan Task":** Hover action on any message opens pre-filled Create Task modal (`os_tasks`) and badges the message with the linked task status!
  - **Inline `@agent` Mention in Chat:** Typing `@naiva`, `@rina`, `@edo`, `@filo`, `@eve`, or `@tifa` in a channel calls `/api/ai/chat-mention` with recent channel context and posts the AI agent's response directly into the thread/channel as a styled AI message bubble.

### Module 4: Multi-Agent AI Chat Hub (`/ai`)
- Powered by **Vercel AI SDK** (`useChat` + streaming Route Handler `/api/ai/chat`).
- **BYOK Multi-Provider Switcher:** OpenAI (`gpt-4o` / `gpt-4.1`), Google Gemini (`gemini-2.5-pro` / `gemini-2.5-flash`), Anthropic (`claude-sonnet-4`). Provider keys read from server env vars (plus Owner-configurable defaults in `os_settings`).
- **Dialogika Multi-Agent Roster** (selectable in left rail or agent switcher, each with tailored Indonesian-first system prompt & role-appropriate guardrails):
  - **Assistant Umum** (General productivity & writing)
  - **Naiva** — *Branding & Content Manager* (campaign briefs, hooks, copywriting, content calendars)
  - **Rina** — *Closing & Sales Manager* (sales scripts, objection handling, lead follow-up strategy — strictly grounded in live `products`/`promo_classes` prices, NEVER hallucinate prices!)
  - **Edo** — *Happy & Class Ops Manager* (mentor scheduling, class experience, SOPs, HR ops)
  - **Filo** — *Rebuy & Community Manager* (alumni engagement, renewals, upsell flows)
  - **Eve** — *Techno / IT Manager* (technical specs, website & database architecture)
  - **Tifa** — *Executive Assistant* (**Owner-only**, strategic synthesis across all divisions & Mac Mini Workspace)
- **Live Tri-Source Context Picker ("Lampirkan Konteks"):**
  - Before or during a chat, users can attach:
    1. Live Firestore snapshots (e.g., *Daftar Produk & Harga Live*, *Promo Aktif*, *Jadwal Mentor Minggu Ini*, *Ringkasan Leads*)
    2. Accessible Google Drive files (text extracted server-side)
    3. Accessible Mac Mini Markdown/text files (Finder-tag verified server-side!)
  - Enforce server-side RBAC on every attached context item so users cannot exfiltrate unauthorized files via prompt injection.
- Persistent thread history (`os_ai_threads`) with search, rename, delete, and copy-markdown button.

### Module 5: Promo & Product Manager (`/products-promos`)
- Two clean tabs: **Promo Kelas (`promo_classes` & `promo_batches`)** and **Katalog Produk (`products`)**.
- Displays a clear banner: *"Perubahan di sini otomatis tampil live di website utama dialogika.github.io (promo-class.html & table-product.html)."*
- **Promo Kelas Tab:**
  - Batch selector/creator (`promo_batches`) + filterable table of `promo_classes` with calculated discount % badge (`normalPrice` vs `promoPrice`), location + Google Maps link preview, and quick edit modal.
  - Strictly preserves exact Firestore schema (`product`, `location`, `locationName`, `mapsLink`, `normalPrice`, `promoPrice`, `promoDuration`, `updated_at`, `updated_at_ms`, `updated_by`).
- **Katalog Produk Tab:**
  - Card/Table toggle view of `products` with status filter (`active`/`inactive`), class type (`Online`/`Offline`), base price formatted in IDR, sessions count, custom badge preview (`badgeText` + `badgeColor`), and structured editor for `specifications`, `targetOutcomes`, `features`, and `materials`.
- **Safe Save Flow:** Show a concise before/after diff preview before committing; save with `{ merge: true }` / `updateDoc`; write an automatic entry to `os_audit_logs`.

### Module 6: Mentor & Class Schedule + Notification Center (`/mentors`)
- **Schedule Views:** Interactive Weekly/Monthly Calendar + Unscheduled Planning Queue (`class_planning` where `date === ""`) + Mentor Directory (`mentors` / fallback `mentor`).
- **Smart Scheduling:** Create/edit `class_planning` items with automatic **Mentor Conflict Detection** and **Room Conflict Detection** (checking date, start time, and `duration` in hours).
- **Mentor Notification Engine (3 Channels):**
  1. **In-App Notification:** Writes to `os_notifications` for the mentor's user account.
  2. **1-Click WhatsApp (`wa.me` + Copy):** Generates a clean, ready-to-send Indonesian WhatsApp message with class name, date, time (WIB), duration, Online/Offline + room/link, and notes. Includes both *"Buka WhatsApp"* (`https://wa.me/...`) and *"Salin Pesan"* buttons, and logs dispatch to `os_mentor_notifications`.
  3. **Automated WhatsApp Webhook (Optional Mac Mini / Hermes Integration):**
     - Server endpoint `POST /api/notifications/mentor-wa` forwards payload `{ mentorName, phone, message, classPlanId, triggerType }` to `MAC_MINI_WA_WEBHOOK_URL` (with `BRIDGE_API_SECRET`) if configured.
     - Include a cron-ready endpoint `POST /api/cron/mentor-reminders` (protected by `CRON_SECRET`) that scans upcoming `class_planning` slots for **H-1 day** and **H-2 hours** reminders, deduplicates against `os_mentor_notifications`, and dispatches webhook + in-app alerts automatically.

### Module 7: Leads & Closing Pipeline (`/leads`)
- Connected directly to live `leads`, `leads_settings_ads_channels`, `leads_settings_interests`, `enrollments`, and `data_member`.
- **Views:** Pipeline Kanban (grouped by `stage`: `LEADS`, `Follow Up`, `Hot Leads`, `Nurture`, `Invoice`, `Closing`, `Reject`) + Filterable DataTable (`@tanstack/react-table`).
- **Features:** Search by name/WhatsApp/program, filter by Ads Channel, Interest Program, Assignee, and Due Date; quick-add Lead modal (auto-normalizing `08...` → `+628...`); 1-click WhatsApp chat button; slide-over Lead Detail Drawer for updating stage, notes, and follow-up due date (safe `updateDoc` + audit log).

### Module 8: Unified File Explorer (`/files`)
- Dual-source explorer with clean tabs: **Google Drive Tim** and **Mac Mini Workspace**.
- Features: Folder tree + grid/list toggle, breadcrumb bar, real-time search, **Finder Tag access pills** (color-coded for `Branding`, `Closing`, `Happy`, `Rebuy`, `General`, `Prime [Owner Only]`), inline preview drawer (Markdown rendered nicely with GFM, PDF viewer, Image preview, Google Doc text preview), Upload button (Drive permitted folders), **"Tanya AI tentang file ini"** (opens `/ai` with file pre-attached), and **"Lampirkan ke Task/Chat"**.

### Module 9: Settings & Admin Control (`/settings`)
- **General Tab (All Users):** Profile display, Light/Dark theme, notification preferences.
- **Owner-Only Admin Tabs:**
  - *Mac Mini Bridge:* Live health check, latency, active roots, custom Finder Tag ↔ Division mapping editor, manual cache refresh.
  - *Google Drive Mapping:* Configure folder IDs per zone/division + test Service Account connection.
  - *AI & Webhook Config:* Default LLM provider/model per agent, test Mac Mini WhatsApp webhook button.
  - *Audit Log Viewer:* Filterable table of `os_audit_logs` showing every change to promos, products, schedules, and leads.

---

## 6. Repository Folder Structure

Organize `dialogika/os` cleanly as follows:

```text
os/
├── apphosting.yaml                 # Firebase App Hosting config & secret bindings
├── firestore.os.rules              # Additive Firestore Security Rules for os_* collections
├── .env.example                    # Complete documented environment template
├── README.md                       # Setup, Firebase App Hosting deploy, Drive SA & Mac Mini Bridge guide
├── package.json
├── next.config.ts
├── src/
│   ├── app/
│   │   ├── layout.tsx              # Poppins font, ThemeProvider, AuthProvider, Toaster
│   │   ├── (auth)/login/page.tsx   # Branded Dialogika OS login page
│   │   ├── (os)/
│   │   │   ├── layout.tsx          # App Shell (Collapsible Sidebar, Topbar, Cmd+K, AI Drawer)
│   │   │   ├── page.tsx            # Module 1: Dashboard
│   │   │   ├── tasks/page.tsx      # Module 2: Todo / Kanban / Calendar
│   │   │   ├── chat/page.tsx       # Module 3: Team Chat + @agent + 1-click Task
│   │   │   ├── ai/page.tsx         # Module 4: Multi-Agent AI Hub
│   │   │   ├── products-promos/page.tsx # Module 5: Promo & Product Manager
│   │   │   ├── mentors/page.tsx    # Module 6: Mentor Schedule & Notifications
│   │   │   ├── leads/page.tsx      # Module 7: Leads & Closing Pipeline
│   │   │   ├── files/page.tsx      # Module 8: Unified Drive + Mac Mini Explorer
│   │   │   └── settings/page.tsx   # Module 9: Settings & Owner Admin Panel
│   │   └── api/
│   │       ├── drive/              # list, preview, search, upload (Service Account + RBAC)
│   │       ├── mac/                # health, tree, file, search (Bridge Proxy + Finder Tag RBAC)
│   │       ├── ai/                 # chat (streaming), chat-mention (Team Chat @agent)
│   │       ├── notifications/      # mentor-wa webhook dispatcher
│   │       └── cron/               # mentor-reminders (H-1d & H-2h)
│   ├── components/
│   │   ├── ui/                     # shadcn/ui primitives
│   │   ├── layout/                 # Sidebar, Topbar, CommandPalette, AiQuickDrawer
│   │   ├── dashboard/
│   │   ├── tasks/
│   │   ├── chat/
│   │   ├── ai/
│   │   ├── promos/
│   │   ├── mentors/
│   │   ├── leads/
│   │   └── files/
│   ├── lib/
│   │   ├── firebase/               # client.ts, admin.ts, audit.ts, safe-write.ts
│   │   ├── auth/                   # rbac.ts, verify-session.ts, divisions.ts
│   │   ├── integrations/           # google-drive.ts, mac-bridge.ts, wa-template.ts
│   │   ├── ai/                     # agents.ts (Naiva/Rina/Edo/Filo/Eve/Tifa), providers.ts, context-loader.ts
│   │   └── schemas/                # zod schemas for legacy & os_* collections
│   └── types/                      # Shared TypeScript interfaces
└── bridge/                         # Companion Mac Mini Local File Bridge (Node + TypeScript + Hono)
    ├── package.json
    ├── tsconfig.json
    ├── .env.example
    ├── tag-overrides.example.json
    ├── README-MAC-MINI.md          # Step-by-step launchd + Cloudflare Tunnel (cloudflared) setup
    └── src/
        ├── index.ts                # Hono server, Bearer auth, routes
        ├── finder-tags.ts          # macOS xattr + bplist-parser Finder Tag reader & RBAC evaluator
        └── fs-safe.ts              # Path traversal guard, tree walker, markdown search
```

---

## 7. Phased Execution Plan (Follow Strictly in Order)

Execute the build in **5 structured phases**. At the end of each phase, verify TypeScript compilation (`npm run typecheck` / `npx tsc --noEmit`) and summarize what was completed before moving to the next phase:

- **Phase 1 — Foundation, Brand Shell & Auth:**
  - Initialize Next.js + TypeScript + Tailwind + `shadcn/ui` + Dialogika brand theme (Navy `#14336E`, Blue `#1958A5`, Yellow `#F8D91D`, Poppins, Light/Dark mode).
  - Build Firebase Client & Admin SDK setup, Login page, Auth/RBAC context (`users` + division + custom claims + Owner detection), App Shell (collapsible sidebar, topbar, `Cmd+K` command palette), safe Firestore write + audit log utilities, `apphosting.yaml`, `.env.example`, and `firestore.os.rules`.
- **Phase 2 — Core Business Operations (Dashboard, Promos & Products, Mentor Schedule, Leads):**
  - Build Module 1 (Dashboard with live widgets & Recharts), Module 5 (Promo & Product Manager with safe merge, diff modal, and live `dialogika.github.io` compatibility), Module 6 (Mentor Schedule Calendar + conflict detection + In-App / 1-Click WA / Automated WA Webhook + H-1d/H-2h cron route), and Module 7 (Leads Kanban + DataTable + WA follow-up).
- **Phase 3 — Collaboration Engine (Todo/Kanban & Team Chat):**
  - Build Module 2 (`@dnd-kit` Kanban + TanStack Table List + Calendar + Task Drawer) and Module 3 (Firestore Realtime Team Chat with division channels, DMs, threads, attachments, 1-click "Jadikan Task", and `@agent` inline mention hook).
- **Phase 4 — Tri-Source File Connectors (Google Drive Service Account + Mac Mini Finder-Tag Bridge + Unified Explorer):**
  - Build Google Drive Service Account API routes (`/api/drive/*`) with division RBAC.
  - Build the complete `/bridge` Mac Mini service with macOS `xattr` + `bplist-parser` Finder Tag reader implementing the exact default-deny & `Prime`/`General`/`Legacy`/`Keep` rules, plus `README-MAC-MINI.md` for `cloudflared` + `launchd` auto-start.
  - Build `/api/mac/*` proxy routes with graceful offline handling and Module 8 (Unified File Explorer with Markdown/PDF/Image preview).
- **Phase 5 — Multi-Agent AI Hub, Settings & Final Hardening:**
  - Build Module 4 (Vercel AI SDK Multi-Agent Hub with Naiva, Rina, Edo, Filo, Eve, Tifa, BYOK provider switcher, and Tri-Source Context Picker respecting RBAC) + wire `@agent` mentions in Team Chat + global AI Quick Drawer.
  - Build Module 9 (Settings & Owner Admin Panel with Bridge health check, Drive mapping, Tag mapping, WA webhook tester, and Audit Log viewer).
  - Run full `tsc --noEmit` and `npm run build` verification across both root app and `/bridge`, and write a clear, actionable `README.md`.

---

## 8. Environment Variables Template (`.env.example`)

Ensure `.env.example` documents every required variable clearly:
- **Client (Public — `dialogika-co`):** `NEXT_PUBLIC_FIREBASE_API_KEY`, `NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN`, `NEXT_PUBLIC_FIREBASE_PROJECT_ID=dialogika-co`, `NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET`, `NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID`, `NEXT_PUBLIC_FIREBASE_APP_ID`
- **Server (Secrets):** `FIREBASE_ADMIN_PROJECT_ID`, `FIREBASE_ADMIN_CLIENT_EMAIL`, `FIREBASE_ADMIN_PRIVATE_KEY`, `OWNER_EMAILS`
- **Google Drive Service Account (Free):** `GOOGLE_DRIVE_CLIENT_EMAIL`, `GOOGLE_DRIVE_PRIVATE_KEY`, `GOOGLE_DRIVE_ROOT_FOLDER_ID`
- **Mac Mini Bridge (Cloudflare Tunnel — Free):** `MAC_MINI_BRIDGE_URL`, `BRIDGE_API_SECRET`
- **AI Providers (BYOK — configure any/all):** `OPENAI_API_KEY`, `GOOGLE_GENERATIVE_AI_API_KEY`, `ANTHROPIC_API_KEY`
- **Mentor WhatsApp Automation (Optional):** `MAC_MINI_WA_WEBHOOK_URL`, `CRON_SECRET`

Begin now with **Phase 1**. Produce clean, modular, strictly typed production code with zero TODO placeholders.
