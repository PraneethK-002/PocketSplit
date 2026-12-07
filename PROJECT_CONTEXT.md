# PocketSplit — Project Context & Architecture

> **Tagline**: Smart Expense Sharing for Students & Roommates  
> **Status**: Production-Ready / Interview-Grade Full-Stack Application  
> **Last Updated**: September 2026

---

## 1. Executive Summary & Vision

**PocketSplit** is a full-stack web application inspired by Splitwise, engineered specifically for students, roommates, college friends, and small travel groups. It eliminates the social awkwardness and mathematical chaos of sharing living and travel expenses by managing group memberships, recording multi-party expenses with flexible split types, calculating overall net balances, and simplifying debts using an algorithmic settlement engine.

This project is built to demonstrate high technical competency in **Full-Stack Software Development (SDE)** interviews, showcasing clean code architecture, data structure & algorithm design (greedy debt simplification), integer-based financial arithmetic, and security best practices.

---

## 2. Core Business Rules & Invariants

1. **Group Membership vs. Expense Participation Are Distinct**:
   - A group may consist of 5 members: $A, B, C, D, E$.
   - An expense (e.g. ice cream, groceries, movie tickets) may involve only a subset: $A, B, C, D$.
   - Non-participating members ($E$) are **never** assigned a share for that expense.
   - Payer can be anyone in the group, regardless of whether they consumed/participated in the item.

2. **Money Stored Exclusively in Integer Paise**:
   - Storing currency in floating-point numbers (e.g. JavaScript IEEE 754 `0.1 + 0.2 === 0.30000000000000004`) leads to rounding drift and financial discrepancies.
   - All backend calculations and database fields store monetary values as integers in **paise** ($₹1.00 = 100\text{ paise}$).
   - Frontends accept and display ₹ (Rupees) with 2 decimal places, but convert immediately to integer paise before dispatching to the API.

3. **Remainder Paise Distribution**:
   - When an expense cannot be divided evenly (e.g. ₹10.00 / 1000 paise among 3 users), base amount is $333\text{ paise}$ and remainder is $1\text{ paise}$.
   - The engine distributes $1\text{ paise}$ sequentially to the first $k$ participants so that:
     $$\sum \text{individual shares} \equiv \text{total expense amount}$$

4. **Multi-Expense Net Accumulation**:
   - Users do not settle after every single expense.
   - Multiple expenses accumulate over weeks or months.
   - Individual debts cancel out across different transactions:
     $$\text{Net Balance} = \text{Total Amount Paid Upfront} - \text{Total Personal Consumption Share}$$
   - Positive balance ($> 0$): Creditor (should receive money).
   - Negative balance ($< 0$): Debtor (needs to pay money).
   - Zero balance ($= 0$): Settled.

5. **Separation of Expenses and Settlements**:
   - **Expense**: Represents what was purchased, by whom, and individual consumption shares. Expenses are immutable records of historical spending.
   - **Settlement**: Represents actual money transferred between two parties to clear outstanding debts.
   - Settle-up payments do **not** delete or alter past expenses; they are recorded as discrete settlement records that adjust current outstanding balances.

6. **Mathematical Integrity on Member Removal**:
   - An admin cannot remove a member from a group if that member has an active non-zero net balance ($> 0$ or $< 0$). Debts must be settled first to maintain net balance sum invariance ($\sum \text{balances} = 0$).

---

## 3. Technology Stack

### Frontend
- **Framework**: React 18 + Vite
- **Routing**: React Router v7
- **Styling**: Custom Vanilla CSS Design System (no Tailwind dependency, sleek modern typography with Plus Jakarta Sans & JetBrains Mono, glassmorphism, responsive CSS grid/flexbox)
- **HTTP Client**: Axios with dynamic base URLs and 401 token refresh/eviction interceptors
- **State Management**: React Context API (`AuthContext`)

### Backend
- **Runtime**: Node.js (ES Modules)
- **Framework**: Express.js
- **Database**: MongoDB Atlas via Mongoose ODM
- **Authentication**: JWT (JSON Web Tokens) with `bcryptjs` password hashing (10 salt rounds)
- **Middleware**: Custom authentication middleware, CORS support with dynamic origins, centralized error handlers

### Infrastructure & Deployment
- **Frontend**: Vercel
- **Backend**: Render
- **Database**: MongoDB Atlas (Multi-shard Replica Set with TLS/SSL)

---

## 4. End-to-End System Architecture

```
+-------------------------------------------------------------+
|                      React / Vite Client                    |
|  - Dashboard (Net Position, Category Spend, Stats)          |
|  - Groups & Create Group                                    |
|  - Group Details (Members, Balances, Splits, Settlements)   |
|  - Add Expense (Live Equal/Pct/Exact Calculation Helper)    |
+-------------------------------------------------------------+
                              |
                     HTTPS / JSON REST API
                              |
+-------------------------------------------------------------+
|                    Node / Express Backend                   |
|  - authMiddleware (JWT verification & user hydration)       |
|  - Controllers: Auth, Group, Expense, Settlement, Balance   |
|  - Algorithmic Utilities:                                   |
|      * calculateSplit.js (Equal, %, Exact + Paise math)     |
|      * calculateBalances.js (Multi-expense accumulation)    |
|      * calculateSettlements.js (Greedy O(N log N) matching) |
+-------------------------------------------------------------+
                              |
                      Mongoose Connection
                              |
+-------------------------------------------------------------+
|                     MongoDB Atlas Cluster                   |
|  - Users Collection (Auth, hashed passwords)                |
|  - Groups Collection (Members, admin roles)                 |
|  - Expenses Collection (Payer, participants, splits)        |
|  - Settlements Collection (From, To, Amount, Note)          |
+-------------------------------------------------------------+
```

---

## 5. Directory Structure

```
PocketSplit/
├── .gitignore
├── README.md
├── PROJECT_CONTEXT.md              <-- Living project documentation (this file)
├── INTERVIEW_GUIDE.md              <-- Comprehensive SDE interview handbook
│
├── server/
│   ├── .env.example
│   ├── .env                        (Environment secrets, excluded from Git)
│   ├── package.json
│   ├── server.js                   (Express setup, CORS, DB connect, error handler)
│   │
│   ├── middleware/
│   │   └── authMiddleware.js       (JWT extraction & validation)
│   │
│   ├── models/
│   │   ├── User.js                 (name, email, password, timestamps)
│   │   ├── Group.js                (name, description, createdBy, members [{user, role}])
│   │   ├── Expense.js              (group, description, amount, paidBy, participants, splits, category)
│   │   └── Settlement.js           (group, from, to, amount, note, timestamps)
│   │
│   ├── controllers/
│   │   ├── authController.js       (register, login, me)
│   │   ├── groupController.js      (createGroup, getGroups, getGroup, addMember, removeMember with safety check)
│   │   ├── expenseController.js    (createExpense, getGroupExpenses, deleteExpense)
│   │   ├── balanceController.js    (getGroupBalances with net adjustment & suggested settlements)
│   │   ├── settlementController.js (createSettlement, getGroupSettlements, deleteSettlement)
│   │   └── summaryController.js   (getUserSummary with netBalance and userCategoryShare)
│   │
│   ├── routes/
│   │   ├── authRoutes.js
│   │   ├── groupRoutes.js
│   │   ├── expenseRoutes.js
│   │   ├── balanceRoutes.js
│   │   ├── settlementRoutes.js
│   │   └── summaryRoutes.js
│   │
│   └── utils/
│       ├── calculateSplit.js       (Equal remainder paise, percentage validation, exact match)
│       ├── calculateBalances.js    (Accumulate net balance map across expenses)
│       └── calculateSettlements.js (Greedy two-pointer debtor-creditor matching)
│
└── client/
    ├── index.html
    ├── vite.config.js
    ├── package.json
    │
    └── src/
        ├── main.jsx
        ├── App.jsx                 (Route definitions & ProtectedRoute guards)
        ├── styles.css              (Modern CSS design system, dark-accents, glassmorphism)
        │
        ├── context/
        │   └── AuthContext.jsx     (user state, login, register, logout, persistent tokens)
        │
        ├── services/
        │   └── api.js              (Axios instance with dynamic baseURL & 401 interceptor)
        │
        ├── components/
        │   ├── Navbar.jsx          (Sticky glass navbar, brand logo, user pill, fast actions)
        │   └── ProtectedRoute.jsx  (Route guard redirecting unauthenticated visitors to /login)
        │
        └── pages/
            ├── Login.jsx           (Auth card with email/password validation)
            ├── Register.jsx        (User registration with name, email, password)
            ├── Dashboard.jsx       (Net balance card, 6-stat grid, category bars, quick groups)
            ├── Groups.jsx          (Grid of active groups with member counts)
            ├── CreateGroup.jsx     (Group creation form with immediate redirect)
            ├── GroupDetails.jsx    (Balances, suggested settlements, split breakdown, custom settle modal)
            └── AddExpense.jsx      (Split calculator assistant with live % and ₹ trackers)
```

---

## 6. Supported Split Types

| Split Type | User Inputs | Validation Rules | Backend Handling |
|---|---|---|---|
| **Equal** | Selected participants | At least 1 participant | Base amount $= \lfloor \text{amount} / N \rfloor$. Remainder $R = \text{amount} \pmod N$ distributed 1 paise each to first $R$ participants. |
| **Percentage** | % share per participant | Non-negative numbers. Sum of percentages must equal $100\%$ ($|\text{sum} - 100| \le 0.01$). | Amount rounded to nearest integer paise. Last participant absorbs any rounding difference to ensure exact total match. |
| **Exact Amount** | Exact ₹ per participant | Non-negative integers in paise. $\sum \text{exactAmounts} \equiv \text{total expense amount}$. | Validates exact equality; stores precise shares. |

---

## 7. Change Log & Recent Rectifications

### Version 2.0 (Current)
- **Added Expense Deletion (`DELETE /api/expenses/:id`)**: Authorized for expense payer or group admin. Dynamic balance recalculation guarantees data freshness.
- **Added Settlement Deletion / Reversal (`DELETE /api/settlements/:id`)**: Authorized for sender, recipient, or group admin. Allows rolling back mistaken payments.
- **Added Custom Settlement Recording Modal**: Enables recording partial settlements or manual direct payments beyond auto-suggested amounts.
- **Added Participant-Wise Split Breakdown**: Group Details page expense history now includes expandable cards revealing exact individual shares for every expense.
- **Added Member Removal Integrity Check**: Prevents admins from removing members who have non-zero net balances ($> 0$ or $< 0$).
- **Added Negative Percentage Validation**: Prevents negative shares in percentage splits.
- **Enhanced Dashboard Analytics**: Returns user's overall `netBalance` across all groups and computes user-specific category spend progress bars.
- **Upgraded UI/UX Design System**: Complete overhaul in `styles.css` with Plus Jakarta Sans typography, glassmorphic headers, responsive stat grids, and accessible color-coded balance tags (`+₹` in emerald, `-₹` in rose).
- **Environment & Deployment Hardening**: Added dynamic CORS handling (`CLIENT_URL`), central 404/error handling in `server.js`, and configurable `VITE_API_URL` with 401 token clearing in `client/src/services/api.js`.
- **Live Database Health Probe**: Implemented live `mongoose.connection.readyState` readiness check on `GET /api/health` so developers and deployment platforms can immediately verify MongoDB Atlas connectivity.
