# PocketSplit

Smart expense sharing for students — a full-stack Splitwise-style portfolio project.

## Implemented
- JWT register/login/logout and protected routes
- Group creation and member management
- Admin/member roles
- Multiple expenses before settlement
- Selected participants per expense
- Equal, percentage and exact amount splitting
- Categories
- Expense history
- Integer paise-based money calculations
- Overall group balances
- Minimum-style creditor/debtor settlement matching
- Record settlement payments with history
- Dashboard summary
- Responsive desktop/mobile styling

## Stack
React + Vite, React Router, Axios, Node.js, Express, MongoDB, Mongoose, JWT, bcryptjs.

## Run
Prerequisites: Node.js 18+ and MongoDB (local or Atlas).

### Backend
```bash
cd server
npm install
copy .env.example .env
# edit .env
npm run dev
```

### Frontend
In a second terminal:
```bash
cd client
npm install
npm run dev
```

Open http://localhost:5173.

For MongoDB Atlas, put the Atlas connection string in `server/.env` and allow your development machine's IP in Atlas Network Access.

## Environment
```env
PORT=5000
MONGO_URI=mongodb://127.0.0.1:27017/pocketsplit
JWT_SECRET=replace_with_a_long_random_secret
```

## API
Auth: `POST /api/auth/register`, `POST /api/auth/login`, `GET /api/auth/me`
Groups: `GET/POST /api/groups`, `GET /api/groups/:id`, `POST /api/groups/:id/members`, `DELETE /api/groups/:id/members/:userId`
Expenses: `POST /api/expenses`, `GET /api/expenses/group/:groupId`
Balances: `GET /api/balances/group/:groupId`
Settlements: `GET/POST /api/settlements/group/:groupId`
Dashboard: `GET /api/summary/me`

Money is stored in paise. Example: ₹200.50 = 20050 paise.

## Settlement algorithm
All expenses are aggregated into net balances. Positive balances are creditors and negative balances are debtors. The lists are sorted and greedily matched. Sorting is O(N log N), matching is O(N), and space is O(N).
