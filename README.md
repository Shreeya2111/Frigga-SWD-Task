# FixTrail

## Running the backend

Needs Node 20.19 or newer and a MongoDB database.

```sh
cd server
npm install
cp .env.example .env   # then set MONGODB_URI
npm run dev            # http://localhost:5000
npm test               # no database needed
```

| Method | Path | Does |
|---|---|---|
| POST | `/api/bugs` | Create a bug (`title` and `description` required) |
| GET | `/api/bugs?status=Open&severity=high` | List bugs, newest first; both filters optional |
| GET | `/api/bugs/:id` | Get one bug |
| GET | `/api/bugs/:id/similar` | Up to 3 Fixed or Verified bugs with a similar `errorMessage` (score 0.3 or higher) |
| PATCH | `/api/bugs/:id` | Update some fields |
| DELETE | `/api/bugs/:id` | Delete a bug |

Status moves one step at a time: Open → Investigating → Fixed → Verified.
Fixed requires `rootCause` and `fixNote`; Verified also requires `testNote`.

## Running the frontend

Needs Node 20.19 or newer. Start the backend first, then in a second terminal:

```sh
cd client
npm install
npm run dev            # http://localhost:5173
```

The app calls `http://localhost:5000/api`. To use another address, copy `.env.example` to `.env`, set `VITE_API_URL`, and restart. `npm run build` writes the production files to `client/dist`.

## Known limitations

- There is no login yet. FixTrail is designed to run locally for this assessment, and authentication would be the first addition before public deployment.
- CORS accepts requests from any origin, which should be restricted to the frontend's address in production.
- A bug cannot be reopened once its status has moved forward.
