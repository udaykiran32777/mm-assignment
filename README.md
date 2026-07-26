# 🐛 BugTracker — Full-Stack Issue Tracking Platform

A full-stack, production-grade minimal issue tracking application built with **Node.js (Express)**, **SQLite (with Knex.js migrations & seeds)**, **JWT Authentication**, and a modern **React 18 (Vite)** frontend with Light/Dark theme switching.

---

## 📋 Table of Contents

1. [Tech Choices & Trade-offs](#-tech-choices--trade-offs)
2. [Setup Instructions (Env Vars, DB, Migrations)](#-setup-instructions-env-vars-db-migrations)
3. [How to Run (Backend, Frontend, Tests)](#-how-to-run-backend-frontend-tests)
4. [Known Limitations & Future Improvements](#-known-limitations--future-improvements)
5. [High-Level Architecture & ER Diagram](#-high-level-architecture--er-diagram)
6. [Detailed End-to-End Application Flows](#-detailed-end-to-end-application-flows)
7. [API Specification](#-api-specification)

---

## ⚙️ Tech Choices & Trade-offs

### 1. Node.js + Express (Backend)
- **Why**: Express provides a minimalist, unopinionated, high-performance framework with low overhead. It offers seamless middleware composition (`auth`, `cors`, `json`) and excellent I/O concurrency handling.
- **Trade-offs**: Unopinionated structure requires disciplined directory architecture (`routes/`, `middleware/`, `db/`). Single-threaded loop requires async error handling wrappers and centralized error middleware.

### 2. SQLite + Knex.js Query Builder (Database & Migrations)
- **Why**: SQLite requires **zero configuration and zero external background services** to run locally—the database resides in a single versioned file (`dev.sqlite3`). **Knex.js** provides programmatic database migrations, data seeds, schema versioning, and an abstraction layer over SQL queries.
- **Trade-offs**: SQLite uses file-level locking for write operations, which can be a bottleneck under high write concurrency. **Knex abstraction mitigation**: Switching to PostgreSQL for production only requires updating environment variables and `knexfile.js` connection parameters without changing application query logic.

### 3. JSON Web Tokens (JWT) + Bcrypt (Authentication)
- **Why**: Stateless authentication passed via standard `Authorization: Bearer <token>` HTTP headers. Eliminates server-side session storage lookups and scales horizontally across multiple backend instances.
- **Trade-offs**: JWT tokens cannot be invalidated server-side before expiration without keeping a token revocation blocklist. Passwords are securely hashed with `bcryptjs` using a salt factor of 10.

### 4. React 18 + Vite (Frontend)
- **Why**: Vite offers instant HMR (Hot Module Replacement), lightning-fast ES module bundling, and optimal production chunking. React 18 provides declarative component state and efficient virtual DOM reconciliation.
- **Trade-offs**: Single Page Application (SPA) architecture requires client-side routing (`react-router-dom`) and API request boundary management.

### 5. Vanilla CSS Design Tokens (Styling System)
- **Why**: Zero runtime framework dependencies. Uses CSS Custom Properties (`--bg-primary`, `--bg-surface`, `--text-main`) for seamless Light (default) and Dark theme switching with smooth transitions and glassmorphism cards.
- **Trade-offs**: Requires writing custom scoped styles rather than utility classes.

---

## 🛠 Setup Instructions (Env Vars, DB, Migrations)

### 1. Environment Variables (`.env`)

Backend environment variables reside in `backend/.env`:

```env
# Backend Environment Configuration
PORT=5050
NODE_ENV=development
JWT_SECRET=super-secret-key-change-in-production-12345
```

> **Note**: If `backend/.env` is not present, default fallback values (`PORT=5050` and `JWT_SECRET=super-secret-key...`) are automatically applied.

---

### 2. Database Migrations & Seeds

The database schema is initialized using Knex migrations:

```bash
# Navigate to backend directory
cd backend

# Run database migrations (creates users, projects, project_members, issues, comments)
npm run migrate

# Populate demo data (3 sample users, 2 projects, 7 issues, and comment threads)
npm run seed
```

> **Pre-populated Demo User Credentials (Password: `password123`)**:
> - **Maintainer Account**: `alex@example.com`
> - **Developer Account 1**: `sarah@example.com`
> - **Developer Account 2**: `david@example.com`

---

## 🚀 How to Run: Backend, Frontend, Tests

### 1. Run Automated Unit & Integration Tests

Execute all 16 test cases directly from the **project root directory**:

```bash
# Run tests from project root
npm test
```

Or from inside the `backend` directory:

```bash
cd backend
npm test
```

**Test Output Verification**:
```bash
PASS tests/issues.test.js
PASS tests/auth.test.js
PASS tests/unit.test.js

Test Suites: 3 passed, 3 total
Tests:       16 passed, 16 total
Snapshots:   0 total
Time:        1.804 s
```

---

### 2. Start the Backend API Server

```bash
# From project root
npm run dev:backend

# OR navigate to backend directory
cd backend
npm run dev
```

Server runs on: **`http://localhost:5050`**  
Health Check endpoint: `http://localhost:5050/api/health`

---

### 3. Start the Frontend Development Server

Open a second terminal window:

```bash
# From project root
npm run dev:frontend

# OR navigate to frontend directory
cd frontend
npm run dev
```

Frontend application runs on: **`http://localhost:3000`**

---

## 🚨 Known Limitations & What You'd Do With More Time

### Known Limitations
1. **Token Storage**: JWT tokens are stored in browser `localStorage`. In a high-security environment, XSS risk is mitigated by using HTTP-Only cookies with CSRF protection.
2. **In-Memory/Local SQLite Storage**: In production environments with multiple ephemeral containers (e.g. Render/AWS ECS), SQLite database files are not shared between instances unless attached to a persistent volume.
3. **Polling vs. Real-Time**: Comments and issue updates require user interaction or manual page refresh to update.

---

### What I’d Do With More Time 🚀

1. **Production PostgreSQL Integration**:
   - Add a production driver configuration in `knexfile.js` for PostgreSQL (`pg`) with connection pooling and SSL enabled for managed DBs (AWS RDS / Supabase / Render Postgres).

2. **HTTP-Only Cookies & Refresh Tokens**:
   - Upgrade auth architecture to issue short-lived Access Tokens (15 mins) and HTTP-Only SameSite Refresh Tokens (7 days) for enhanced security against token theft.

3. **Real-Time WebSockets / SSE**:
   - Integrate `Socket.io` or Server-Sent Events (SSE) so team members see real-time updates when an issue status changes or a new comment is posted.

4. **Server-Side Cursor-Based Pagination**:
   - Implement cursor pagination (`?limit=20&cursor=...`) on issue lists to maintain sub-10ms query speeds even with 100,000+ issues in a project.

5. **File Attachments & Cloud Storage**:
   - Add image/file attachment upload capabilities for issue descriptions and comments using AWS S3 / Cloudinary signed URLs.

6. **Transactional Email Notifications**:
   - Integrate SendGrid or Nodemailer to send email notifications when a user is invited to a project or assigned a critical issue.

7. **Activity History Audit Log**:
   - Create an `issue_activities` table recording a chronological timeline of all property changes (e.g., *"Sarah changed status from Open to In Progress"*).

---

## 🏗 High-Level Architecture & ER Diagram

```
 +-----------------------------------------------------------------------+
 |                             React Frontend                            |
 |  (AuthPage | ProjectsListPage | ProjectDetailPage | IssueDetailPage)  |
 +-----------------------------------+-----------------------------------+
                                     |
                             HTTP / REST API (JSON)
                       Authorization: Bearer <token>
                                     |
 +-----------------------------------v-----------------------------------+
 |                        Node.js / Express Backend                      |
 |                                                                       |
 |   +-------------------+  +-------------------+  +-----------------+   |
 |   |  Auth Router      |  |  Project Router   |  |  Issue Router   |   |
 |   |  /api/auth        |  |  /api/projects    |  |  /api/issues    |   |
 |   +---------+---------+  +---------+---------+  +--------+--------+   |
 |             |                      |                     |            |
 |   +---------v----------------------v---------------------v---------+  |
 |   |        Authentication & RBAC Middleware (auth.js)             |  |
 |   +--------------------------------+------------------------------+  |
 |                                    |                                  |
 |   +--------------------------------v------------------------------+  |
 |   |                  Knex Query Builder & Models                  |  |
 |   +--------------------------------+------------------------------+  |
 +------------------------------------+----------------------------------+
                                      |
                           SQL Queries (Pragma FK: ON)
                                      |
 +------------------------------------v----------------------------------+
 |                          SQLite Database                              |
 |           (users | projects | project_members | issues | comments)     |
 +-----------------------------------------------------------------------+
```

### Entity Relationship Model

```
 [ users ]                   [ projects ]
 (id, name, email, etc.)     (id, name, key, description)
     ▲                           ▲
     │ 1                       1 │
     │                           │
     │ N                       N │
 [ project_members ] ────────────┘
 (project_id, user_id, role)
     
     ▲
     │ 1 (reporter_id / assignee_id)
     │
     │ N
 [ issues ] ───────────────────► [ comments ]
 (id, project_id, status,        (id, issue_id, author_id,
  priority, title, description)   body, created_at)
```

---

## 🔄 Detailed End-to-End Application Flows

### Flow 1: Authentication & Session Management
1. User submits login or signup form (or clicks a 1-click Demo button).
2. Backend validates input schema (`Zod`), hashes/verifies password with `bcryptjs`, and returns a signed JWT token.
3. Frontend persists token in `localStorage` and sets `Authorization: Bearer <token>` on all Axios API requests.
4. `AuthContext` restores active session by querying `GET /api/me`.

### Flow 2: Project Creation & Member Management
1. Authenticated user creates a project with a name, unique key (e.g. `API`), and description.
2. Creator is automatically assigned `role: 'maintainer'` in `project_members`.
3. Maintainers can invite existing registered users or enter any email address. If the user doesn't exist yet, a new platform user account is created automatically!

### Flow 3: Issue Lifecycle & Filtering/Search
1. Members file issues selecting title, description, priority (`low`, `medium`, `high`, `critical`), and an optional assignee.
2. Project page features real-time text search (across title and description), status filters (`open`, `in_progress`, `resolved`, `closed`), priority filters, assignee filters, and priority sorting.
3. Reporters and maintainers can update status, priority, or assignee, or delete issues.

---

## 📡 API Specification

### Authentication API
- `POST /api/auth/signup`: `{ name, email, password }` -> returns `{ access_token, user }`
- `POST /api/auth/login`: `{ email, password }` -> returns `{ access_token, user }`
- `GET /api/me`: returns authenticated `{ user }`

### Projects API
- `POST /api/projects`: `{ name, key, description }` -> returns `{ project }`
- `GET /api/projects`: returns `{ projects: [...] }` (with `open_issues_count` and `member_count`)
- `GET /api/projects/:id`: returns `{ project }` and user's role
- `GET /api/projects/:id/members`: returns list of project members
- `GET /api/projects/:id/available-users`: returns all platform users with project membership status
- `POST /api/projects/:id/members`: `{ email, role }` -> adds existing user or auto-creates user account

### Issues & Comments API
- `GET /api/projects/:id/issues?q=&status=&priority=&assignee=&sort=`: filters & searches issues
- `POST /api/projects/:id/issues`: `{ title, description, priority, assignee_id }`
- `GET /api/issues/:issueId`: returns issue detail with joined reporter and assignee
- `PATCH /api/issues/:issueId`: `{ status?, priority?, assignee_id?, title?, description? }`
- `DELETE /api/issues/:issueId`: deletes issue
- `GET /api/issues/:issueId/comments`: returns issue discussion thread
- `POST /api/issues/:issueId/comments`: `{ body }` -> posts comment to thread
