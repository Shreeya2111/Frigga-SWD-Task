# FixTrail

FixTrail is a bug tracker that remembers how past bugs were fixed. When a bug has an error message, FixTrail compares it with bugs that are already solved and shows the closest matches with their root cause and fix.

**The problem:** small teams often solve the same error more than once, because the earlier fix is buried in a chat or in someone's memory. FixTrail makes the root cause and the fix a required part of closing a bug, then brings them back when a similar error appears.

Built with the MERN stack for the Frigga Cloud Software Developer Intern assessment.

![Bug list with counts, filters and bugs in all four statuses](docs/screenshots/bug-list.PNG)

## Features

- **Report a bug** with a title, description, optional error message and severity.
- **Fixed workflow:** Open → Investigating → Fixed → Verified, one step at a time.
- **Required notes:** a bug cannot be marked Fixed without a root cause and a fix note, or Verified without a test note.
- **Similar past bugs:** up to three solved bugs with a similar error message, each with a match percentage, root cause and fix.
- **Filters** by status and severity.
- **Summary** of open bugs, fixed bugs and average fix time.
- **Clear errors:** validation messages appear beside the field they refer to.

### Screenshots

A bug with a similar past bug, matched at 78%:

![Bug detail page showing a similar past bug](docs/screenshots/bug-detail.PNG)

The server refuses to mark a bug Fixed without its notes:

![Validation messages for missing root cause and fix note](docs/screenshots/investigation-report.PNG)

<details>
<summary>More screenshots</summary>

Report form with validation messages:

![Report form](docs/screenshots/report-form.PNG)

A fixed bug waiting for verification:

![Fixed bug asking for a test note](docs/screenshots/fixed-but-verification-needed.PNG)

</details>

## Technologies

| Part | Used |
|---|---|
| Frontend | React 19, React Router 7, Vite 8, plain CSS |
| Backend | Node.js, Express 5 |
| Database | MongoDB with Mongoose 9 |
| Tests | Node's built-in test runner |
| AI development tool | Code0 (CodeZero) VS Code extension, with Claude Code as its AI provider |

## Architecture

```mermaid
flowchart LR
    A[React pages] --> B[api.js]
    B -->|JSON over HTTP| C[Express routes]
    C --> D[Validation middleware]
    D --> E[Controllers]
    E --> F[Mongoose model]
    E --> G[similarity.js]
    F --> H[(MongoDB)]
```

```
client/
  src/
    pages/         BugList, ReportBug, BugDetail
    components/    ErrorMessage, Field, Badge
    utils/         counts, average fix time, dates
    api.js         every call to the backend
    useLoad.js     shared loading and error handling
server/
  src/
    models/        Bug schema and the required-note rules
    controllers/   request logic and the status steps
    routes/        /api/bugs endpoints
    middleware/    request validation and central error handling
    utils/         similarity.js, the similar bug search
    app.js         builds the Express app
    server.js      connects to MongoDB and starts the server
  test/            API and similarity tests
```

`app.js` is separate from `server.js` so that the tests can use the app without a database.

### How the similar bug search works

1. The error message is lowercased. File paths, line numbers and hex values are removed, because they change between two occurrences of the same error.
2. The rest is split into unique words.
3. The words are compared with those of every Fixed or Verified bug using Jaccard similarity: shared words divided by total unique words.
4. The three best matches scoring at least 0.3 are returned.

Example: `TypeError: Cannot read properties of undefined (reading email)` and `TypeError: Cannot read properties of undefined (reading name)` share 7 words out of 9 unique words in total, so the score is 7 / 9 = 0.78.

## Setup

You need Node.js 20.19 or newer and a MongoDB database, either local or a free MongoDB Atlas cluster.

```sh
git clone https://github.com/Shreeya2111/Frigga-SWD-Task.git
cd Frigga-SWD-Task
npm install --prefix server
npm install --prefix client
```

Copy `server/.env.example` to `server/.env` and set your connection string:

```
MONGODB_URI=mongodb://127.0.0.1:27017/fixtrail
PORT=5000
```

If an Atlas address starting with `mongodb+srv://` fails with `querySrv ECONNREFUSED`, turn off "SRV Connection String" in the Atlas connection window and use the `mongodb://` address it gives instead.

## Running the application

Start the backend, then the frontend in a second terminal:

```sh
npm run dev --prefix server    # http://localhost:5000
npm run dev --prefix client    # http://localhost:5173
```

Open http://localhost:5173.

The frontend calls `http://localhost:5000/api` by default. To use another address, copy `client/.env.example` to `client/.env` and change `VITE_API_URL`.

## API

| Method | Path | Does |
|---|---|---|
| POST | `/api/bugs` | Create a bug (`title` and `description` required) |
| GET | `/api/bugs?status=Open&severity=high` | List bugs, newest first; both filters optional |
| GET | `/api/bugs/:id` | Get one bug |
| GET | `/api/bugs/:id/similar` | Up to 3 Fixed or Verified bugs with a similar `errorMessage` |
| PATCH | `/api/bugs/:id` | Update some fields or move to the next status |
| DELETE | `/api/bugs/:id` | Delete a bug |

Errors use one format: `{ "error": "message", "details": { "field": "message" } }`, where `details` appears only for validation errors.

## Testing

```sh
npm test --prefix server
```

The 14 automated tests cover the status rules, required notes, validation, error responses and the similarity calculation. They replace the database with stand-ins, so they run without MongoDB.

Because of that, these workflows were also checked by hand against MongoDB Atlas:

| Check | Result |
|---|---|
| Move a bug through Open, Investigating, Fixed and Verified | Each step saved, and `fixedAt` set automatically |
| Move a bug straight from Open to Fixed | Rejected with a message naming the next status |
| Mark a bug Fixed with blank notes | Rejected, with a message under each field |
| Submit an empty report form | Rejected, with messages under title and description |
| Look up similar bugs | Correct past bug returned with a score of 0.78 |
| Compare the summary with the list | 2 open, 2 fixed and the average fix time all correct |
| Filter by status and severity | Only matching bugs shown, summary unchanged |
| Delete a bug | Asks for confirmation, then removes it |
| Stop the server and refresh | "Cannot reach the server" with a retry button |

## AI development experience with Code0

Code0 was used in a plan-first way. Each feature was requested separately, Code0 wrote a plan, and nothing was built until the plan had been read and approved. Every result was then tested outside Code0.

![A Code0 plan waiting for approval](docs/screenshots/code0-plan.PNG)

### 1. Backend API

- **Request:** the Express and Mongoose API, with a status workflow, required notes, validation and central error handling.
- **How it helped:** it produced the folder structure, the endpoints and the first tests. One test failed at first because it did not cover one of Mongoose's save methods, and Code0 corrected the test.
- **Verified independently:** Code0 had no database to test with. The API was connected to MongoDB Atlas and a bug was taken from Open to Verified, including an attempt to skip a step.
- **Outcome:** a working API with its rules enforced on the server.

### 2. Dependency security

- **How it helped:** Code0 reported that the install had 2 critical vulnerabilities, but it could not identify the affected packages.
- **Verified independently:** `npm audit` traced them to the MongoDB driver used by Mongoose 8. The suggested `npm audit fix --force` was avoided in favour of installing Mongoose 9.13.6 directly.
- **Outcome:** 0 vulnerabilities. The tests still passed and the app reconnected to Atlas after the upgrade.

### 3. Similar bug search

- **Request:** an endpoint using Jaccard similarity, with the cleaning steps, the 0.3 limit and the top three results specified.
- **How it helped:** it wrote the commented utility, the endpoint and 8 more tests. One new test had a wrong expected score, and Code0 corrected the test after confirming the calculation.
- **Verified independently:** two real bugs were compared, and the returned score of 0.7778 matched the hand calculation of 7 / 9.

![Result of the similar bug search on real data](docs/screenshots/similar-bug-test.PNG)

### 4. React frontend

- **Request:** the three pages, with all API calls in one file and loading, empty and error states.
- **How it helped:** it built the pages and confirmed that the production build succeeds.
- **Verified independently:** Code0 could not open a browser, so the pages were tested by hand using the checks listed under Testing.
- **Outcome:** the full workflow can be used from the browser.

## Known limitations

- There is no login. FixTrail is designed to run locally for this assessment, and authentication would be the first addition before public deployment.
- CORS accepts requests from any origin. In production it should be limited to the frontend's address.
- A bug cannot be reopened once its status has moved forward.
- The similarity search compares words, not meaning. Common words such as "of" count towards the score, so short messages can match too easily.
- Every similarity request reads all solved bugs, and the bug list has no pagination. Both would slow down with thousands of bugs.
- Validation messages use the API's field names, such as `rootCause`, instead of the labels on the form.
- Pressing "Reload bug" after an error clears any notes that have not been saved.
- The frontend has no automated tests.
