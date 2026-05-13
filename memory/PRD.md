# PRD — Eco Pest Solutions Billing Software

## Original Problem Statement
Clone billing software from `https://github.com/bhatsuraj/Billsoftware.git` (branch `update3`), preview, and continue development. Persist all data to MongoDB instead of localStorage.

## App Type
Internal full-stack billing/invoicing tool for a pest-control business (Eco Pest Solutions). React frontend + FastAPI backend + MongoDB.

## Core User Personas
- **Superior Admin** — creates bills, manages customers, company profile, services; can also approve.
- **Assistant Admin** — receives verification requests, approves/rejects bills.

## Core Requirements (built so far)
1. A4-sized invoice preview that prints/exports to a single A4 PDF (Cash Bill + Tax Invoice variants).
2. Center-aligned invoice with merged Description column + "Enclosed Service Vouchers" footer.
3. Optional Remarks field, Cash vs Tax bill type toggle (CGST/SGST auto-calc on Tax bills).
4. Multi-language (en / hi / kn) and dark-mode support.
5. OTP-based demo login (OTP visible on screen).
6. Verification request flow: superior asks selected assistants to verify; in-app + browser notifications.
7. **MongoDB-backed persistence** for users, customers, bills, services, company profile, notifications.

## Implementation Status
- ✅ Frontend → MongoDB integration complete via FastAPI REST endpoints.
- ✅ AppContext loads all data from `/api/*` on mount, mirrors into React state, syncs back via diff-based POST/PUT/DELETE.
- ✅ Superior admin auto-seeded on backend startup (`test@ecopest.com`).
- ✅ All `id` fields coerced to strings on both client + server (defense-in-depth against `Date.now()` numeric ids).
- ✅ Pydantic models use `extra="allow"` so dynamic frontend fields (verification metadata, approval audit, etc.) round-trip cleanly.
- ✅ A4 invoice layout / PDF export untouched and still renders correctly.

## Architecture
```
/app/
├── backend/
│   ├── server.py        # FastAPI app, all /api/* routes, startup auto-seed
│   ├── models.py        # Pydantic models (extra="allow")
│   ├── tests/           # pytest regression suite (10/10 pass)
│   └── .env             # MONGO_URL, DB_NAME
└── frontend/
    └── src/
        ├── context/AppContext.js    # API client + diff-sync + cached state
        ├── App.js                   # Loaded gate + router
        ├── pages/                   # LoginPage, RegisterPage, DashboardPage
        └── components/modules/      # BillGenerate, BillSummary, InvoicePreview, …
```

## Key API Endpoints
- `GET/POST/PUT/DELETE /api/users`
- `GET/POST/PUT/DELETE /api/customers`
- `GET/POST/PUT/DELETE /api/bills` + `/api/bills/number/{billNumber}` (upsert/delete by user-facing key)
- `GET/PUT /api/company`
- `GET/PUT /api/services` (bulk replace)
- `GET/POST /api/notifications`, `PUT /api/notifications/{id}/read`, `PUT /api/notifications/user/{uid}/read-all`, `DELETE /api/notifications/{uid}`
- `POST /api/seed` (idempotent superior seed)

## Data Models (key fields)
- **User**: id, name, email, phone, password, role (`superior`|`assistant`), employeeId, createdAt
- **Customer**: id, name, phone, email, address, gstNumber, createdAt, createdBy
- **Bill**: id, billNumber (EPSxxxxxx), type (`cashless`|`tax`), date, customerName, rows[], subtotal, cgst, sgst, grandTotal, status, createdBy, plus dynamic verification/approval fields
- **CompanyProfile**: name, gstNumber, sacCode, phone, email, website, address, bank details, cgst/sgst rates, logo
- **Notification**: id, userId, type, title, message, billNumber, link, read, createdAt

## Roadmap (Backlog)
- **P1**: Server-side atomic bill numbering (avoid duplicate billNumbers under concurrency).
- **P1**: Real auth (JWT + bcrypt) — currently OTP demo + role-only client check.
- **P2**: Refactor `server.py` into `/app/backend/routes/` modules.
- **P2**: Pagination + indexes on bills (date, billNumber, customerId).
- **P2**: Audit log collection for create/update/delete events.
- **P3**: PDF batch export (multiple bills → single PDF).
- **P3**: Optional offline cache + background sync.

## Testing
- `pytest /app/backend/tests/backend_test.py` — 10/10 pass (covers CRUD + int-id coercion + partial-PUT regressions).
- E2E (login → add customer → save bill → reload) verified by testing agent (iteration 6).

## Recent Changelog
- **2026-05-13 (3)** — Added password change in *My Account* (UI + `PUT /api/users/{id}/password` which verifies current password). Added role change in *Admin Management* (UI confirm + `PATCH /api/users/{id}/role`). Fixed approve/reject notifications to the bill sender: `BillGenerate` now stamps `createdById` on new bills, and `approveBill`/`rejectBill` fall back to `verificationRequestedById`/lookup-by-name for legacy bills. Fixed share-button popup blocking: WhatsApp share now opens a tab synchronously on click then redirects after the PDF upload completes; email share uses a synthetic `<a target="_blank">` instead of `window.location.href` so the invoice preview stays open.
- **2026-05-13 (2)** — Register page closes once a Superior Admin exists. Added `GET /api/auth/superior-exists`. `POST /api/auth/simple-register` returns 403 if a superior already exists; assistants are now created via `POST /api/auth/create-assistant`. `SimpleLoginPage` hides Register link when superior exists. PDF share flow uploads the bill PDF to `POST /api/share/upload-pdf` and shares the resulting public link via WhatsApp/Email.
- **2026-05-13** — Fixed `busy is not defined` runtime error on RegisterPage.
- **2026-02-15** — Frontend wired to MongoDB via /api/*.
- **2026-02-15** — Bug fix: int-typed ids from `Date.now()` now coerced to strings server- and client-side; partial PUT on /api/company hardened (name optional with default).
- **Earlier session** — A4 invoice layout, Cash/Tax toggle, Remarks field, "Enclosed Service Vouchers" footer, MICR fix, html2pdf page-flow fix.

## Known Limitations / Tech Debt
- OTP login is demo-only (not real OTP delivery).
- No server-side authentication on /api/* — anyone with the URL can read/write. Add JWT before exposing publicly.
- Bill numbering is computed client-side (max+1) — race-prone under multi-user load.

## Environment
- Frontend → `process.env.REACT_APP_BACKEND_URL` (preview URL)
- Backend → `os.environ['MONGO_URL']`, `os.environ.get('DB_NAME', 'billing_db')`
