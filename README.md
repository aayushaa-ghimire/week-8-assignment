# Ledger — Full-Stack Task Manager

A full-stack Task Manager built with Node.js, Express, TypeScript, MongoDB/Mongoose, and React + Vite + TypeScript.

## Repository Structure

```text
/
├── backend/                # Express + Mongoose + JWT REST API
│   ├── src/
│   │   ├── config/         # Environment & MongoDB connection
│   │   ├── middleware/     # JWT auth & error handling
│   │   ├── models/         # User & Task Mongoose schemas
│   │   └── routes/         # /api/auth and /api/tasks endpoints
│   └── .env.example
├── frontend/               # React + Vite + TypeScript client
│   ├── src/
│   │   ├── api/            # Central fetch client with Bearer + cookie auth
│   │   ├── components/     # ProtectedRoute, TaskComposer, TaskCard, Skeletons, ErrorBanner
│   │   ├── context/        # AuthContext
│   │   ├── pages/          # LoginPage, SignupPage, DashboardPage
│   │   └── styles/         # Swiss/editorial CSS design system
│   └── .env.example
└── docs/
    └── DATABASE_SETUP.md   # Local & Atlas MongoDB setup guide
```

## Setup & Running Locally

### 1. Database Setup
Follow [docs/DATABASE_SETUP.md](./docs/DATABASE_SETUP.md) to run MongoDB locally or via MongoDB Atlas.

### 2. Backend Setup
```bash
cd backend
cp .env.example .env
# Edit .env with your MONGO_URI and JWT_SECRET
npm install
npm run dev
```
The API starts on `http://localhost:5000` (health check at `GET /api/health`).

### 3. Frontend Setup
```bash
cd frontend
cp .env.example .env
npm install
npm run dev
```
The client starts on `http://localhost:5173`.

## API Overview

### Auth (`/api/auth`)
- `POST /api/auth/signup` — Register a new user (`name`, `email`, `password`). Returns `201` with `{ user, token }` and sets an `HttpOnly` cookie.
- `POST /api/auth/login` — Authenticate an existing user (`email`, `password`). Returns `200` with `{ user, token }` and sets an `HttpOnly` cookie.
- `POST /api/auth/logout` — Clears the auth cookie (`200`).
- `GET /api/auth/me` — Returns the authenticated user (`200`) or `401` if unauthenticated.

### Tasks (`/api/tasks`, all protected by JWT)
- `GET /api/tasks` — List tasks owned by the authenticated user. Supports `status` (`all` | `active` | `completed`), `sort` (`created_desc` | `created_asc` | `dueDate_asc` | `dueDate_desc`), and `search`.
- `POST /api/tasks` — Create a task (`title`, optional `description`, optional `dueDate`). Returns `201`.
- `PATCH /api/tasks/:id` — Update `title`, `description`, `dueDate`, or `isCompleted`. Returns `200`, `400` on malformed ObjectId, `404` if not found.
- `DELETE /api/tasks/:id` — Delete a task. Returns `200` only after database deletion (`400` on malformed ID, `404` if not found).

## Verification & Testing Guide

### 1. Auth & Protected Routing
1. Open `http://localhost:5173/dashboard` in an incognito/unauthenticated browser. Verify you are redirected to `/login`.
2. Navigate to `/signup`, create an account, and confirm you land on `/dashboard` with your name/email in the top bar.
3. Reload the page (`F5`): a skeleton loader appears briefly while `GET /api/auth/me` verifies the session, and you remain on `/dashboard`.
4. Click **Sign out** and confirm you are redirected to `/login`.

### 2. CRUD Persistence Across Reloads
1. Create a task with a title, notes, and due date using the **New Task** composer.
2. Reload the page and confirm the task persists from MongoDB.
3. Click the completion checkbox to toggle `isCompleted` (`PATCH /api/tasks/:id`), switch between **All / Active / Completed** tabs, and reload to confirm state persists.
4. Click **Edit** on a task card, modify its title/notes/due date, click **Save**, and reload to confirm.
5. Click **Delete** on a task card and confirm it is removed only after the `200` response.

### 3. Simulated 401 & 500 Error Banners
- **Simulated 401**: In browser DevTools -> Application -> Local Storage (and Cookies), corrupt or delete the token/cookie while on `/dashboard`, then click a task checkbox. The API returns `401`, and the app clears the invalid session and redirects to `/login`.
- **Simulated 500 / Network Error**: Stop the backend server (`Ctrl+C`) while on `/dashboard`, then try creating, toggling, or deleting a task. Confirm the dismissible red error banner appears at the top of the workspace and that a failed delete keeps the task in the list.
