## Solace Candidate Assignment

### Overview
This app lets prospective patients search a large directory of healthcare advocates with fast, user‑friendly UI and scalable server APIs.


## Getting Started

Install dependencies

```bash
npm i
```

Run the development server:

```bash
npm run dev
```

## Database set up

The app is configured to return a default list of advocates. This will allow you to get the app up and running without needing to configure a database. If you’d like to configure a database, you’re encouraged to do so. You can uncomment the url in `.env` and the line in `src/app/api/advocates/route.ts` to test retrieving advocates from the database.


1. The project is set up to use docker-compose.yml to set up postgres. The url is in .env.
    - Environment variable: `DATABASE_URL` (e.g. `postgres://user:pass@localhost:5432/solace`).
    - If unset, the API automatically falls back to in‑memory seed data with identical response shape

```bash
docker compose up -d
```

2. Create a `solaceassignment` database.

3. Push migration to the database

```bash
npx drizzle-kit push
```

4. Seed the database
    - Behavior: Inserts `src/db/seed/advocates.ts` into DB.
    - Guard: Returns an error if `DATABASE_URL` is not configured.

```bash
curl -X POST http://localhost:3000/api/seed
```

5. App runs at `http://localhost:3000`.

## API
### GET `/api/advocates`
Query parameters:
- `q` (optional): case‑insensitive contains search across first name, last name, city, degree, specialties.
- `page` (optional): 1‑based page index, default `1`.
- `pageSize` (optional): default `20`, max `100`.

Response:
```json
{
  "data": [
    {
      "id": 1,
      "firstName": "John",
      "lastName": "Doe",
      "city": "New York",
      "degree": "MD",
      "specialties": ["..."],
      "yearsOfExperience": 10,
      "phoneNumber": 5551234567
    }
  ],
  "pagination": {
    "page": 1,
    "pageSize": 20,
    "total": 1234,
    "totalPages": 62,
    "hasPrev": false,
    "hasNext": true
  }
}
```