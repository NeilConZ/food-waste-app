# CashCrumb

KV6014 Food Waste App

## First-time setup

### 1. Install packages

```
cd backend
npm install
cd ../frontend
npm install
```

### 2. Create the backend secret

The backend needs a `.env` file to sign login tokens. It is not on GitHub, so everyone makes their own.

In the `backend` folder, copy the example file:

```
copy .env.example TO .env
```

Make a random secret in the terminal by running:

```
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

Open `backend/.env` and put the string after `JWT_SECRET=`.

## Running the app

Use two terminals.

Backend (port 3001):

```
cd backend
npm run dev
```

Frontend (port 5173):

```
cd frontend
npm run dev
```

Open http://localhost:5173

## Database

The database (`backend/CashCrumb.db`) is created automatically and is not on GitHub.
If the tables change after a pull, delete `CashCrumb.db`, restart the backend and sign up again.

## Accounts

- **Household:** sign up, then choose Household.
- **Restaurant manager:** sign up, choose Restaurant, then Manager / Owner. You get an invite code (for example TG-4250).
- **Restaurant staff:** sign up, choose Restaurant, then Staff, and enter the manager's invite code.

## Demo accounts

To get accounts with dummy data for showing the app, start the backend, then in a second terminal:

```
cd backend
npm run demo
```

It makes three accounts, the password for all of them is `CashCrumbDemo1`:

- **Household:** demo.household@cashcrumb.app
- **Manager:** demo.manager@cashcrumb.app (restaurant "Demo Kitchen")
- **Staff:** demo.staff@cashcrumb.app

Run it again before a demo to start fresh, the use-by dates are worked out from today.
