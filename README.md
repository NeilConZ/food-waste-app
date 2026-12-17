# CashCrumb

KV6014 Food Waste App

Link to Github - https://github.com/NeilConZ/food-waste-app/

## Hosting

App: https://cashcrumb.onrender.com
Website: https://cashcrumb-site.onrender.com

## Link to figma: 
https://www.figma.com/design/A4xK7XFOluo7d3hxciAPSl/CashCrumb?node-id=0-1&t=5GI6EXtldPEmCQVq-1

## First-time setup

you must have Node.js 22 or newer installed.

### 1. Install packages

```
cd backend
npm install
cd ../frontend
npm install
```

### 2. Create the backend secret

A `.env` file is required in the backend to sign login tokens. We did not push this on GitHub, so you must make your own.

In the `backend` folder, copy the example file:

```
copy .env.example .env
```

To make a random secret run this in the terminal:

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

The database (`backend/CashCrumb.db`) is created automatically and is not pushed to GitHub.
If the tables change after a pull, delete `CashCrumb.db`, restart the backend and sign up again to get a fresh database.

## Accounts

- **Household:** sign up, then choose Household.
- **Restaurant manager:** sign up, choose Restaurant, then Manager / Owner. You get an invite code (for example TG-4250).
- **Restaurant staff:** sign up, choose Restaurant, then Staff, and enter the manager's invite code.

## Demo accounts

These accounts are also used for the hosted app.

To use them on your own PC to get test data for showing the app, start the backend, then in a second terminal:

```
cd backend
npm run demo
```

It makes three accounts, the password for all of them is `CashCrumbDemo1`:

- **Household:** demo.household@cashcrumb.app
- **Manager:** demo.manager@cashcrumb.app
- **Staff:** demo.staff@cashcrumb.app

Run it again before a demo to start fresh, the use-by dates are worked out from today.
