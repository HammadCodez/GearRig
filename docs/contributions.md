# Team Roles and Contributions

GearRig, CS344 Web Engineering group project 2026, NUST SEECS.

This document has two parts. The first divides the project into three areas, with one responsible member each. The second shows what the Git history records.

## 1. Areas of responsibility

The responsible member explains the area in the viva, answers questions about it and handles changes to it. Every member is still expected to understand the whole system.

### Zainab Mobin: events, requests and approval

- **Features:** events, event-linked checkout, approval and rejection, My Orders, catalogue and cart
- **Backend:** `eventRoutes.js`, `checkoutRoutes.js`, `eventService.js`, `orderService.js`, and approve and reject in `fulfilmentService.js`
- **Frontend:** `Events.jsx`, `Cart.jsx`, `Catalogue.jsx`, `MyOrders.jsx`, `EventForm.jsx`, `OrderCard.jsx`
- **Tests:** `events.test.js`, `checkout.test.js`
- **Report:** sections 1 to 3

### Muhammad Hammad Butt: packing, returns and reconciliation

- **Features:** packing checklist, handover, partial and full returns, cancellation with stock restored, stock reconciliation
- **Backend:** `staffRoutes.js`, `fulfilmentService.js`, `inventoryService.js`, and the `BorrowOrder`, `ReturnLog` and `StockAdjustment` models
- **Frontend:** `StaffDashboard.jsx`, `StaffOrder.jsx`, `StaffStock.jsx`, `PackingChecklist.jsx`, `ReturnForm.jsx`, `AdjustStockForm.jsx`
- **Tests:** `fulfilment.test.js`, `inventory.test.js`
- **Report:** sections 4, 7 and 8

### Haroon Abid: accounts, security, equipment and deployment

- **Features:** registration, login and logout, session storage, rate limiting, security headers, equipment management, hosting
- **Backend:** `userRoutes.js`, `productRoutes.js`, `authService.js`, `productService.js`, `config/session.js`, and `middleware/`
- **Frontend:** `Register.jsx`, `Login.jsx`, `ProductForm.jsx`, `authApi.js`, `apiClient.js`
- **Tests:** `account.test.js`, `login.test.js`, `products.test.js`
- **Deployment:** `react-frontend/vercel.json`, `render.yaml`
- **Report:** sections 5, 6, 9 and 10

Sections 11 to 13 of the report are shared.

## 2. What the Git history records

### Starting point: Assignments 1 to 3

Zainab Mobin designed and built the original application alone. This includes the catalogue, cart, checkout with stock deduction, both login pages, the first staff dashboard, the order and return data models, and the visual design. Zainab's Assignment 3 commits are part of this repository's history. All three assignments are on the branches `assignment1`, `assignment2` and `assignment3` of the [original repository](https://github.com/ZainabMobin/WE_Assign1).

### Group project phase

The code of this phase was prepared with Claude Code in a session shared by the team, run by Muhammad Hammad Butt. Each member then added their own area to this repository from their own account.

**Muhammad Hammad Butt** (`hammdcodez`):

- `22557ee`: split the app from the server so that tests can start it
- `bb433b1`: packing, return, cancellation and reconciliation services
- `3e8ddf8`: staff fulfilment and inventory routes with tests
- `292fa7c`: staff packing, return and stock screens

**Muhammad Haroon Abid:**

- `2302f34`: registration, sessions, rate limiting, security headers and equipment API with tests
- `1dc4afd`: registration and equipment screens, persistent login and cart, Vercel and Render configuration

**Zainab Mobin** (`Zainab`):

- `655a60e`: events, event-linked requests, rejection and order tracking with tests
- `69ed663`: restored files that the previous commit had removed by mistake

Documentation commits follow these. To see the whole phase:

```bash
git log --format="%h %an %ad %s" --date=short 24b1a40..main
```
