# Demo Guide

This guide shows the complete lending cycle in about ten minutes, on the live website or on a local copy.

- **Live website:** https://gearrig.vercel.app
- **Local copy:** follow the steps in the [README](../README.md#run-it-locally)

## Before you start

1. Open https://gearrig-api.onrender.com/health and wait for `"ok":true`. The free server may need about a minute to wake up.
2. Open the website in a normal window for the student.
3. Open it again in a private window for the staff member. The two logins then do not replace each other.

Accounts:

- **Student:** `aa.bese24seecs@nust.edu.pk`, password `Student1`, at `/login`
- **Staff:** `tariq.depot@nust.edu.pk`, password `Staff1`, at `/staff/login`

## Part 1: The student requests equipment

1. Open the catalogue. Search for a product, then filter by category or colour.
2. Add two spotlights and one speaker to the cart.
3. Log in as the student. The cart is still there.
4. In the cart, choose **Add a new event** and enter a name, a venue and a date in the next few days.
5. Choose a return date on or after the event and press **Request equipment**.
6. Open **My Orders**. The request is pending.

**What to point out:** the available stock in the catalogue has already gone down. The units are reserved from the moment of the request.

## Part 2: Staff prepare the order

1. Log in as staff. The request is on the dashboard.
2. Press **Approve**, then **Pack order**.
3. Tick each item and record its condition.
4. Hand the order over.

**What to point out:** handover is not possible until every item is packed.

## Part 3: The equipment comes back

1. On the same order, record a return of one spotlight in good condition. The order becomes partially returned.
2. Record the second spotlight as missing, with a note.
3. Return the speaker as damaged, with a note. The order is now closed.

**What to point out:** only the good unit goes back to available stock.

## Part 4: Reconciliation

1. Open **Stock**. The page compares the units owned with where they are.
2. Find the missing spotlight and the damaged speaker.
3. Press **Correct** on the speaker and mark it as repaired, with a note. The correction appears in the list below.

**What to point out:** owned = available + reserved + on loan + damaged + missing.

## Part 5: Validation and access control

- Log in with a wrong password. The message does not say whether the email exists.
- As the student, open `/staff/dashboard`. The website sends you back.
- Open https://gearrig.vercel.app/api/staff/orders while logged out. The server answers 401.
- Try to return more units than are still out. The request is refused.

## If something goes wrong

- **The catalogue shows an error:** the server was asleep. Wait a minute and refresh.
- **"Too many attempts":** ten logins failed for this account. Use another account or wait up to 15 minutes.
