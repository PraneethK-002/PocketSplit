# PocketSplit — Master Technical Interview & Architecture Guide

This comprehensive handbook is designed to prepare you to discuss **PocketSplit** in software engineering (SDE), full-stack, backend, and system design interviews. It contains the complete API catalog, algorithm breakdowns, edge case analyses, and 45+ targeted interview questions with model answers.

---

## Table of Contents
1. [The 60-Second Elevator Pitch](#1-the-60-second-elevator-pitch)
2. [Complete REST API Catalog & Data Contracts](#2-complete-rest-api-catalog--data-contracts)
3. [Deep Dive: Greedy Debt-Simplification Algorithm (DSA)](#3-deep-dive-greedy-debt-simplification-algorithm-dsa)
4. [Deep Dive: Integer Paise Financial Arithmetic](#4-deep-dive-integer-paise-financial-arithmetic)
5. [Deep Dive: Database Schema Design & Normalization Tradeoffs](#5-deep-dive-database-schema-design--normalization-tradeoffs)
6. [Deep Dive: Security, JWT Authentication & Authorization](#6-deep-dive-security-jwt-authentication--authorization)
7. [Deep Dive: System Design & Scaling to 10 Million Users](#7-deep-dive-system-design--scaling-to-10-million-users)
8. [45 Curated SDE Interview Questions & Model Answers](#8-45-curated-sde-interview-questions--model-answers)

---

## 1. The 60-Second Elevator Pitch

### Question: "Tell me about your project PocketSplit."
> **Answer**:  
> *"PocketSplit is a full-stack expense-sharing platform tailored for students, roommates, and small travel groups. It solves the headache of tracking shared costs across multiple events where different people pay, participate, and split bills in different ways—whether equal, percentage-based, or exact amounts.*  
>  
> *Architecturally, it is built with React and Vite on the frontend, Node.js and Express on the backend, MongoDB Atlas with Mongoose for data persistence, and JWT for secure authentication. One of the strongest technical highlights is our **greedy debt-simplification algorithm**: instead of settling every bill individually, the system calculates each participant's accumulated net balance across all expenses and settlements, then matches debtors with creditors in $O(N \log N)$ time to minimize the total number of transactions needed to clear group debts.*  
>  
> *To eliminate financial rounding errors, all money calculations are stored as integer paise rather than floating-point values, and remainder paise are distributed deterministically."*

---

## 2. Complete REST API Catalog & Data Contracts

All protected routes require the HTTP header:
```http
Authorization: Bearer <JWT_TOKEN>
```

### 2.0 System & Health Probe API

#### `GET /api/health`
- **Description**: Public readiness and liveness probe used by monitoring services, cloud orchestrators (Render, AWS, Kubernetes), and developers to verify MongoDB database connectivity.
- **Response (200 OK)**:
  ```json
  {
    "success": true,
    "message": "PocketSplit API running smoothly",
    "database": "connected",
    "dbConnected": true
  }
  ```

### 2.1 Authentication APIs

#### `POST /api/auth/register`
- **Description**: Registers a new user with hashed password.
- **Request Body**:
  ```json
  {
    "name": "Praneeth Kota",
    "email": "praneeth@example.com",
    "password": "securePassword123"
  }
  ```
- **Response (201 Created)**:
  ```json
  {
    "success": true,
    "token": "eyJhbGciOiJIUzI1NiIsIn...",
    "user": {
      "id": "65fc1a2b3c4d5e6f7a8b9c0d",
      "name": "Praneeth Kota",
      "email": "praneeth@example.com"
    }
  }
  ```
- **Error Codes**: `400` (missing fields, password < 6 chars, email already registered), `500` (server error).

#### `POST /api/auth/login`
- **Description**: Authenticates user credentials and returns JWT token.
- **Request Body**:
  ```json
  {
    "email": "praneeth@example.com",
    "password": "securePassword123"
  }
  ```
- **Response (200 OK)**: Returns JWT token and user profile object.
- **Error Codes**: `401` (invalid email or password).

#### `GET /api/auth/me`
- **Description**: Returns authenticated user profile using token.
- **Response (200 OK)**: `{ "success": true, "user": { "id": "...", "name": "...", "email": "..." } }`.

---

### 2.2 Group APIs

#### `POST /api/groups`
- **Description**: Creates a new expense group. The creator is automatically assigned the `admin` role.
- **Request Body**:
  ```json
  {
    "name": "Apartment 302",
    "description": "Monthly rent, utilities, and groceries"
  }
  ```
- **Response (201 Created)**: Returns the created group document with populated members.

#### `GET /api/groups`
- **Description**: Retrieves all groups the authenticated user belongs to.
- **Response (200 OK)**:
  ```json
  {
    "success": true,
    "groups": [
      {
        "_id": "65fc2...",
        "name": "Apartment 302",
        "description": "Monthly rent...",
        "createdBy": "65fc1...",
        "members": [
          { "user": { "_id": "65fc1...", "name": "Praneeth", "email": "..." }, "role": "admin" }
        ],
        "createdAt": "2026-09-20T10:00:00.000Z"
      }
    ]
  }
  ```

#### `GET /api/groups/:id`
- **Description**: Returns single group details. Accessible only to verified group members.
- **Error Codes**: `403` (not a group member), `404` (group not found).

#### `POST /api/groups/:id/members`
- **Description**: Admin invites a registered user to the group by email.
- **Request Body**: `{ "email": "roommate@example.com" }`
- **Error Codes**: `403` (caller is not admin), `404` (user not found), `400` (user already a member).

#### `DELETE /api/groups/:id/members/:userId`
- **Description**: Admin removes a member from the group.
- **Safety Rule**: **Rejects removal if the member has an active non-zero net balance**.
- **Error Codes**: `400` ("Cannot remove member because they currently owe/are owed ₹X.XX. Settle balance first"), `403` (non-admin caller).

---

### 2.3 Expense APIs

#### `POST /api/expenses`
- **Description**: Records a new expense with flexible split types.
- **Request Body**:
  ```json
  {
    "groupId": "65fc2...",
    "description": "Weekend Groceries & Snacks",
    "amount": 120000,
    "paidBy": "65fc1...",
    "participants": ["65fc1...", "65fc2...", "65fc3..."],
    "splitType": "equal",
    "category": "food"
  }
  ```
  *(For `splitType: "percentage"`, include `"percentages": [50, 30, 20]`; for `"exact"`, include `"exactAmounts": [60000, 35000, 25000]`)*.
- **Response (201 Created)**: Returns created expense with populated `paidBy`, `participants`, and `splits.user`.

#### `GET /api/expenses/group/:groupId`
- **Description**: Fetches all expenses for a group sorted descending by date (`createdAt: -1`).
- **Response (200 OK)**: `{ "success": true, "count": 5, "expenses": [...] }`.

#### `DELETE /api/expenses/:id`
- **Description**: Deletes an expense. Authorized only for the payer (`paidBy`) or group admin.
- **Response (200 OK)**: `{ "success": true, "message": "Expense deleted successfully" }`.

---

### 2.4 Balance & Settlement APIs

#### `GET /api/balances/group/:groupId`
- **Description**: Core financial calculation engine. Computes net balances for all members, factoring in both expenses and settlements, and executes the greedy debt-simplification solver.
- **Response (200 OK)**:
  ```json
  {
    "success": true,
    "totalSpent": 150000,
    "totalSettled": 25000,
    "memberBalances": [
      {
        "user": "65fc1...",
        "name": "Praneeth Kota",
        "email": "praneeth@example.com",
        "balance": 35000,
        "status": "gets"
      },
      {
        "user": "65fc2...",
        "name": "Rahul Verma",
        "email": "rahul@example.com",
        "balance": -35000,
        "status": "owes"
      }
    ],
    "settlements": [
      {
        "from": { "user": "65fc2...", "name": "Rahul Verma" },
        "to": { "user": "65fc1...", "name": "Praneeth Kota" },
        "amount": 35000
      }
    ]
  }
  ```

#### `POST /api/settlements/group/:groupId`
- **Description**: Records a direct money payment between two group members.
- **Request Body**:
  ```json
  {
    "from": "65fc2...",
    "to": "65fc1...",
    "amount": 35000,
    "note": "Paid via Google Pay UPI"
  }
  ```

#### `DELETE /api/settlements/:id`
- **Description**: Reverses/deletes an accidental settlement payment. Accessible by sender, recipient, or group admin.

#### `GET /api/settlements/group/:groupId`
- **Description**: Retrieves group settlement audit history.

---

### 2.5 User Financial Summary API

#### `GET /api/summary/me`
- **Description**: Returns overall dashboard metrics for the current user across all active groups.
- **Response (200 OK)**:
  ```json
  {
    "success": true,
    "groups": 4,
    "expenses": 18,
    "totalPaid": 850000,
    "totalShare": 620000,
    "settlementReceived": 100000,
    "settlementPaid": 50000,
    "netBalance": 180000,
    "categoryTotals": { "food": 450000, "travel": 250000 },
    "userCategoryShare": { "food": 320000, "travel": 180000 }
  }
  ```

---

## 3. Deep Dive: Greedy Debt-Simplification Algorithm (DSA)

### The Problem
In a group of $N$ people sharing expenses, settling every pairwise transaction directly creates an unmanageable web of payments. For $N$ people, naive pairwise settling can require up to:
$$\frac{N(N - 1)}{2} = O(N^2) \text{ transactions}$$

Example: In a 5-person group, naive settling could require up to 10 distinct payments.

### The PocketSplit Solution: Net Balance Reduction + Greedy Matching

#### Step 1: Compute Individual Net Balances
For every participant $u$:
$$\text{Net Balance}(u) = \sum \text{Amount Paid Upfront} - \sum \text{Expense Consumption Share} + \sum \text{Settlements Sent} - \sum \text{Settlements Received}$$

Key Invariant:
$$\sum_{u \in \text{Group}} \text{Net Balance}(u) \equiv 0$$

#### Step 2: Separate Creditors and Debtors
- **Creditors**: Participants with $\text{Net Balance} > 0$ (must receive money).
- **Debtors**: Participants with $\text{Net Balance} < 0$ (must pay money, stored as positive absolute debt).

#### Step 3: Sort Both Lists Descending by Amount
- Sort Creditors in descending order of credit.
- Sort Debtors in descending order of debt.

#### Step 4: Two-Pointer Greedy Matching
Initialize pointers $i = 0$ (largest creditor) and $j = 0$ (largest debtor).
While $i < |\text{Creditors}|$ and $j < |\text{Debtors}|$:
1. $\text{transferAmount} = \min(\text{Creditor}[i].\text{amount}, \text{Debtor}[j].\text{amount})$
2. Record transaction: $\text{Debtor}[j] \to \text{Creditor}[i]$ with $\text{transferAmount}$.
3. Deduct $\text{transferAmount}$ from both balances.
4. If $\text{Creditor}[i].\text{amount} == 0$, increment $i$.
5. If $\text{Debtor}[j].\text{amount} == 0$, increment $j$.

### Algorithmic Complexity
- **Time Complexity**:
  - Sorting creditors & debtors: $O(N \log N)$
  - Two-pointer greedy matching: $O(N)$ (each step increments at least one pointer)
  - **Total Time Complexity**: $\mathbf{O(N \log N)}$
- **Space Complexity**:
  - Creditor and debtor arrays: $\mathbf{O(N)}$
- **Transaction Bound**: Guarantees at most $\mathbf{N - 1}$ transactions (often far fewer).

### Interview Question: Is Greedy Always Mathematically Minimal?
> **Answer**:  
> *"The problem of finding the absolute minimum number of transactions to clear a debt network is reducible to the **Subset Sum Problem**, which is **NP-hard**. Finding the absolute optimal solution would require exponential time $O(2^N)$ or dynamic programming over subsets.  
>  
> For small-to-medium groups (students, roommates, travel groups $N \le 50$), the **Greedy Heuristic** provides an exceptional trade-off: it runs in $O(N \log N)$ time, is intuitive for users to understand, and guarantees at most $N-1$ transactions."*

---

## 4. Deep Dive: Integer Paise Financial Arithmetic

### Why Float Fails in JavaScript & Web Apps
JavaScript numbers are 64-bit binary floating-point values following IEEE 754:
```javascript
0.1 + 0.2 === 0.30000000000000004 // true
0.1 + 0.2 === 0.3                // false
```
In financial applications, cumulative floating-point errors result in accounts being off by a few cents, violating balance conservation.

### The Integer Paise Standard
- ₹1.00 is stored as `100` (integer paise).
- ₹12.50 is stored as `1250`.
- All database schemas define amounts as `{ type: Number, required: true }` and enforce `Number.isInteger(amount)`.

### Deterministic Remainder Distribution
When dividing ₹10.00 (`1000` paise) among 3 users:
```javascript
const base = Math.floor(amount / participants.length); // 333 paise
const remainder = amount % participants.length;         // 1 paise

// First 'remainder' participants receive base + 1 paise
participants.map((user, i) => ({
  user,
  amount: base + (i < remainder ? 1 : 0) // [334, 333, 333]
}));
```
Total: $334 + 333 + 333 = 1000\text{ paise}$ ($₹10.00$). Zero leakage.

---

## 5. Deep Dive: Database Schema Design & Normalization Tradeoffs

### Schema Structure
- `User`: `{ name, email, password, timestamps }`
- `Group`: `{ name, description, createdBy, members: [{ user, role }], timestamps }`
- `Expense`: `{ group, description, amount, paidBy, participants, splitType, splits: [{ user, amount, percentage }], category, timestamps }`
- `Settlement`: `{ group, from, to, amount, note, timestamps }`

### Why Embed `splits` Inside `Expense`?
1. **Atomic Reads & Writes**: An expense and its split allocations form a single cohesive domain aggregate. They are created together and deleted together. Embedding avoids multi-document transactions for expense creation.
2. **Query Efficiency**: Fetching group expenses with `.populate("splits.user")` retrieves the complete breakdown in a single indexed query without joining a separate `Splits` collection.

### Why Separate `Settlement` from `Expense`?
1. **Domain Meaning**: An expense represents shared consumption. A settlement represents payment transmission to clear outstanding debt.
2. **Immutability of History**: Settle-up payments must never mutate or erase what was originally purchased.
3. **Auditability**: Settlement records preserve timestamps and notes for payment tracking (e.g. UPI transaction IDs).

---

## 6. Deep Dive: Security, JWT Authentication & Authorization

1. **Password Protection**:
   - `bcryptjs` with salt round factor of 10. Each password hash has a unique salt, preventing rainbow table attacks.
2. **Stateless JWT Flow**:
   - Payload contains `userId`.
   - Signed using HMAC SHA-256 with server `JWT_SECRET`.
   - Expiration set to 7 days (`expiresIn: "7d"`).
3. **Protected Route Middleware (`protect`)**:
   - Extracts Bearer token from `Authorization` header.
   - Verifies signature and expiration using `jwt.verify`.
   - Queries `User.findById(decoded.userId).select("-password")` and attaches `req.user`.
4. **Role-Based Group Authorization**:
   - Every group endpoint checks:
     `group.members.some(m => m.user.toString() === req.user._id.toString())`
   - Administrative actions (adding members, removing members) require:
     `m.role === "admin"`

---

## 7. Deep Dive: System Design & Scaling to 10 Million Users

### 1. Dynamic Balances vs. Cached Balances
- **Our Design**: Balances are calculated dynamically by aggregating active expenses and settlements.
- **Why Dynamic?** Eliminates distributed concurrency race conditions. If two users record expenses simultaneously, storing a cached balance requires distributed locks. Deriving balances on-demand guarantees 100% mathematical accuracy.

### 2. Scaling to 10M Users & High Concurrency
1. **Database Sharding**: Shard the MongoDB `expenses` and `settlements` collections on `groupId` (Hashed Sharding Key). Since all financial queries are scoped to a single group, queries hit a single shard.
2. **Read Caching with Redis**:
   - Cache group net balances in Redis with key `group:{groupId}:balances`.
   - Invalidation: Any new expense, expense deletion, or settlement publication issues an invalidation (`DEL group:{groupId}:balances`).
3. **Pagination & Cursor-Based Queries**:
   - Implement cursor-based pagination for `GET /api/expenses/group/:groupId?cursor=...&limit=20`.

---

## 8. 45 Curated SDE Interview Questions & Model Answers

### Architecture & Tech Stack
1. **Why did you choose MongoDB over PostgreSQL?**  
   *Flexible schema accommodates embedded participant splits, rapid iteration for document structures, and natural document boundaries for groups and expenses.*
2. **Why React with Vite instead of Create-React-App or Next.js?**  
   *Vite provides lightning-fast ESM hot module replacement and instantaneous production builds. Next.js SSR was unnecessary because expense sharing is an authenticated, internal dashboard application that doesn't benefit from public search-engine SEO.*
3. **What is the responsibility of `server.js`?**  
   *Bootstrapping Express, configuring dynamic CORS and JSON parsers, connecting to MongoDB Atlas, registering modular route handlers, and configuring global 404 and unhandled error catchers.*

### DSA & Algorithms
4. **How does the settlement algorithm work?**  
   *It reduces multi-party debts to net balances, divides participants into creditors and debtors, sorts both descending, and matches them greedily using a two-pointer technique.*
5. **What is the time complexity of the settlement algorithm?**  
   *$O(N \log N)$ where $N$ is the number of group members, dominated by sorting creditors and debtors.*
6. **What is the space complexity?**  
   *$O(N)$ to store creditor and debtor arrays and the resulting transaction list.*
7. **Can the settlement algorithm produce cycles?**  
   *No. In our greedy solver, every transaction transfers money from a debtor to a creditor. A debtor never receives money, and a creditor never sends money. Therefore, directed debt cycles cannot exist.*
8. **Why is finding the absolute minimum number of settlement transactions NP-hard?**  
   *Because partitioning debts into the maximum number of independent zero-sum subsets is directly equivalent to the NP-hard Subset Sum Problem.*

### Math & Financial Precision
9. **Why store money in integer paise instead of floating-point rupees?**  
   *Binary floating-point arithmetic (IEEE 754) introduces representation inaccuracies (e.g. `0.1 + 0.2 != 0.3`). Integer arithmetic in the smallest currency unit eliminates rounding drift.*
10. **How do you handle remainders when dividing ₹10 among 3 people?**  
    *1000 paise divided by 3 yields 333 base paise and 1 remainder paise. The remainder 1 paise is allocated to the first participant, producing [334, 333, 333], which sums exactly to 1000.*
11. **How do you validate percentage splits?**  
    *Validate that no percentage is negative, and verify that the sum of all percentages equals 100% within a float tolerance of $0.01$. The last participant absorbs fractional paise differences.*
12. **How do you validate exact amount splits?**  
    *Verify all amounts are non-negative integers and verify that $\sum \text{exactAmounts} \equiv \text{total expense amount}$.*

### Business Rules & Edge Cases
13. **What is the difference between group membership and expense participation?**  
    *A group member has access to the group, but an expense can involve any subset of members. Non-participants owe 0 for that expense.*
14. **Can a member pay for an expense they did not participate in?**  
    *Yes. For example, a roommate can pay for groceries bought exclusively for other flatmates.*
15. **What happens if an admin removes a member who has an active balance?**  
    *The API blocks the deletion with a 400 Bad Request error. Allowing removal of a member with non-zero balance would break the group balance invariant $\sum B_i = 0$.*
16. **What happens if an expense is deleted?**  
    *The expense document is deleted from MongoDB. Because group balances are derived dynamically from active expenses, all members' net balances instantly update.*
17. **What happens when someone marks a suggested settlement as paid?**  
    *A new `Settlement` document is saved. In the next balance calculation, the sender's balance increases by $+S$ (reducing debt), and the receiver's balance decreases by $-S$ (reducing credit).*

### Security & Authentication
18. **How does JWT authentication work in PocketSplit?**  
    *Upon login, the server signs a JWT containing the user ID with a secret key and 7-day expiration. The client stores the token in `localStorage` and sends it in the `Authorization: Bearer <token>` header.*
19. **How are passwords stored securely?**  
    *Passwords are hashed using `bcryptjs` with 10 salt rounds before persistence. Plaintext passwords are never stored or logged.*
20. **What happens when a JWT token expires?**  
    *The backend `authMiddleware` rejects the request with HTTP 401. The frontend Axios response interceptor detects 401, clears `localStorage`, and redirects the user to the login screen.*
21. **How do you prevent non-members from reading group expenses?**  
    *All group-scoped controllers query the group first and verify that `req.user._id` exists in `group.members`. If not, it returns 403 Forbidden.*

### Frontend & UX Engineering
22. **How does `AddExpense.jsx` provide real-time split validation?**  
    *It uses React `useMemo` hooks to compute running percentage sums and exact rupee sums live as the user types, providing visual green/rose indicators before submission.*
23. **Why did you build custom CSS instead of Tailwind CSS?**  
    *Vanilla CSS with CSS custom properties (variables) gave complete control over the design system, micro-animations, glassmorphic headers, and responsive layouts without bloated utility build steps.*
24. **How do you handle protected routes in React Router v7?**  
    *The `ProtectedRoute` wrapper checks `AuthContext`. If loading, it displays a spinner; if `user` is null, it renders `<Navigate to="/login" replace />`.*

---

*This guide contains everything needed to ace SDE discussions on PocketSplit!*
