# GearRig: Project Report

CS344 Web Engineering, group project 2026, NUST SEECS

Idea #30, Event Equipment Checkout. Team: Muhammad Hammad Butt (501399), Zainab Mobin, Haroon Abid.

- Live website: https://gearrig.vercel.app
- Source code: https://github.com/HammadCodez/GearRig, branch `main`

## 1. Problem and users

The university depot lends spotlights, speakers, microphones and similar equipment for events. Bookings used to be made by email and written on a paper sheet. The design note of the first assignment names three failures:

- The sheet is updated late, so a student arrives and finds an empty shelf.
- Equipment comes back broken, and nobody recorded its condition when it left.
- Equipment disappears, and nobody can say who had it.

There are two kinds of users:

- **Students** organise events and borrow equipment for them.
- **Depot staff** approve requests, prepare and hand over equipment, take it back and look after the stock.

Assignment 3 already had a catalogue, a cart, checkout, login and a simple staff dashboard. It stopped at "confirmed". There were no returns, no condition records and no way to find lost units. The group project completes that cycle and keeps the original problem.

## 2. Requirements

### Functional

1. A student registers with a university email and logs in.
2. A student creates events and requests equipment for one of them.
3. Requesting equipment reserves the stock immediately.
4. Staff approve a request, or reject it with a reason.
5. Staff record the condition of each item before handover.
6. Staff record partial and full returns, with condition and notes.
7. Staff see where every unit is, and correct the counts with a written reason.
8. Staff add, edit and retire equipment.
9. A student follows each request and its history.

### Non-functional

- Stock must stay correct when several people act at the same time.
- Access rules are enforced on the server.
- Pages work at 375, 768 and 1440 pixels wide.
- Pages follow WCAG 2.1 level A and AA rules, as far as automated checks can show.

### Business rules

- The return date is between today and four months ahead, and not before the event.
- Only equipment still in the depot can be cancelled. After handover it must be returned.
- Students cannot cancel online. They ask at the counter.
- An approved order that is not collected within three days is flagged, and staff decide.
- Damaged, broken and missing units need a note and never return to available stock.

## 3. User flows

```mermaid
flowchart TD
    A[Student browses the catalogue] --> B[Adds equipment to the cart]
    B --> C[Chooses an event and a return date]
    C --> D{Enough stock?}
    D -- No --> B
    D -- Yes --> E[Request is pending, stock is reserved]
    E --> F{Staff decision}
    F -- Reject with reason --> G[Stock is restored]
    F -- Approve --> H[Staff pack and record condition]
    H --> I[Handover]
    I --> J[Staff record a return]
    J --> K{Anything still out?}
    K -- Yes --> J
    K -- No --> L[Order is closed]
```

![Cart with event and return date](img/project/cart.png)

![My orders, as the student sees it](img/project/my-orders.png)

## 4. Architecture and data flow

GearRig is a client-server application with three parts: a React client, an Express REST API and a MongoDB database.

```mermaid
flowchart LR
    subgraph Browser
        P[Pages and components] --> S[services: apiClient]
    end
    S -- "JSON over HTTP, session cookie" --> M
    subgraph Express
        M[Security headers, CORS, session] --> R[Routes and role checks]
        R --> V[Services: business rules]
        V --> O[Mongoose models]
    end
    O --> D[(MongoDB)]
    M -. "session store" .-> D
```

Each layer has one job. A route reads the request and chooses the status code. A service holds the rule and knows nothing about HTTP except the status of the error it throws. A model describes the data. This let us test the rules through the API without a browser, and change screens without touching the rules.

The following diagram traces one feature, recording a return.

```mermaid
sequenceDiagram
    participant B as ReturnForm
    participant R as staffRoutes
    participant F as fulfilmentService
    participant D as MongoDB
    B->>R: POST /staff/orders/:id/returns with version and lines
    R->>R: requireStaff (401 or 403)
    R->>F: recordReturn
    F->>F: check quantity, condition, notes (400)
    F->>D: read order
    F->>F: compare with units still out (409)
    F->>D: update order only if the version is unchanged
    alt version changed
        D-->>F: no match
        F-->>B: 409, the screen reloads the order
    else version matches
        F->>D: add units to available, damaged or missing
        F-->>B: 201 with the updated order
    end
```

### Deployment

The website is on Vercel, the API on Render and the database on MongoDB Atlas.

```mermaid
flowchart LR
    B[Browser] -- "pages" --> V[Vercel: React website]
    B -- "/api requests" --> V
    V -- "forwards /api" --> R[Render: Express API]
    R --> A[(MongoDB Atlas)]
```

Vercel forwards every address under `/api` to Render. To the browser, the website and the API are therefore one site. This matters for login: the session cookie is `SameSite=Lax`, and browsers do not send such a cookie with background requests to a different site.

## 5. Course concepts in practice

### HTTP and REST

The API uses nouns for resources and HTTP methods for actions. Status codes carry meaning, so the client can react without reading text:

- `200` success, `201` something was created
- `400` the input is invalid
- `401` nobody is logged in, `403` logged in but not allowed
- `404` it does not exist, or it belongs to someone else
- `409` the request is valid, but the current state does not allow it
- `429` too many attempts

The difference between 400 and 409 is useful in the interface. After a 409 the staff page reloads the order, because the screen was out of date.

### Asynchronous calls

All requests go through one function, `apiRequest` in `react-frontend/src/services/apiClient.js`. It uses `fetch` with `async` and `await`, and always returns the same shape. Every page can therefore show loading, empty, error and success states in the same way, without reloading.

### Component state in React

Each page keeps its own data in `useState` and loads it in `useEffect`. The cart and the logged-in user are shared by several pages, so they live in `App.jsx`. The cart is also saved in `localStorage`, so a refresh does not empty it.

### Sessions

HTTP does not remember who made the last request. After login the server creates a session in MongoDB and sends the browser a cookie with a signed session ID. We chose sessions over JWT because logout then really ends access on the server. The tests check this.

### Validation

HTML attributes give quick feedback in the browser. The server checks everything again, because a request can be sent without our website.

## 6. API

All paths return JSON with `ok`, and `error` on failure.

### Public

- `GET /product`: equipment that can be borrowed
- `GET /health`: server and database status
- `POST /user/register`, `POST /user/login`, `POST /staff/login`
- `GET /user/me`: the current user, or `null`
- `POST /user/logout`

### Students

- `GET /event`, `POST /event`, `PUT /event/:id`, `DELETE /event/:id`: own events
- `POST /checkout`: `{ items, return_date, event_id }`
- `GET /user/orders`: own orders

### Staff

- `GET /staff/orders`, `GET /staff/orders/:id`
- `PATCH /staff/orders/:id/approve`, `/reject`, `/cancel`, `/handover`
- `PATCH /staff/orders/:id/items/:itemId/pack`
- `POST /staff/orders/:id/returns`: `{ version, lines }`
- `GET /staff/inventory`, `GET /staff/inventory/adjustments`
- `POST /staff/inventory/:prodId/adjustments`: `{ action, quantity, note }`
- `POST /staff/products`, `PUT /staff/products/:prodId`

## 7. Data model

```mermaid
erDiagram
    USER ||--o{ EVENT : organises
    USER ||--o{ BORROW_ORDER : requests
    EVENT ||--o{ BORROW_ORDER : "needs equipment"
    BORROW_ORDER ||--|{ BORROW_ITEM : contains
    BORROW_ORDER ||--o{ HISTORY : records
    BORROW_ITEM ||--o{ RETURN_LOG : "comes back as"
    PRODUCT ||--o{ BORROW_ITEM : "is lent as"
    PRODUCT ||--o{ STOCK_ADJUSTMENT : "is corrected by"
    USER {
        string name
        string email
        string password_hash
        string role
    }
    EVENT {
        string name
        string venue
        date event_date
    }
    BORROW_ORDER {
        string order_number
        string status
        date due_date
        string status_reason
    }
    BORROW_ITEM {
        int qty_borrowed
        bool packed
        string condition_out_rating
    }
    RETURN_LOG {
        int qty_returned
        string condition_in_rating
        string condition_in_notes
    }
    HISTORY {
        string action
        date at
        string note
    }
    PRODUCT {
        int prod_id
        int total_stock
        int amount_stock
        int damaged_stock
        int missing_stock
        bool is_active
    }
    STOCK_ADJUSTMENT {
        string action
        int quantity
        string note
    }
```

Items, return logs and history are embedded inside the order. They are always read with the order and never without it, and MongoDB updates one document atomically. Users, products and events are separate collections, because many orders refer to them.

An order moves through these statuses:

```mermaid
stateDiagram-v2
    [*] --> PENDING
    PENDING --> APPROVED: approve
    PENDING --> REJECTED: reject
    PENDING --> CANCELLED: cancel
    APPROVED --> CANCELLED: cancel
    APPROVED --> CONFIRMED: hand over
    CONFIRMED --> PARTIALLY_RETURNED: some units back
    CONFIRMED --> RETURNED: all units settled
    PARTIALLY_RETURNED --> RETURNED: last units settled
    RETURNED --> [*]
    REJECTED --> [*]
    CANCELLED --> [*]
```

`CONFIRMED` keeps its name from Assignment 3 and means "handed over".

## 8. Keeping stock correct

This is the hardest part of the system. Every unit is in exactly one place:

**owned = available + reserved + on loan + damaged + missing**

"Reserved" and "on loan" are calculated from the open orders. The other counts are stored. The stock page compares both sides and shows any difference.

![Stock reconciliation](img/project/stock.png)

Three techniques protect the counts when people act at the same time:

1. **Conditional update.** Checkout subtracts stock only where `amount_stock` is still large enough. The check and the change are one database operation, so two students cannot both get the last unit.
2. **Status in the filter.** Cancelling updates the order only if it is still `PENDING` or `APPROVED`. Of five simultaneous requests one matches, and only that one puts the stock back.
3. **Optimistic locking.** Two equal partial returns are both valid, so the status cannot reveal a double click. The return request therefore carries the version of the order that was on screen. If the order has changed since, the server answers 409.

![Recording a return](img/project/returns.png)

## 9. Security

- Passwords are stored as bcrypt hashes and never returned by the API.
- The session cookie is `HttpOnly`, `SameSite=Lax`, and `Secure` in production.
- The session ID changes at login, which prevents session fixation.
- The user and role always come from the session. A registration that asks for the staff role still creates a student.
- Another student's event answers 404, so its existence is not revealed.
- Input types are checked, so an object such as `{ "$gt": "" }` cannot be used as a query.
- After ten failed logins for one account from one address, the server answers 429 for up to 15 minutes.
- Helmet sets security headers, and CORS allows only the known website.
- Secrets are in environment variables. In production the server refuses to start without a strong session secret.

## 10. Accessibility and responsive design

- Every input has a label, messages use `role="alert"` or `role="status"`, and focus is visible.
- Status is always written as text, not shown by colour alone.
- The stock table turns into labelled cards on a phone.

We tested eleven page states with axe-core against the WCAG 2.0 and 2.1 A and AA rules. The first run found two problems on the catalogue: green text with a contrast of 3.29 instead of 4.5, and a button whose spoken name did not include its visible text. After the fixes there were no violations. Automated tools find only part of all accessibility problems, and we did not test with a screen reader.

![Stock page on a phone](img/project/phone-stock.png)

## 11. Tests

The suite has 84 API tests in seven files and all pass. They run against the real Express app and a real MongoDB. Each file has its own temporary database. We chose cases by partitions, for example a return quantity below, equal to and above what is still out.

Important cases:

- Every staff route gives 401 when logged out and 403 to a student.
- Five simultaneous cancellations restore the stock once.
- Three simultaneous identical returns are applied once.
- Three students who want 6 of 10 units: one succeeds and two get 409.
- A return above the remaining quantity changes nothing.
- The reconciliation still balances after partial, damaged and missing returns.

We also ran the complete journey in Chrome with an automated script: registering, creating an event, requesting, approving, packing, handing over, returning and adding equipment. This mattered, because in Assignment 3 the API tests passed while the student login page called a wrong address.

The deployed website was checked in Chrome as well: the catalogue, both logins, refreshing a page, creating and deleting an event, access rules, the stock page and five pages at phone width. The full journey from request to return was run on a local copy only, because orders stay on record permanently.

## 12. Evaluation

What works well:

- The three original failures are answered. Stock changes at the moment of the request, condition is recorded in both directions, and every unit has a place and a name attached.
- The rules are in one layer, so each is written and tested once.

Trade-offs we made:

- **Sessions instead of JWT:** one database read per request, but logout is immediate.
- **Reserving at request time instead of approval:** students see honest availability, but an ignored request holds stock until staff act.
- **Flagging uncollected orders instead of cancelling them automatically:** staff keep control, but must look at the dashboard.

## 13. Limits and future work

- The email address is not verified by a message, so a student could register with another student's address.
- The order and the product counts are updated in two steps. If the server stops between them, the stock page shows the difference and staff correct it. A MongoDB transaction would remove this gap, but it needs a replica set.
- Availability is counted for today and not per date, so equipment cannot be booked for two events that do not overlap.
- There are no email reminders, and new equipment has no picture upload.
- The API runs on a free plan that sleeps after 15 minutes without visitors, so the first request can take about a minute.
- The rate limits count failed attempts in the memory of one server. They reset when it restarts, and behind the Vercel proxy several visitors may be counted as one address.
- We did no user testing with real depot staff.

## 14. Roles and contributions

The starting point, Assignment 3, was designed and built by Zainab Mobin. That includes the catalogue, cart, checkout with stock deduction, both login pages, the first staff dashboard, the data model of orders and return logs, and the visual design.

The group project is divided into three areas. The responsible member explains the area in the viva and handles changes to it. Every member is expected to understand the whole system.

- **Zainab Mobin:** events, event-linked requests, approval and rejection, student order tracking
- **Muhammad Hammad Butt:** packing checklist, handover, returns, cancellation and inventory reconciliation
- **Haroon Abid:** accounts, sessions and security, equipment management, deployment

The code of the group phase was prepared with Claude Code in a session shared by the team, run by Muhammad Hammad Butt. Each member then committed their own area from their own account. The file `docs/contributions.md` lists the files, tests and report sections of each area, and the commits.

## 15. AI assistance and sources

- Claude Code was used in the group project to plan, write and test code, and to draft this report. Each member is responsible for understanding the result.
- Thaura.ai and Gemini were used in the individual assignments for debugging and for comparing schema designs.
- Libraries: React, React Router, Vite, Express, Mongoose, express-session, connect-mongo, bcryptjs, helmet, express-rate-limit, cors, dotenv.
- Fonts are from Google Fonts. Product images are from Pinterest.
