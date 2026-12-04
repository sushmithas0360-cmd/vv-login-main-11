# VV Login

VV Login is a TypeScript application with a React frontend, an Express API running on Bun, and MongoDB accessed through Mongoose.

## Project structure

```text
vv-login-main/
├── backend/                 # Express API, MongoDB model, and backend scripts
│   ├── models/User.ts
│   ├── routes/auth.ts
│   └── server.ts
├── frontend/                # React + Vite application
│   └── src/
├── shared/types.ts          # API request and response types
├── .env.example             # Local configuration template
└── package.json             # Root convenience scripts
```

## Technologies

- **React and Vite** render and bundle the login, signup, and dashboard screens.
- **TypeScript** checks the frontend, backend, and shared API contracts.
- **Bun** runs the backend and manages packages.
- **Express** exposes `POST /api/signup`, `POST /api/login`, and `PUT /api/profile`.
- **Mongoose and MongoDB Atlas** persist users in the `users` collection.
- **Bun.password** hashes passwords before storage and verifies them at login.

## Setup

1. Install Bun and create an Atlas database.
2. Copy `.env.example` to `.env` in the project root and set `MONGODB_URI`.
3. Install each module's dependencies:

   ```sh
   cd backend
   bun install
   cd ../frontend
   bun install
   ```

4. In one terminal, start the API from the project root:

   ```sh
   bun run dev:backend
   ```

5. In another terminal, start the frontend:

   ```sh
   bun run dev:frontend
   ```

   Open the Vite URL shown in the terminal (normally `http://localhost:5173`). Vite proxies `/api` requests to the backend at `http://localhost:3000`.

The backend reads `../.env` when run from its own folder. `PORT` defaults to `3000`. To deploy frontend and backend on different origins, set `VITE_API_BASE_URL` for the frontend build and set `CORS_ORIGIN` on the backend to the frontend origin (or a comma-separated list of allowed origins). For a non-default backend port during local development, set `API_PROXY_TARGET` in `frontend/.env`.

## Commands

Run these from the project root:

| Command | Purpose |
|---|---|
| `bun run dev:backend` | Start the API with watch mode |
| `bun run dev:frontend` | Start the Vite development server |
| `bun run typecheck` | Type-check backend and frontend |
| `bun run test` | Run backend profile-update tests |
| `bun run build` | Type-check and build the frontend |

Each module can also be run from its own folder with `bun run dev`, `bun run typecheck`, and (for the frontend) `bun run build`.

## Preserved behavior

- Signup requires a name, email, department, and password of at least six characters.
- Email addresses are normalized and unique. Passwords are stored only as hashes.
- Login returns public user details without the password hash.
- Successful login stores the public user in browser local storage and opens the dashboard.
- The dashboard profile menu provides edit-profile and logout actions.
- Profile updates verify the current password and can change name, email, department, optional unique USN, and password.
- The dashboard displays the saved profile; logout clears the stored user.

The login flow remains client-side, as in the original app; the dashboard is not protected by a server-side session.
