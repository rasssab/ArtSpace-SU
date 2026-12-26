# ArtSpace SU — a gallery without walls

**CSE8603 Web Application Development · Satbayev University**  
**Student:** Rasul Sabitov

ArtSpace is a full-stack web platform for discovering original digital art and curating virtual exhibitions. Students and artists can create their own galleries, choose a room style, upload artwork, publish exhibitions, visit a 3D room and save favorite exhibitions.

## 1. Features

- Public exhibition discovery with search and category filtering.
- User registration and login; protected API routes, bcrypt password hashes and JWT authorization.
- Full exhibition CRUD. Curators can publish an exhibition or keep it private.
- Artwork creation, viewing, editing and deletion, with local PNG/JPEG/WebP uploads.
- Three.js **real-time 3D room** with framed artworks, lighting and different wall themes. Drag to rotate, use WASD/arrow keys to walk, click an artwork to approach it, or use previous/next buttons. A 2D viewer is available when WebGL is unavailable.
- Favorites and personal curator studio. Responsive design, loading/empty states and error messages.
- Nine original procedural digital artworks bundled locally; no external image requests are required.

## 2. Architecture & technology

| Layer | Technology |
|---|---|
| Frontend | HTML5, CSS3, vanilla JavaScript SPA, Fetch |
| 3D | Three.js / WebGL |
| Backend | Node.js 22+, Express 5 |
| Database | PostgreSQL with parameterized pg queries; embedded PostgreSQL (PGlite) for local demo |
| Authentication | bcryptjs (bcrypt hashing), JWT HS256 |
| Test framework | Node.js test runner + Fetch |

Express serves the SPA and API from the same origin. All API calls use relative URLs (/api/...), so a wildcard CORS policy is unnecessary. Three.js is served locally from installed dependencies.

```text
Browser (client/index.html, styles.css, app.js, tour.js)
        │ fetch /api/... (JSON + optional Bearer JWT)
        ▼
Express (server/index.js)
        ├── middleware/auth.js  : verify JWT
        ├── routes              : auth, galleries
        ├── controllers         : validation, access, CRUD
        └── middleware/errors.js: JSON error handling
        ▼
server/db/index.js → PostgreSQL / PGlite
```

### Relational design

```text
users (id PK, name NOT NULL, email UNIQUE, password_hash)
  1 ───── N galleries (id PK, owner_id FK, title, description,
  │               category CHECK, theme CHECK, published)
  │                   │
  │                   1
  │                   │
  │                   N artworks (id PK, gallery_id FK,
  │                              title, artist, description, image_url)
  │
  └─ 1 ─── N favorites N ─── 1 galleries
              (user_id FK, gallery_id FK, composite PK)
```

Foreign keys ensure that every gallery has a curator and every artwork belongs to a gallery. Deleting galleries cascades to artwork and favorites. The favorites composite PK blocks duplicates. A transaction locks the gallery row before uploading to enforce the six-artwork room limit. The controller validates image format, signature and size (1.5 MB). Seeds contain local paths; user uploads are stored as image data URIs in PostgreSQL. Password hashes are never returned.

## 3. Setup and run

### Local demo (no PostgreSQL installation required)

Install Node.js 22+. Open the ArtSpace folder in VS Code and run:

```bash
npm ci
npm start
```

Visit **http://localhost:3000**. The first launch creates a persistent embedded PostgreSQL database at `.data/artspace`, with sample exhibitions and accounts. Click **Sign in → Try as Rasul**.

Local test credentials: `rasul@demo.local` / `ArtDemo2026!`. The same demo password is used by the fictional sample accounts and is not a real secret. Data persists across server restarts. If JWT_SECRET is not configured, the server creates a random development-only JWT secret on each restart.

Open a gallery → **Enter 3D gallery**. WebGL-capable browsers provide real-time 3D; other devices get the 2D viewer.

### Regular PostgreSQL server

Create a PostgreSQL database called `artspace` in pgAdmin or with SQL:
```sql
CREATE DATABASE artspace;
```

Copy .env.example to .env (PowerShell: `Copy-Item .env.example .env`). Fill in your actual DB connection details and strong secret:
```dotenv
PORT=3000
DATABASE_URL=postgresql://YOUR_USER:YOUR_PASSWORD@localhost:5432/artspace
JWT_SECRET=YOUR_RANDOM_SECRET
PGLITE_DIR=
```
Generate a secret with `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"`.
```bash
npm ci
npm run db:init
npm start
```

The PostgreSQL driver runs the same SQL schema. For hosted PostgreSQL use the provider's database connection string and required TLS configuration. For production, use HTTPS, NODE_ENV=production, a strong JWT_SECRET and an empty database. Demo accounts are not seeded in production mode. Do not publish .env.

### Other commands

- `npm test` — isolated database/API test suite. It never touches your configured PostgreSQL server.
- `npm run dev` — development mode with automatic restart.
- `npm run db:init` — initialize schema, seed an empty development database.
- `GET /api/health` — server/database mode for demonstration.

## 4. REST API

Protected routes require `Authorization: Bearer TOKEN`.

| Method | Path | Auth | Purpose | Status |
|---|---|---|---|---|
| GET | /api/health | No | Health/database mode | 200 |
| POST | /api/auth/register | No | Create account | 201 |
| POST | /api/auth/login | No | Verify login, return JWT | 200 |
| GET | /api/auth/me | Yes | Current account | 200 |
| GET | /api/galleries | Optional | Public + own drafts | 200 |
| GET | /api/galleries/:id | Optional | Gallery details + artwork | 200 |
| POST | /api/galleries | Yes | Create exhibition | 201 |
| PUT | /api/galleries/:id | Owner | Edit/publish exhibition | 200 |
| DELETE | /api/galleries/:id | Owner | Delete exhibition | 204 |
| POST | /api/galleries/:id/artworks | Owner | Upload artwork | 201 |
| PUT | /api/galleries/:id/artworks/:artId | Owner | Edit artwork | 200 |
| DELETE | /api/galleries/:id/artworks/:artId | Owner | Delete artwork | 204 |
| POST | /api/galleries/:id/favorite | Yes | Save exhibition | 201 |
| DELETE | /api/galleries/:id/favorite | Yes | Unsave exhibition | 204 |

Status codes: 400 invalid input; 401 invalid/missing authorization; 403 owner-only operation; 404 nonexistent or inaccessible private gallery; 409 duplicate email/favorite or room limit; 413 oversized body. API errors are JSON: `{"error":"message"}`.

Create gallery request body:
```json
{"title":"Colors of Almaty","description":"A personal collection of visual impressions.","category":"Mixed media","theme":"Terracotta","published":false}
```

## 5. Testing and verification

Run `npm test` — five automated integration test groups for registration/auth, validation/privacy, gallery CRUD, artwork upload and limit, favorites/duplicate/cascade. See `tests/api.test.js`. Use the HTTP examples in `docs/requests.http` with Thunder Client, Postman or REST Client.

## 6. Screenshots and demo

**Discover page:**

![Discover page](docs/explore.png)

**Actual Three.js gallery room:**

![3D gallery room](docs/tour.png)

**Curator studio — uploaded artwork and published exhibition:**

![Curator studio](docs/studio.png)

The curated artworks are original digital compositions generated by the optional Python script `scripts/generate_art.py`. They are already included; Python is not needed to run the application.

## GitHub submission

This archive contains the local Git repository and actual staged AI-assisted implementation commits. Review and understand the code and make your own improvements before submission; do not represent AI-generated commits as independent student authorship.

Create a new empty public GitHub repository. Run these commands in the extracted ArtSpace folder, replacing the example URL with your actual repository:

```bash
git log --oneline
git status
git remote add origin https://github.com/YOUR_USERNAME/ArtSpace-SU.git
git push -u origin main
```

Submit the link before the deadline. .env, node_modules and database files are ignored.

## Limitations

This is a student prototype. A room supports up to six artworks and three fixed wall palettes. Uploaded images are checked by signature and size rather than fully decoded and scanned; no production moderation or account recovery. Large production storage should use object storage rather than base64 data URIs. The supplied seed and tests use PGlite, the embedded PostgreSQL engine; a separate PostgreSQL server connection is supported but not verified here. No live deployment or public GitHub repository has been created.
