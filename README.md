# GearRig : Event Equipment Checkout for University


<div style="display: flex; justify-content: center">
<!-- 
[![HTML](https://img.shields.io/badge/HTML-%23E34F26.svg?logo=html5&logoColor=white)](#)
[![JavaScript](https://img.shields.io/badge/JavaScript-F7DF1E?logo=javascript&logoColor=000)](#)
[![JSON](https://img.shields.io/badge/JSON-000?logo=json&logoColor=fff)](#)
[![CSS](https://img.shields.io/badge/CSS-639?logo=css&logoColor=fff)](#) -->

[![MongoDB](https://img.shields.io/badge/MongoDB-%234ea94b.svg?logo=mongodb&logoColor=white)](#)
[![Express.js](https://img.shields.io/badge/Express.js-%23404d59.svg?logo=express&logoColor=%2361DAFB)](#)
[![React](https://img.shields.io/badge/React-%2320232a.svg?logo=react&logoColor=%2361DAFB)](#)
[![Node.test](https://img.shields.io/badge/Node.test-6DA55F?logo=node.js&logoColor=white)](#)
[![Draw.io](https://img.shields.io/badge/draw.io-%23F08705.svg?logo=diagramsdotnet&logoColor=white)](#)
[![Postman](https://img.shields.io/badge/Postman-FF6C37?logo=postman&logoColor=white)](#)

</div>

A modular, responsive web prototype designed for university event equipment depots. Eliminates stale inventory data, gives item accountability tracking and enforces institutional identification.

## Setup & Running Instructions

### Quick Start (Local Execution)
1. Clone or Download this repository to your local machine.
2. In case of custom assets, ensure folder structure matches the project layout (`./assets/img/`) and relevant naming scheme.

3. Setup backend 

```bash
cd backend
npm install
```

4. Sign in to MongoDB Shell, configure user credentials:
```bash
mongosh
use gearrig_db;
db.createUser(
    { 
        user: "gearrig_a3", 
        pwd: "********", 
        roles: [{ 
            role: "readWrite", 
            db: "gearrig_db"
        }]
    }
)
```

5. Create the database with the given seed in MongoDB:

```bash
cd backend
node models/seed/seed.js
```

6. Start express server:

```bash
cd backend
npm run dev
```

7. Start react frontend, view it on [`http://127.0.0.1:5173/`](http://127.0.0.1:5173/)

```bash
cd react-frontend
npm run dev
```

7. Run test suites
```bash
node --test tests/login.test.js 
```


## Project Directory Overview

```
.
├── backend
|   ....
├── docs
│   ├── design-note.md
│   ├── img
│   ├── responsive-design.md
│   ├── wdlc.md
│   └── wireframe.md
├── react-frontend
│   ├── index.html
│   ├── package.json
│   ├── package-lock.json
│   ├── public
│   ├── src
│   │   ├── App.jsx
│   │   ├── assets
│   │   │   ├── fonts
│   │   │   └── img
│   │   ├── components
│   │   ├── main.jsx
│   │   ├── pages
│   │   │   ├── Cart.jsx
│   │   │   ├── Catalogue.jsx
│   │   │   ├── Home.jsx
│   │   │   └── Login.jsx
│   │   └── style.css
│   └── vite.config.js
├── README.md
└── test
    ├── checkout.test.js
    └── login.test.js
```

#### Documentation:
- All md files serve as documentation, present in the `/docs` folder. 

#### Backend `/backend`:


#### Frontend `/react-frontend`:
- `/assets` contains project images and fonts.
- Shared css and js files are used among all three html pages.  

#### Test:
- `/test` contians test suited for backend endpoints with partition strategy mentioned


## Documentation & Links

### Assigned Idea & Core Rules

* **Assigned Idea:** University Equipment Checkout & Depot Logistics (`GearRig`).
* **Enforced Business Rules:** See **[System Design Note & Business Rules](./docs/design-note.md)**.

### Development of solution

* **[ERD](./docs/img/erd.png)**: Database schema and ERD
* **[Order State](./docs/img/order-state.png)**: FSM for order state changes

* **[Design Notes & Problem Analysis](./docs/design-note.md)**: Scenario description, pain points and subsequent requirement ellicitation.
* **[Wireframe Blueprint](./docs/wireframe.md)**: Layout architecture and UI wireframe flows for landing catalogue and cart pages.
* **[WDLC Documentation Stages](./docs/wdlc.md)**:  Complete lifecycle documentation from Information Gathering to System Design.
* **[User Flow](./docs/userflow.md)**: documented steps for application usage for the role 'borrower' and 'staff'.

## Assignment 3 deliverables:
### Requirements

1.	Responsive App & Clear States: adapts to desktop, tablet and phone screens using shared layout pieces. It shows loading indicators, empty messages, confirmations, and error notices without refreshing the page.
2. Added Role/User based operations: The role of `staff` was already included in the problem solution devised during requirements analysis phase of WDLC (introduced in assignment1). Now Staff based operations are included such as separate login, dahsboard with actions etc.  
3.	REST API & Database: Backend exposes structured data routes backed by a database with sample/seed records, validation, and status responses for valid/failed requests.
4.	Logins, Permissions & Secrets: Accounts use encrypted passwords, server-side checks, separate borrower and staff sign-in paths, role-based access to management views, and environment variables via .env so credentials stay out of GitHub.
5.	Filtering, Staff Queue & Tests: Users can search and filter equipment with live badges, while staff get a new dashboard to review due dates and confirm or cancel orders, backed by tests for both allowed and blocked actions.
6.	Setup & Project History: Local run steps and the progression across Assignments 1, 2 and 3 are already recorded in the README.


### Technical Implementation 


## AI Assistance, Assets and help citation

- [Thaura.ai](https://thaura.ai/), [Gemini](https://gemini.google.com/) used for debugging and evaluating tradeoffs in modelling the schema.
- [StackOverflow](https://stackoverflow.com/questions/74913209/how-to-bring-circles-to-a-vertical-line-in-css-for-vertical-timeline) referred to occasionally for specific issues
- [GoogleFonts](https://fonts.google.com/) for custom typefaces
- [Pinterest](https://www.pinterest.com/) for product images