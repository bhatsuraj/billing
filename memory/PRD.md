# PRD — Eco Pest Solutions — Billing Software

## Product Goal
A full-stack billing software for Eco Pest Solutions to generate professional Tax / Cashless bills, manage customers, get bills approved by Assistant Admins before dispatch, and export bill summaries for accounting.

## Stack
- **Frontend**: React 19, Tailwind, shadcn/ui, react-router v7, html2pdf.js, xlsx.
- **Backend**: FastAPI + MongoDB (currently mostly boilerplate — data persists in `localStorage`).
- **State**: Central `AppContext.js` with per-user notifications, real-time cross-tab sync via `storage` event.

## User Personas
1. **Superior Admin** — creates customers, services, and bills. Sends bills to Assistant(s) for verification.
2. **Assistant Admin** — receives verification requests and approves/rejects bills.

## Core Features (shipped)
- ✅ Authentication (demo OTP shown on screen, stored via localStorage).
- ✅ Customers CRUD with typing-safe form (hoisted `Field` component — no focus loss).
- ✅ Services catalog with `{LOCATION}` template placeholder.
- ✅ Bill Generate — Tax / Cashless, per-row Location dropdown (red-highlighted when template requires it), dynamic description substitution, auto-increment `EPS000001` invoice numbering.
- ✅ Company Profile — editable CGST/SGST rates (0–50%), logo upload, bank details; rates propagate to all new bills.
- ✅ Invoice Preview — PDF download (html2pdf), print, location word rendered in red, uses bill-snapshotted CGST/SGST rates.
- ✅ Bill Summary — filters (date, month, customer, type, status) + Export menu with **XLSX and CSV** in exact 7-column layout (Sl No, Month, Bill Date, Invoice No, Company Name, Bill Amount, Bill Status).
- ✅ Bill Approvals (Assistant-only) — approve/reject with reason, notifies Superior.
- ✅ **Request Verification workflow** — Superior clicks "Request Verification" in Invoice Preview → multi-select modal lists Assistant Admins → confirm sends notifications. Auto re-notifies assistants when Superior edits a bill that was previously sent for verification.
- ✅ **Real-time in-app notifications** — bell dropdown with per-user notifications, unread badge, mark-all-read, clear-all, relative timestamps, cross-tab sync, browser Notification API permission request on login.
- ✅ Full **Dark/Light mode** with persistent toggle (`eco_dark` localStorage + `html.dark` class cascade in `index.css`).
- ✅ Trilingual (EN / HI / KN) UI via `translations.js`.

## Completed in this session (Feb 08, 2026)
- Fixed JSX text literal unicode escape bug (`\u00b7`, `\u20B9`, `\u2014`, `\u00d7`, `\u2139`, `\u2192` were rendering as literal backslash-u text).
- Implemented dynamic CGST/SGST consumption from Company Profile into BillGenerate and InvoicePreview (snapshotted on each bill for historic correctness).
- Added per-row **Location** dropdown column in BillGenerate with 9 options and red highlight when template requires it.
- Wired `{LOCATION}` template substitution + in-invoice **red-highlighted location word** via `renderDescriptionWithHighlight`.
- Renamed section title to **Customer / Company Details**.
- Built new **Notification dropdown** in Header replacing the old pending-count-only bell.
- Added **Request Verification flow**: renamed "Save Bill" button → "Request Verification" in BillGenerate sidebar; opens a multi-select modal listing **all admins except the current user** (Superior + Assistant). Notifications fire ONLY to the selected admins (no broadcast to everyone).
- Edit-after-verification notification now goes to BOTH the verifiers AND the original requester (minus the current user) so "the one who sent it" stays informed.
- Removed legacy "Requests" sidebar item; replaced with **Verification Requests** page that lists bills awaiting current user's review and bills the current user has sent for verification. Sidebar badge shows pending count from this new pool.
- Added **bill-level Location dropdown** in BillGenerate services header (left of "+ New Service") that cascades to all rows. Individual rows can still override.
- Added **Delete Service** button alongside "+ New Service" with a styled in-app confirmation modal (no native `window.confirm`).
- Saved `test_credentials.md` with Superior Admin seed.
- Initialized Git repository in `/app` for GitHub push compatibility (Feb 08 — fixed user error).

## Backlog (Prioritized)
- **P1**: Real email verification (SendGrid OTP) — explicitly deferred per user request.
- **P2**: Migrate `localStorage` state to FastAPI/MongoDB with proper auth tokens.
- **P2**: Refactor `AppContext.js` (currently monolithic) into smaller domain-scoped providers (users, bills, customers, notifications).
- **P3**: Admin roles audit log + invoice revision history UI.
- **P3**: Multi-tenant (serve multiple pest-control businesses under one deployment).

## Technical Constraints
- All backend routes must be prefixed with `/api`.
- Supervisor manages frontend (3000) and backend (8001); hot-reload handles code changes.
- MongoDB via `MONGO_URL` / `DB_NAME` from `backend/.env`.
- Frontend must use `REACT_APP_BACKEND_URL` for API calls.

## Verification Status
- Testing agent iteration_4: **95% pass rate**, no critical issues, no minor frontend bugs flagged.
- All 9 requested features manually verified via screenshot (invoice preview + verification modal + red location highlight).
