# GearRig: University Event Equipment Checkout

GearRig is a web application for a university equipment depot. Students request spotlights, speakers, microphones and similar equipment for their events. Depot staff approve each request, pack it, hand it over and check it back in. At any moment the depot can see where every unit is: available, reserved, on loan, damaged or missing.

CS344 Web Engineering, Group Project 2026, NUST SEECS. Idea #30, Event Equipment Checkout.

- **Live website:** https://gearrig.vercel.app
- **Live API status:** https://gearrig-api.onrender.com/health
- **Project report:** [Markdown](docs/report.md), [PDF](docs/GearRig-Project-Report.pdf) or [Word](docs/GearRig-Project-Report.docx)
- **Source code:** https://github.com/HammadCodez/GearRig, branch `main`

The API runs on a free plan that sleeps when nobody uses it. The first request after a quiet period can take about a minute.

![Staff dashboard](docs/img/project/dashboard.png)

## Contents

- [Features](#features)
- [Technology](#technology)
- [Demo accounts](#demo-accounts)
- [Run it locally](#run-it-locally)
- [Run the tests](#run-the-tests)
- [Deployment](#deployment)
- [Project structure](#project-structure)
- [Documentation](#documentation)
- [Team](#team)
- [Project history](#project-history)
- [Known limits](#known-limits)
- [AI assistance and sources](#ai-assistance-and-sources)

## Features

### Students

- Register with a university email address, log in and log out
- Search the catalogue and filter it by category and colour
- Create events and request equipment for them
- Follow every request: status, next step, condition record and history

### Depot staff

- Approve a request, or reject it with a reason
- Pack with a checklist that records the condition of each item. Handover is blocked until everything is packed.
- Record partial or full returns, including damaged and missing units
- Compare the units owned with where they are, and correct the counts with a written note
- Add, edit and retire equipment
- See overdue orders and approved orders that nobody collected

### Added by the group project

Assignment 3 ended when staff confirmed or cancelled an order. The group project added all five extensions named in idea #30: event-linked requests, approval, a packing checklist, return condition and inventory reconciliation. It also added registration, order tracking, equipment management and stronger security.

## Technology

- **Frontend:** React 19, React Router 7, Vite 8
- **Backend:** Node.js, Express 5, Mongoose 9
- **Database:** MongoDB
- **Login:** server-side sessions stored in MongoDB, passwords hashed with bcrypt
- **Tests:** the built-in Node.js test runner
- **Hosting:** Vercel, Render and MongoDB Atlas

## Demo accounts

These accounts are fictional and exist only in the demo data.

- **Student:** `aa.bese24seecs@nust.edu.pk`, password `Student1`, at `/login`
- **Staff:** `tariq.depot@nust.edu.pk`, password `Staff1`, at `/staff/login`

You can also register a new student with any `@nust.edu.pk` address. The [demo guide](docs/demo-guide.md) walks through the complete workflow.

## Run it locally

You need Node.js 22 or newer and MongoDB running on your computer.

1. Clone the repository:

   ```bash
   git clone https://github.com/HammadCodez/GearRig.git
   cd GearRig
   ```

2. Install the packages:

   ```bash
   cd backend
   npm install
   cd ../react-frontend
   npm install
   ```

3. Copy `backend/.env.example` to `backend/.env` and edit it:
   - `MONGODB_URI`: for a MongoDB without a password, use `mongodb://127.0.0.1:27017/gearrig_db`
   - `SESSION_SECRET`: any long random text

4. Add the demo data, in `backend/`:

   ```bash
   node models/seed/seed.js
   ```

5. Start the backend, in `backend/`:

   ```bash
   npm run dev
   ```

6. Start the website in a second terminal, in `react-frontend/`:

   ```bash
   npm run dev
   ```

7. Open http://localhost:5173. Use `localhost`, not `127.0.0.1`, or the login cookie is not sent.

To run everything from one address, run `npm run build` in `react-frontend/`, restart the backend and open http://localhost:5000.

## Run the tests

MongoDB must be running. The backend does not need to be running, and no demo data is needed.

```bash
cd backend
npm test
```

The suite has 84 API tests. Each file starts the app on a free port with its own temporary database, and removes that database afterwards. If MongoDB is not on port 27017, set `TEST_MONGODB_SERVER`, for example `mongodb://127.0.0.1:27117`.

- `login.test.js`, `checkout.test.js`: the Assignment 3 suites
- `account.test.js`: registration, sessions, rate limiting, headers
- `events.test.js`: events, ownership, event-linked checkout, student orders
- `fulfilment.test.js`: approval, rejection, cancellation, packing, handover, returns
- `inventory.test.js`: reconciliation and stock corrections
- `products.test.js`: equipment management

## Deployment

The website runs on Vercel, the API on Render and the data on MongoDB Atlas.

1. **Atlas:** create a cluster, a database user and a network access rule. Copy the connection string and add a database name to it.
2. **Demo data:** put that string in `backend/.env` as `MONGODB_URI` and run the seed script once from your own computer.
3. **Render:** create a Web Service with root directory `backend`, build command `npm ci` and start command `npm start`. Set `NODE_ENV=production`, `MONGODB_URI` and `SESSION_SECRET` (at least 32 random characters).
4. **Vercel:** import the repository with root directory `react-frontend` and set `VITE_API_URL=/api`.

`react-frontend/vercel.json` forwards `/api` to Render. The browser then sees one website, so the login cookie works. If the Render address changes, change it there too.

`render.yaml` is an alternative that runs the API and the website together as one Render service. It has not been tried on Render.

## Project structure

- `backend/app.js`: the Express app. `backend/server.js` connects to the database and starts it.
- `backend/routes/`: HTTP only. It reads the request and sends the response.
- `backend/services/`: business rules
- `backend/models/`: Mongoose schemas and the seed script
- `backend/middleware/`: login and role checks, rate limits, error handler
- `react-frontend/src/pages/`: one component per page
- `react-frontend/src/components/`: shared parts of pages
- `react-frontend/src/services/`: all API calls
- `test/`: API tests
- `docs/`: report and design documents

## Documentation

### Group project

- [Project report](docs/report.md), also as [PDF](docs/GearRig-Project-Report.pdf) and [Word](docs/GearRig-Project-Report.docx)
- [Team roles and contributions](docs/contributions.md)
- [Demo guide](docs/demo-guide.md)
- [Design note and business rules](docs/design-note.md)

### Individual assignments

These describe earlier versions of the application.

- [WDLC stages](docs/wdlc.md)
- [Wireframes](docs/wireframe.md)
- [Responsive design](docs/responsive-design.md)
- [User flow of Assignment 3](docs/userflow.md)

## Team

- **Zainab Mobin:** events, requests and approval. Author of the original GearRig application.
- **Muhammad Hammad Butt:** packing, returns and inventory reconciliation
- **Haroon Abid:** accounts, security, equipment management and deployment

These are areas of responsibility. [Team roles and contributions](docs/contributions.md) explains them and shows who committed what.

## Project history

- **Assignment 1:** static prototype with data in `localStorage` ([branch `assignment1`](https://github.com/ZainabMobin/WE_Assign1/tree/assignment1) of the original repository)
- **Assignment 2:** PHP and MySQL ([branch `assignment2`](https://github.com/ZainabMobin/WE_Assign1/tree/assignment2))
- **Assignment 3:** React, Express and MongoDB, with login, checkout and a staff dashboard ([branch `assignment3`](https://github.com/ZainabMobin/WE_Assign1/tree/assignment3)). Its commits are also in this repository.
- **Group project:** the complete lending cycle (branch `main` of this repository)

## Known limits

- Email addresses are not verified by a message.
- Availability is counted for today, not per date.
- New equipment uses a standard picture, because there is no image upload.

The [report](docs/report.md#13-limits-and-future-work) discusses these and other limits.

## AI assistance and sources

- [Claude Code](https://claude.com/claude-code) was used in the group project to plan, write and test code, and to draft the documentation.
- [Thaura.ai](https://thaura.ai/) and [Gemini](https://gemini.google.com/) were used in the assignments for debugging and for comparing schema designs.
- [Stack Overflow](https://stackoverflow.com/questions/74913209/how-to-bring-circles-to-a-vertical-line-in-css-for-vertical-timeline) was used for specific issues.
- [Google Fonts](https://fonts.google.com/) provides the typefaces.
- [Pinterest](https://www.pinterest.com/) is the source of the product images.
