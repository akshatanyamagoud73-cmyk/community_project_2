# Public Waste Collection Monitoring System

CleanTrack is a local full-stack application for reporting uncollected public waste and following the municipal response. Citizens can submit a photo and map location, track report progress, and browse community reports. Administrators can review reports, respond, update statuses, and remove duplicate or inappropriate entries.

The app uses React, Vite, Express, and a local SQLite database. It does not need Firebase, a paid service, or a hosted database.

## Features

- Citizen registration and sign-in with bcrypt password hashing and JWT sessions.
- Separate administrator role; public registration can create citizen accounts only.
- Complaint form with title, description, category, photo, address, and coordinates.
- Optional browser voice dictation for the report description; users can review and edit the recognized text before submitting.
- Browser GPS capture with a clickable map as a manual location option.
- Private citizen report lists and detail views, with a progress timeline.
- Public community map with report markers, photos, descriptions, addresses, and current statuses. Reporter names and contact details are not exposed on the public map.
- Admin dashboard with totals, search, status filter, citizen list, response editor, status updates, and confirmed deletion.
- Light/dark theme saved in the browser.
- SQLite tables and indexes are created automatically when the backend starts.

## Technology

- Frontend: React 18, Vite, JavaScript, HTML, CSS, React Router, Axios, Leaflet, React Leaflet.
- Backend: Node.js 22 or newer, Express, Multer, bcrypt, JSON Web Tokens.
- Database: SQLite using `better-sqlite3`.
- Map tiles: OpenStreetMap.

## Folder structure

```text
public-waste-monitor/
├── backend/
│   ├── config/database.js
│   ├── middleware/          # Authentication and image uploads
│   ├── routes/              # Authentication, complaint, and admin APIs
│   ├── scripts/             # Create-admin and local smoke check
│   ├── uploads/             # Uploaded photos (created/persisted locally)
│   ├── database/            # SQLite database (created on first start)
│   ├── server.js
│   ├── package.json
│   └── .env.example
├── frontend/
│   ├── src/components/
│   ├── src/context/
│   ├── src/pages/
│   ├── src/services/api.js
│   ├── src/App.jsx
│   ├── src/index.css
│   └── package.json
└── README.md
```

## Setup on Windows

Install Node.js 22 LTS or newer. Open the project folder in VS Code, then open two integrated terminals. In PowerShell, use `npm.cmd` if the `npm` command is blocked by the local script execution policy.

For one-click startup on Windows, double-click `Run CleanTrack.bat` in the project folder. It installs packages when needed, creates a local backend secret if `backend/.env` is missing, starts the API and website, and opens the browser. Keep the two CleanTrack console windows open while using the app.

### Terminal 1: backend

```powershell
cd backend
Copy-Item .env.example .env
```

Open `backend/.env` and replace `JWT_SECRET` with a random value of at least 32 characters. Generate one with:

```powershell
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
```

Then install and start the API:

```powershell
npm.cmd install
npm.cmd run dev
```

If a recent npm version says the bcrypt or SQLite install scripts were blocked, approve these two required packages and rebuild them once:

```powershell
npm.cmd install-scripts approve bcrypt better-sqlite3
npm.cmd rebuild bcrypt better-sqlite3
```

The backend runs at `http://localhost:5000`. It creates `backend/database/waste-monitor.db` automatically and saves photos in `backend/uploads/`.

### Terminal 2: frontend

```powershell
cd frontend
Copy-Item .env.example .env
npm.cmd install
npm.cmd run dev
```

Open the Vite address shown in the terminal, normally `http://localhost:5173`. The frontend `.env` value `VITE_API_URL=http://localhost:5000/api` connects it to the backend.

If you change the backend port, update `PORT` in `backend/.env` and `VITE_API_URL` in `frontend/.env` to match. The backend `FRONTEND_ORIGIN` must match the Vite address.

## Create the first administrator

Administrator accounts are created locally from the backend folder. They cannot be made through citizen registration.

```powershell
cd backend
npm.cmd run admin:create
```

Enter the administrator’s name, email, phone, and a password with at least 12 characters. The password is hashed before it is stored. Then sign in through the normal login page; the app opens the administrator dashboard for that account.

## Running the local smoke check

With the backend running, open another terminal in `backend` and run:

```powershell
npm.cmd run smoke:test
```

To test a backend running on a different port:

```powershell
npm.cmd run smoke:test -- http://127.0.0.1:5055/api
```

The smoke check creates temporary users and a report/photo, checks the citizen and admin flows, and deletes its temporary data afterward.

## Manual browser checks

Open `http://localhost:5173` and use the browser’s responsive device toolbar at about 1280 px, 768 px, and 390 px wide. Check the home page, report form, tracking list, community map, and admin cards for horizontal scrolling or controls that are hard to reach. Try the theme button on at least two routes and reload to confirm the choice is saved. On the report form, test both the GPS button (after granting localhost location permission) and the map-click fallback.

## Database and uploads

The backend creates two tables:

- `users`: name, email, phone, bcrypt password hash, role, and creation time.
- `complaints`: owner, report fields, image filename, latitude/longitude, address, status, admin response, and timestamps.

Foreign keys, unique email addresses, field length checks, allowed roles, coordinate ranges, categories, and statuses are enforced in SQLite and the API. The first report status is `Submitted`. Dashboard pending totals include both `Submitted` and `Pending` reports.

Photos must be JPG, PNG, or WebP and no larger than 5 MB. The API serves them from `/uploads/...`. Complaint locations and details appear on the community map; report photos can also be viewed there. Do not upload an image or description containing private information.

The database and uploaded files are ignored by Git so local citizen details and photos are not committed. Back up the `backend/database` and `backend/uploads` folders if you need to keep local demonstration data.

## API overview

All API routes use the base URL in `VITE_API_URL`.

| Method | Endpoint | Access | Purpose |
| --- | --- | --- | --- |
| `POST` | `/auth/register` | Public | Create a citizen account |
| `POST` | `/auth/login` | Public | Sign in as a citizen or admin |
| `GET` | `/auth/me` | Signed in | Read the current account |
| `POST` | `/complaints` | Citizen | Submit a complaint (`multipart/form-data`, photo field `image`) |
| `GET` | `/complaints` | Signed in | List the citizen’s reports; admins can list all |
| `GET` | `/complaints/map` | Public | Read map-safe complaint details |
| `GET` | `/complaints/:id` | Owner or admin | Read one complaint |
| `PUT` | `/complaints/:id` | Owner or admin | Edit an allowed report’s details |
| `DELETE` | `/complaints/:id` | Owner or admin | Delete an allowed report |
| `GET` | `/admin/dashboard` | Admin | Read report and citizen counts |
| `GET` | `/admin/complaints` | Admin | Search/filter all reports |
| `PUT` | `/admin/complaints/:id/status` | Admin | Update status and response |
| `GET` | `/admin/users` | Admin | List registered citizens |

Private routes use `Authorization: Bearer <token>`. Citizen report edits/deletes are limited to their own `Submitted` or `Pending` complaints. Admin status values are `Submitted`, `Pending`, `In Progress`, `Resolved`, and `Rejected`.

## Troubleshooting

- **PowerShell says `npm.ps1` cannot run:** use `npm.cmd install` and `npm.cmd run dev` as shown above.
- **Backend stops because `JWT_SECRET` is missing or too short:** set a random 32+ character value in `backend/.env` and restart it.
- **Frontend cannot reach the API:** confirm the backend terminal says it is listening, check `VITE_API_URL`, and restart Vite after changing the frontend `.env`.
- **CORS error:** make `FRONTEND_ORIGIN` match the exact Vite origin, including the port.
- **GPS is unavailable:** allow location for localhost in the browser or click the map to choose a point manually.
- **Map tiles are blank:** the map needs access to OpenStreetMap tile servers; the rest of the local app still runs without map tiles.
- **Port is already in use:** stop the other process or change `PORT` and update the frontend API URL.
- **Image rejected:** use a JPG, PNG, or WebP file under 5 MB.

## Verification performed

The frontend production build completed, and the backend smoke check exercised account registration/login, authenticated sessions, image upload and serving, citizen complaint access, map records, administrator access, user listing, status/response updates, and report deletion. It also verified that citizens cannot open admin endpoints or another citizen’s complaint.
