## Solace Candidate Assignment – Updates

**Note:** 

- I went over the time limit on this assignment by about an hour or so because I kept seeing room for valuable UI and features that I feel are important to the functionality of the app. The core requirements were met early, but I continued iterating to create a more polished experience. 

- UI components are inline in `page.tsx` to keep the page self-contained. There should be shared UI into `src/components`, and would be better long term.

Key improvements made:

## Core Architecture & Backend
- **API Route (`src/app/api/advocates/route.ts`)**: Implemented GET endpoint with query and pagination. Uses DB when `DATABASE_URL` is set; otherwise falls back to in-memory seed data with identical response shape. Adds input normalization, page size capping, safe pagination bounds, and error handling. Server-side filtering via `ILIKE` across `first_name`, `last_name`, `city`, `degree`, and serialized `specialties`.

- **Database Layer (`src/db/index.ts`)**: Fixed TypeScript error by always exporting a consistent `PostgresJsDatabase` type from Drizzle. Initializes instance only when `DATABASE_URL` exists; callers guard at runtime.

- **Seed Route (`src/app/api/seed/route.ts`)**: Added runtime guard to prevent seeding when `DATABASE_URL` is not set. Returns clear error response if DB isn't configured.

## Frontend & User Experience
- **Homepage (`src/app/page.tsx`)**: Rebuilt to be self-contained (no missing custom hooks/components). Added debounced search (350ms), responsive card grid, accessible sticky header, clear loading/error/empty states, and pagination controls. Implements stable keys, typed data models, and avoids DOM mutations.

- **Search & Filtering**: Updated search placeholder to "Search by name, specialty, city, or keyword..." with inline clear (×) button. Added filters for degree, minimum years of experience, and specialties. Specialties use compact pill checkboxes with multi-select; selections combine (AND) in API filtering.

- **Card Design**: Set pagination to 9 items per page for consistent 3x3 grid. Fixed card footer alignment so contact row is always at bottom. Added specialties expand/collapse UX with ~3 line cap and "+N more" functionality.

- **Contact Action**: Replaced separate "Contact" button with single primary phone action. Final design shows phone icon with formatted number only. Added consistent phone formatting helper for display and accessibility.


## Technical Implementation

### API Architecture
- All data fetching uses standard `fetch()` calls to `/api/advocates` and `/api/seed` endpoints (no server actions)
- Frontend treats API as separate service, maintaining clean separation
- Query parameters: `q` (search), `page`, `pageSize`, `degree`, `minExp`, `specialties` (comma-separated)

### Frontend Flow
1) User types → debounced query updates (350ms delay)
2) Page fetches `/api/advocates?q=...&page=...&pageSize=9&degree=...&minExp=...&specialties=...`
3) Renders results with pagination metadata and loading states

---

### Performance & Scalability
**Backend:**
- Server-side filtering and pagination avoids sending large payloads
- Input normalization and page size capping (max 9) prevent abuse
- Fallback to in-memory filtering when database unavailable

**Database Optimization (for large datasets):**
- Add B-Tree indexes: `first_name`, `last_name`, `city`, `degree`
- Enable `pg_trgm` extension and add trigram indexes for `ILIKE` queries
- Consider full-text search with `search_vector` column and GIN index

**Frontend:**
- Debounced input (350ms) limits API requests
- Only current page fetched; no over-fetching
- Compact filter UI reduces vertical space and cognitive load

---

### Troubleshooting
1) **TypeScript error about `db.insert` not existing**
   - Cause: Prior code exported a union type (Drizzle or a stub) from `src/db/index.ts`
   - Fix: Now always export a `PostgresJsDatabase` type and guard at runtime in routes that write

2) **Seeding fails**
   - Ensure `DATABASE_URL` is set and reachable; otherwise `/api/seed` returns a clear error

3) **No results**
   - With no DB configured, API uses seed data; try clearing the search

4) **Empty state flashing**
   - Added `hasFetched` flag to prevent "No advocates" message from showing before first API call

---

### Developer Notes
- Styling uses Tailwind (`globals.css` utility classes and component classes like `.btn-primary`)
- UI components are inline in `page.tsx` to keep the page self-contained. This could arguably be split up in the future, and is probably better long term.
- Consider extracting shared UI into `src/components` and adding unit tests for API and hooks.
- Phone formatting helper handles 10-digit and 11-digit numbers with country code.
