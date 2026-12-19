# Architecture Decision: Web Basic Shop Persistence (HKA-15)

**Status:** Decided & Enforced  
**Date:** 2026-12-15  
**Scope:** `HelloKhata/Hellokhata-FE` (`src/components/sme/sqlite.ts`, `src/components/sme/store.tsx`, `src/app/(sme-store)/store/ai/page.tsx`)

## Context
Previously, the Web Basic Shop (`/store/*`) stored business data in a browser-local `sql.js` / IndexedDB database (`src/components/sme/sqlite.ts`) while the rest of the ERP and Mobile (`HelloKhata-Apps`) used ERP-authoritative PostgreSQL + PowerSync. Additionally, `src/app/(sme-store)/store/ai/page.tsx` used a local regex parser (`parseAiCommand()`) and `aiConfirm()` to mutate local SQL.js directly, creating a split-brain where two independent sources of truth existed for the same business data.

## Decision
1. **ERP is the single source of truth** for all Web Basic Shop AI queries, proposals, confirmations, financial calculations, and execution receipts.
2. **Legacy `parseAiCommand()` & local SQL.js AI mutations are retired:**
   - `src/app/(sme-store)/store/ai/page.tsx` now renders `<V2InvoiceChat appMode="BASIC_SHOP" />`, which routes all requests through `POST /api/ai/v2/requests`, `POST /api/ai/v2/actions/:actionId/commands`, and `GET /api/ai/v2/operations/by-key/:sourceOperationKey` / `GET /api/ai/v2/receipts/:receiptId` with `x-app-mode: BASIC_SHOP` and `x-source-operation-key`.
   - `aiAsk()` and `aiConfirm()` in `src/components/sme/store.tsx` no longer invoke `parseAiCommand()` or `sqliteInsertTxn()`.
3. **Web `sql.js` / IndexedDB (`src/components/sme/sqlite.ts`) is formally sunsetted as an authoritative store:**
   - `sql.js` is not installed in `Hellokhata-FE/package.json` and is not synced via PowerSync.
   - Offline-first Basic Shop bookkeeping is supported on Android Mobile via PowerSync (`HelloKhata-Apps`); Web Basic Shop operates **online-first against ERP** until/unless a dedicated `@powersync/web` adapter is explicitly provisioned.
   - No dual-write or independent local SQL.js source of truth is permitted for Web Basic Shop AI operations.

## Consequences
- Eliminates Web/ERP split-brain for AI-assisted Basic Shop operations.
- Web and Mobile share identical ERP AI V2 proposal, confirmation, edit, reject, idempotency, and authoritative receipt semantics.
- Offline Web AI requests fail closed (`NETWORK_ERROR`) rather than falling back to local regex parsing.
