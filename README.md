# Billing Agent

A simple billing and inventory app for small shops. Add your products once, build a cart at the counter, record how the customer paid, and generate a bill — without spreadsheets.

**Live app:** [billing-new-agent.vercel.app](https://billing-new-agent.vercel.app)  
**API:** [billing-new-agent.onrender.com](https://billing-new-agent.onrender.com)

Built with React, Express, and MongoDB. The frontend runs on Vercel and the API runs on Render.

> The API is on Render's free tier, so the first request after a quiet period can take 30–60 seconds to wake up.

---

## What it does

The app is built around one flow: keep inventory up to date, sell items, and keep a record of every bill.

- **Inventory** — add products with a name, SKU, category, price, stock, unit, tax rate, description, and optional image. Remove products you no longer sell.
- **Cart** — add items from inventory, adjust quantities, and get warned when stock runs out.
- **Tax and totals** — tax is calculated per item, with subtotal, tax, and grand total shown before checkout.
- **Customer details** — name and mobile number are required on every bill.
- **Payments** — record cash, UPI, card, or other. Cash checks out immediately; other methods ask you to confirm the payment first.
- **Bills** — every checkout creates a numbered bill with a receipt view and a history of past bills.
- **Stock safety** — stock is decremented atomically, and a failed checkout rolls back any stock that was already reduced.

This is a single-shop tool. There is no login or multi-user support, and payments are recorded for the bill — no payment gateway is connected.

---

## Tech stack

| Layer | Stack |
| --- | --- |
| Frontend | React 18, Vite |
| Backend | Node.js, Express 4 |
| Database | MongoDB with Mongoose |
| Hosting | Vercel (frontend), Render (backend) |
| Database hosting | MongoDB Atlas |

---

## Project structure

```text
billing agent/
├── client/                 React frontend
│   ├── src/
│   │   ├── App.jsx         Main UI and checkout flow
│   │   ├── api.js          API client
│   │   └── styles.css
│   ├── vercel.json         Vercel config (when Root Directory = client)
│   └── .env.example
├── server/                 Express API
│   ├── src/
│   │   ├── index.js        App entry, CORS, error handling
│   │   ├── config.js       Environment config
│   │   ├── models/         Item and Bill schemas
│   │   └── routes/         /api/items and /api/bills
│   └── .env.example
├── render.yaml             Render blueprint
└── vercel.json             Vercel config (when Root Directory = repo root)
```

---

## Running locally

### Prerequisites

- Node.js 20 or newer
- MongoDB running locally, or a MongoDB Atlas connection string
- npm

### 1. Clone the repository

```bash
git clone https://github.com/<your-username>/<your-repo>.git
cd "<your-repo>"
```

### 2. Start the backend

```bash
cd server
cp .env.example .env
npm install
npm run dev
```

The API starts on `http://localhost:5000`. You can check it at:

```text
http://localhost:5000/api/health
```

### 3. Start the frontend

Open a second terminal:

```bash
cd client
cp .env.example .env
npm install
npm run dev
```

Open `http://localhost:5173`. Requests to `/api` are proxied to the backend by Vite, so no CORS setup is needed for local development.

---

## Environment variables

### Frontend — `client/.env`

| Variable | What it does | Local value |
| --- | --- | --- |
| `VITE_API_URL` | API base used by the browser | `/api` |
| `VITE_PROXY_TARGET` | Backend origin for the Vite dev proxy | `http://localhost:5000` |

For production, `VITE_API_URL` must be the full backend URL, for example:

```env
VITE_API_URL=https://billing-new-agent.onrender.com/api
```

Vite reads this at **build time**, so you must redeploy after changing it.

### Backend — `server/.env`

| Variable | What it does | Example |
| --- | --- | --- |
| `PORT` | Port the API listens on | `5000` |
| `NODE_ENV` | Runtime mode | `development` |
| `MONGODB_URI` | MongoDB connection string | `mongodb://127.0.0.1:27017/billing_agent` |
| `CLIENT_ORIGIN` | Allowed frontend origins, comma-separated | `http://localhost:5173` |
| `ALLOW_VERCEL_PREVIEWS` | Allow `*.vercel.app` preview URLs | `true` |

On Render, `PORT` is set automatically. Use a MongoDB Atlas URI there — Render cannot reach your local MongoDB.

---

## API

All routes are under `/api`.

| Method | Route | Description |
| --- | --- | --- |
| `GET` | `/health` | Health check |
| `GET` | `/items` | List active items |
| `POST` | `/items` | Create an item |
| `PUT` | `/items/:id` | Update an item |
| `DELETE` | `/items/:id` | Delete an item |
| `GET` | `/bills` | List bills, newest first |
| `POST` | `/bills/checkout` | Validate stock, create a bill, and decrement stock |

Example checkout request:

```json
{
  "items": [{ "itemId": "66f1c2...", "qty": 2 }],
  "customerName": "Asha Rao",
  "customerPhone": "9876543210",
  "paymentMethod": "upi",
  "paymentDetails": "UPI ref 123456"
}
```

`paymentMethod` must be one of `cash`, `upi`, `card`, or `other`.

---

## Deployment

You need three things: MongoDB Atlas for the database, Render for the API, and Vercel for the frontend. Deploy the backend first so you have its URL when configuring the frontend.

### MongoDB Atlas

1. Create a free cluster and a database user.
2. Allow access from anywhere (`0.0.0.0/0`) if Render needs to connect.
3. Copy the connection string — this becomes `MONGODB_URI`.

### Backend on Render

1. Create a new **Blueprint** and select this repository.
2. `render.yaml` creates a web service from the `server/` directory.
3. Set these environment variables:

```env
MONGODB_URI=mongodb+srv://...
CLIENT_ORIGIN=https://billing-new-agent.vercel.app
ALLOW_VERCEL_PREVIEWS=true
```

4. Deploy and confirm `https://<your-service>.onrender.com/api/health` returns `{"ok":true}`.

### Frontend on Vercel

1. Import the repository into Vercel.
2. Keep the Root Directory as the repository root — the root `vercel.json` builds `client/`. If you prefer, set the Root Directory to `client`; the included `client/vercel.json` handles that case too.
3. Add the environment variable:

```env
VITE_API_URL=https://billing-new-agent.onrender.com/api
```

4. Deploy. After changing this value later, trigger a new deployment — existing builds keep the old URL.

Both `vercel.json` files also rewrite unknown paths to `index.html`, so refreshing the app does not return a 404.

---

## Troubleshooting

**`TypeError: ... .map is not a function`**

The frontend received HTML instead of JSON. `VITE_API_URL` is missing or wrong in Vercel. Set it to `https://<your-service>.onrender.com/api`, then redeploy. You can confirm the backend is healthy by opening `/api/items` directly — it should return a JSON array.

**CORS error in the browser**

Set `CLIENT_ORIGIN` on Render to your exact Vercel URL. Multiple origins can be comma-separated. Preview deployments are allowed automatically when `ALLOW_VERCEL_PREVIEWS=true`.

**`Cannot GET /api/items`**

Check that Render's Root Directory is `server` and the start command is `npm start`.

**`MONGODB_URI is required` or the API exits on startup**

The database connection failed. Use a MongoDB Atlas URI and make sure Render is allowed to connect.

**The first request is slow**

Render's free instance sleeps when idle. The first request wakes it up.

---

## Notes

- Bills are stored with a snapshot of item names, prices, and tax rates, so editing a product later does not change old bills.
- Deleting an item removes it from inventory but keeps it on existing bills.
- There is no authentication. Keep that in mind before exposing the app publicly with real business data.
