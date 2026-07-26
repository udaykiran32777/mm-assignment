# 🐛 BugTracker — Comprehensive Architecture, API & End-to-End Workflow Guide

A full-stack, production-grade minimal issue tracking application built with **Node.js (Express)**, **SQLite (with Knex.js migrations & seeds)**, **JWT Authentication**, and a modern **React (Vite)** frontend.

---

## 📋 Table of Contents

1. [High-Level Architecture & Tech Stack](#-high-level-architecture--tech-stack)
2. [Database Schema & ER Model](#-database-schema--er-model)
3. [Role-Based Access Control (RBAC) Matrix](#-role-based-access-control-rbac-matrix)
4. [Detailed End-to-End Application Flows](#-detailed-end-to-end-application-flows)
   - [Flow 1: User Authentication & Session Management](#flow-1-user-authentication--session-management)
   - [Flow 2: Project Creation & Member Invites](#flow-2-project-creation--member-invites)
   - [Flow 3: Issue Lifecycle, Search, Filter & Sort](#flow-3-issue-lifecycle-search-filter--sort)
   - [Flow 4: Discussion & Comment Threads](#flow-4-discussion--comment-threads)
5. [Complete API Specification](#-complete-api-specification)
6. [Frontend UI/UX Architecture](#-frontend-uiux-architecture)
7. [Installation & Setup Instructions](#-installation--setup-instructions)
8. [Testing & QA Verification](#-testing--qa-verification)

---

## 🏗 High-Level Architecture & Tech Stack

### Tech Stack Summary
- **Backend Framework**: Node.js & Express.js
- **Database**: SQLite (via `sqlite3` driver) with **Knex.js** query builder and migrations engine
- **Authentication**: JSON Web Tokens (JWT) passed via `Authorization: Bearer <token>` header with `bcryptjs` password hashing
- **Input Validation**: `Zod` schema validation middleware
- **Frontend Stack**: React 18, Vite, React Router DOM v6, Axios, Lucide React Icons
- **Design System**: Vanilla CSS design system featuring CSS custom properties, glassmorphism, HSL color tokens, dark mode aesthetic, and toast notifications
- **Testing**: `Jest` and `Supertest` for backend API integration testing

### System Architecture Diagram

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
|   |  - authenticateToken: Verifies JWT signature & attaches user  |  |
|   |  - requireProjectMember: Verifies project membership          |  |
|   |  - requireProjectMaintainer: Enforces maintainer permissions  |  |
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

---

## 💾 Database Schema & ER Model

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

### Table Definitions

#### 1. `users`
| Column | Type | Constraints | Description |
|---|---|---|---|
| `id` | INTEGER | PRIMARY KEY, AUTOINCREMENT | Unique user ID |
| `name` | VARCHAR | NOT NULL | User's full name |
| `email` | VARCHAR | UNIQUE, NOT NULL | Lowercased unique email address |
| `password_hash` | VARCHAR | NOT NULL | Bcrypt hashed password |
| `created_at` | TIMESTAMP | DEFAULT CURRENT_TIMESTAMP | Account creation timestamp |

#### 2. `projects`
| Column | Type | Constraints | Description |
|---|---|---|---|
| `id` | INTEGER | PRIMARY KEY, AUTOINCREMENT | Unique project ID |
| `name` | VARCHAR | NOT NULL | Human-readable project name |
| `key` | VARCHAR | UNIQUE, NOT NULL | Short uppercase identifier key (e.g. `API`, `WEB`) |
| `description` | TEXT | NULLABLE | Detailed project summary |
| `created_at` | TIMESTAMP | DEFAULT CURRENT_TIMESTAMP | Project creation timestamp |

#### 3. `project_members`
| Column | Type | Constraints | Description |
|---|---|---|---|
| `id` | INTEGER | PRIMARY KEY, AUTOINCREMENT | Unique membership ID |
| `project_id` | INTEGER | FK -> `projects.id` ON DELETE CASCADE | Target project ID |
| `user_id` | INTEGER | FK -> `users.id` ON DELETE CASCADE | Associated user ID |
| `role` | VARCHAR | NOT NULL, DEFAULT `'member'` | Permission role: `'member'` or `'maintainer'` |
| UNIQUE(`project_id`, `user_id`) | - | - | Prevents duplicate memberships |

#### 4. `issues`
| Column | Type | Constraints | Description |
|---|---|---|---|
| `id` | INTEGER | PRIMARY KEY, AUTOINCREMENT | Unique issue ID |
| `project_id` | INTEGER | FK -> `projects.id` ON DELETE CASCADE | Parent project |
| `title` | VARCHAR | NOT NULL | Issue title |
| `description` | TEXT | NULLABLE | Detailed markdown/text description |
| `status` | VARCHAR | NOT NULL, DEFAULT `'open'` | `'open'` \| `'in_progress'` \| `'resolved'` \| `'closed'` |
| `priority` | VARCHAR | NOT NULL, DEFAULT `'medium'` | `'low'` \| `'medium'` \| `'high'` \| `'critical'` |
| `reporter_id` | INTEGER | FK -> `users.id` ON DELETE CASCADE | User who reported the issue |
| `assignee_id` | INTEGER | FK -> `users.id` ON DELETE SET NULL | Assigned team member (or null) |
| `created_at` | TIMESTAMP | DEFAULT CURRENT_TIMESTAMP | Creation timestamp |
| `updated_at` | TIMESTAMP | DEFAULT CURRENT_TIMESTAMP | Last modification timestamp |

#### 5. `comments`
| Column | Type | Constraints | Description |
|---|---|---|---|
| `id` | INTEGER | PRIMARY KEY, AUTOINCREMENT | Unique comment ID |
| `issue_id` | INTEGER | FK -> `issues.id` ON DELETE CASCADE | Parent issue |
| `author_id` | INTEGER | FK -> `users.id` ON DELETE CASCADE | Comment author |
| `body` | TEXT | NOT NULL | Comment body text |
| `created_at` | TIMESTAMP | DEFAULT CURRENT_TIMESTAMP | Creation timestamp |

---

## 🛡 Role-Based Access Control (RBAC) Matrix

| Action | Non-Member | Project Member | Project Maintainer |
|---|:---:|:---:|:---:|
| View Project & Issues | ❌ | ✅ | ✅ |
| Create Issue in Project | ❌ | ✅ | ✅ |
| Edit/Delete Issue (Reported by Self) | ❌ | ✅ | ✅ |
| Edit/Delete Issue (Reported by Others) | ❌ | ❌ | ✅ |
| Change Status / Priority on Any Issue | ❌ | ❌ (Own issues only) | ✅ (All project issues) |
| Change Assignee on Any Issue | ❌ | ❌ (Own issues only) | ✅ (All project issues) |
| Add / View Comments on Issue | ❌ | ✅ | ✅ |
| Add / Invite New Team Members | ❌ | ❌ | ✅ |
| Update Member Roles | ❌ | ❌ | ✅ |

---

## 🔄 Detailed End-to-End Application Flows

### Flow 1: User Authentication & Session Management

```
[ User UI ] ──(Fill Email & Password)──> [ AuthPage.jsx ]
                                                │
                                    POST /api/auth/signup OR /login
                                                │
                                                v
                                   [ backend/routes/auth.js ]
                                                │
                          ┌─────────────────────┴─────────────────────┐
                          │ (Signup Flow)                             │ (Login Flow)
                          v                                           v
             Validate Zod Schema                         Validate Zod Schema
             Check Email Uniqueness                      Fetch User by Email
             Hash Password (Bcrypt)                      Compare Bcrypt Password
                          │                                           │
                          └─────────────────────┬─────────────────────┘
                                                │
                                       Generate JWT Token
                                                │
                                                v
[ AuthContext.jsx ] ◄──(Save Token & User to localStorage)── Return Token & User Profile
```

1. **Sign Up**:
   - The user inputs `name`, `email`, and `password` on `AuthPage.jsx`.
   - Frontend sends `POST /api/auth/signup`.
   - Backend normalizes email, checks for existing user conflicts, hashes the password using `bcrypt.hash(password, 10)`, creates a user record, and generates a signed JWT token containing `{ userId }` expiring in 7 days.
2. **Log In**:
   - The user inputs `email` and `password` or clicks one of the **Quick Demo Login** buttons.
   - Frontend sends `POST /api/auth/login`.
   - Backend finds the user by email, verifies the password hash using `bcrypt.compare`, and returns the access token and sanitized user profile.
3. **Session Persistence & Restoration**:
   - The frontend stores the token in `localStorage.getItem('token')`.
   - On app startup or page refresh, `AuthContext.jsx` calls `GET /api/me` with header `Authorization: Bearer <token>`.
   - The `authenticateToken` middleware decodes the token, fetches the user profile from database, and restores the active session.
4. **Log Out**:
   - Clicking **Logout** clears `localStorage` and resets `AuthContext` user state to `null`, redirecting the user to `/auth`.

---

### Flow 2: Project Creation & Member Invites

```
[ ProjectsListPage.jsx ] ──(Click "New Project")──> [ NewProjectModal.jsx ]
                                                           │
                                                POST /api/projects {name, key, description}
                                                           │
                                                           v
                                              [ backend/routes/projects.js ]
                                                           │
                                              1. Validate name & unique key
                                              2. Insert record into `projects`
                                              3. Insert creator into `project_members`
                                                 with role: 'maintainer'
                                                           │
                                                           v
[ ProjectsListPage.jsx ] ◄──(Re-fetch projects)── Return New Project Payload
```

1. **Creating a Project**:
   - Any authenticated user can create a project.
   - The user inputs Project Name, a short unique uppercase Key (e.g. `API`, `WEB`), and an optional Description.
   - The backend creates the project record and automatically inserts a record into `project_members` granting the creator `role: 'maintainer'`.
2. **Listing Projects**:
   - Executing `GET /api/projects` returns all projects the user belongs to.
   - The backend dynamically calculates `open_issues_count` (issues with status `open` or `in_progress`) and `member_count` for each project.
3. **Inviting / Adding Team Members**:
   - Maintainers click **Manage Team** -> **Add Member** on `ProjectDetailPage.jsx`.
   - The user enters a team member's email address and selects their role (`member` or `maintainer`).
   - The backend checks if the email exists in `users`. If found, it creates or updates the `project_members` record for that project.

---

### Flow 3: Issue Lifecycle, Search, Filter & Sort

```
                     [ ProjectDetailPage.jsx ]
                                 │
           ┌─────────────────────┼─────────────────────┐
           │ (Create Issue)      │ (Filter/Search/Sort)│ (View Issue Detail)
           v                     v                     v
 [ NewIssueModal.jsx ]   Update State Params    Navigate to /issues/:id
           │              (q, status, priority,        │
           │               assignee, sort)             │
           v                     │                     v
POST /api/projects/:id/issues    │             [ IssueDetailPage.jsx ]
           │                     v                     │
           │         GET /api/projects/:id/issues      ├──> PATCH /api/issues/:id
           │                     │                     │    (Update Status, Priority,
           │                     │                     │     Assignee)
           v                     v                     │
      Update DB &          Execute SQL Query     └──> DELETE /api/issues/:id
  Re-render Table          with Dynamic WHERE           (Delete Issue)
                           & ORDER BY Clauses
```

1. **Filing an Issue**:
   - Members click **New Issue** on `ProjectDetailPage.jsx`.
   - Inputs include Title, Description, Priority (`low`, `medium`, `high`, `critical`), and an optional Assignee selected from project members.
   - `POST /api/projects/:id/issues` sets `reporter_id = req.user.id` and default status `open`.
2. **Real-time Search, Filtering & Sorting**:
   - **Search (`?q=`)**: Performs text search across title and description using SQL `LIKE %query%`.
   - **Status Filter (`?status=`)**: Filters by `open`, `in_progress`, `resolved`, or `closed`.
   - **Priority Filter (`?priority=`)**: Filters by `low`, `medium`, `high`, or `critical`.
   - **Assignee Filter (`?assignee=`)**: Filters by unassigned issues (`WHERE assignee_id IS NULL`) or specific user ID.
   - **Sort (`?sort=`)**: Supports `created_desc` (newest first), `created_asc` (oldest first), `priority_desc` (ranks `critical` > `high` > `medium` > `low`), or `status`.
3. **Updating Status, Priority, & Assignee**:
   - On `IssueDetailPage.jsx`, maintainers and reporters can update the issue status, priority, or assignee via interactive sidebar dropdowns.
   - Frontend sends `PATCH /api/issues/:issueId`.
   - The backend verifies that non-maintainers can only edit issues they reported, and validates that any assigned user is an active member of that project.

---

### Flow 4: Discussion & Comment Threads

```
[ IssueDetailPage.jsx ] ──(Post Comment Body)──> POST /api/issues/:issueId/comments
                                                         │
                                                         v
                                           [ backend/routes/comments.js ]
                                                         │
                                            1. Verify user project access
                                            2. Insert comment record
                                            3. Join with user author details
                                                         │
                                                         v
[ IssueDetailPage.jsx ] ◄──(Append to thread)── Return Comment with Author Info
```

1. **Viewing Thread**:
   - Opening an issue page sends `GET /api/issues/:issueId/comments`.
   - Comments are returned in chronological order (`ASC`) joined with author `id`, `name`, and `email`.
2. **Adding a Comment**:
   - Any project member can write a comment in the composer text area.
   - Submitting sends `POST /api/issues/:issueId/comments` with `{ body }`.
   - Backend assigns `author_id = req.user.id` and instantly appends the comment to the live thread.

---

## 📡 Complete API Specification

### Authentication API
- **`POST /api/auth/signup`**
  - **Body**: `{ "name": "Alex", "email": "alex@example.com", "password": "password123" }`
  - **Success Response (201)**: `{ "access_token": "JWT_TOKEN", "user": { "id": 1, "name": "Alex", "email": "alex@example.com" } }`
- **`POST /api/auth/login`**
  - **Body**: `{ "email": "alex@example.com", "password": "password123" }`
  - **Success Response (200)**: `{ "access_token": "JWT_TOKEN", "user": { ... } }`
- **`GET /api/me`** (Requires `Authorization: Bearer <token>`)
  - **Success Response (200)**: `{ "user": { "id": 1, "name": "Alex", "email": "alex@example.com", "created_at": "..." } }`

### Projects API
- **`POST /api/projects`** (Auth required)
  - **Body**: `{ "name": "Platform API", "key": "API", "description": "Core services" }`
  - **Success Response (201)**: `{ "project": { "id": 1, "name": "Platform API", "key": "API", "role": "maintainer" } }`
- **`GET /api/projects`** (Auth required)
  - **Success Response (200)**: `{ "projects": [ { "id": 1, "name": "...", "open_issues_count": 3, "member_count": 2, "role": "maintainer" } ] }`
- **`GET /api/projects/:id`** (Requires project membership)
  - **Success Response (200)**: `{ "project": { "id": 1, "name": "...", "role": "maintainer" } }`
- **`POST /api/projects/:id/members`** (Requires project maintainer role)
  - **Body**: `{ "email": "sarah@example.com", "role": "member" }`
  - **Success Response (201/200)**: `{ "message": "Member added to project", "member": { "user_id": 2, "email": "sarah@example.com", "role": "member" } }`
- **`GET /api/projects/:id/members`** (Requires project membership)
  - **Success Response (200)**: `{ "members": [ { "user_id": 1, "name": "Alex", "email": "alex@example.com", "role": "maintainer" } ] }`
- **`GET /api/projects/:id/available-users`** (Requires project maintainer role)
  - **Success Response (200)**: `{ "users": [ { "id": 1, "name": "Alex", "email": "...", "is_member": true } ] }`

### Issues API
- **`GET /api/projects/:id/issues`** (Requires project membership)
  - **Query Params**: `q`, `status`, `priority`, `assignee`, `sort`
  - **Success Response (200)**: `{ "issues": [ { "id": 101, "title": "JWT Auth Fix", "status": "open", "priority": "high", "reporter": {...}, "assignee": {...} } ] }`
- **`POST /api/projects/:id/issues`** (Requires project membership)
  - **Body**: `{ "title": "Database connection leak", "description": "Details...", "priority": "critical", "assignee_id": 2 }`
  - **Success Response (201)**: `{ "issue": { "id": 102, "title": "Database connection leak", ... } }`
- **`GET /api/issues/:issueId`** (Requires project membership)
  - **Success Response (200)**: `{ "issue": { "id": 102, "title": "...", "project_name": "...", "user_role": "maintainer", ... } }`
- **`PATCH /api/issues/:issueId`** (Requires reporter or maintainer role)
  - **Body**: `{ "status": "in_progress", "assignee_id": 2, "priority": "high" }`
  - **Success Response (200)**: `{ "issue": { ... } }`
- **`DELETE /api/issues/:issueId`** (Requires reporter or maintainer role)
  - **Success Response (200)**: `{ "message": "Issue deleted successfully" }`

### Comments API
- **`GET /api/issues/:issueId/comments`** (Requires project membership)
  - **Success Response (200)**: `{ "comments": [ { "id": 1, "body": "Looking into this now", "created_at": "...", "author": {...} } ] }`
- **`POST /api/issues/:issueId/comments`** (Requires project membership)
  - **Body**: `{ "body": "Fixed in PR #42" }`
  - **Success Response (201)**: `{ "comment": { "id": 2, "body": "Fixed in PR #42", "author": {...} } }`

---

## 🎨 Frontend UI/UX Architecture

- **`App.jsx`**: Manages routing via React Router DOM. Implements `<ProtectedRoute>` to guard access to authenticated pages and `<PublicRoute>` to redirect logged-in users away from auth pages.
- **`AuthContext.jsx`**: Global context providing authentication state (`user`, `loading`), login/signup methods, and automatic token session recovery.
- **`Toast.jsx`**: Non-intrusive notification toast manager rendering animated feedback alerts (success, error, info).
- **`index.css`**: Design system built with custom CSS variables providing:
  - Custom themed badges for statuses (`.badge-open`, `.badge-in_progress`, `.badge-resolved`, `.badge-closed`)
  - Priority pills (`.badge-priority-low`, `.badge-priority-medium`, `.badge-priority-high`, `.badge-priority-critical`)
  - Key badges with JetBrains Mono font (`.key-badge`)
  - Dark mode glassmorphism card containers and modal backdrop blurs

---

## 🚀 Installation & Setup Instructions

### Prerequisites
- **Node.js**: v18.x or higher
- **npm**: v9.x or higher

### 1. Setup Backend

```bash
# Navigate to backend directory
cd backend

# Install dependencies
npm install

# Run database migrations
npm run migrate

# Seed demo dataset (2 projects, 3 users, 7 issues, and comment threads)
npm run seed

# Start backend server (runs on port 5050)
npm run dev
```

> **Pre-configured Demo Accounts (Password: `password123`)**:
> - **Maintainer Account**: `alex@example.com`
> - **Developer Account 1**: `sarah@example.com`
> - **Developer Account 2**: `david@example.com`

### 2. Setup Frontend

Open a second terminal window:

```bash
# Navigate to frontend directory
cd frontend

# Install dependencies
npm install

# Start Vite React dev server (runs on http://localhost:3000)
npm run dev
```

Open your browser to **`http://localhost:3000`**.

---

## 🧪 Testing & QA Verification

The repository includes a comprehensive Jest and Supertest suite verifying API behavior, security guards, and role permissions.

### Executing Backend Tests

```bash
cd backend
npm test
```

### Test Suite Output
```bash
PASS tests/issues.test.js
PASS tests/auth.test.js

Test Suites: 2 passed, 2 total
Tests:       8 passed, 8 total
Snapshots:   0 total
Time:        1.208 s
```
