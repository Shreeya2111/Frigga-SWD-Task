# FixTrail

## Running the backend

Needs Node 18.11 or newer and a MongoDB database.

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
| PATCH | `/api/bugs/:id` | Update some fields |
| DELETE | `/api/bugs/:id` | Delete a bug |

Status moves one step at a time: Open → Investigating → Fixed → Verified.
Fixed requires `rootCause` and `fixNote`; Verified also requires `testNote`.

There is no login, and any website can call the API, so do not host it publicly as it is.
