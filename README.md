# Billing Agent – Shop Billing & Inventory Management System

A simple and efficient billing and inventory management application designed to help small shop owners manage their products, maintain stock records, and generate customer bills from one place.

The **Billing Agent** provides a centralised way to handle everyday shop operations. Instead of maintaining product details and billing records manually, shop owners can manage inventory, process customer purchases, and keep track of transactions through an easy-to-use interface.

The application follows a full-stack architecture, with React handling the user interface, Express.js managing API requests and business logic, and MongoDB storing application data.

## ✨ Key Features

- **Product Management:** Add, view, update, and delete products from the inventory.
- **Inventory Management:** Maintain product details, pricing, and available stock.
- **Billing & Checkout:** Generate bills by processing customer purchases.
- **Bill Records:** Retrieve and maintain previously generated billing records.
- **RESTful API:** Structured backend APIs for communication between the frontend and backend.
- **Responsive Interface:** Built with React to provide a simple and user-friendly experience.
- **Database Integration:** MongoDB with Mongoose for storing and managing application data.

## 🛠️ Tech Stack

| Layer | Technologies |
|---|---|
| Frontend | React.js, Vite |
| Backend | Node.js, Express.js |
| Database | MongoDB, Mongoose |
| API Communication | REST APIs |
| Deployment | Vercel (Frontend), Render (Backend) |
| Version Control | Git, GitHub |

## 📂 Project Structure

```text
Billing-Agent/
│
├── client/                 # React frontend application
│   ├── src/
│   ├── public/
│   ├── .env.example
│   └── package.json
│
├── server/                 # Express backend application
│   ├── routes/
│   ├── models/
│   ├── controllers/
│   ├── .env.example
│   └── package.json
│
├── vercel.json             # Vercel deployment configuration
├── render.yaml             # Render deployment configuration
└── README.md
```

## ⚙️ Getting Started

Follow these steps to run the application locally.

### Prerequisites

Make sure you have the following installed:

- Node.js (LTS version recommended)
- npm
- MongoDB (local installation or MongoDB Atlas account)
- Git

### 1. Clone the Repository

```bash
git clone <YOUR_GITHUB_REPOSITORY_URL>
cd Billing-Agent
```

### 2. Backend Setup

Navigate to the server directory:

```bash
cd server
```

Create your environment file:

```bash
cp .env.example .env
```

Install dependencies:

```bash
npm install
```

Configure the environment variables in `server/.env` and start the backend:

```bash
npm run dev
```

The backend API will be available at:

```text
http://localhost:5000
```

### 3. Frontend Setup

Open another terminal and navigate to the client directory:

```bash
cd client
```

Create the environment file:

```bash
cp .env.example .env
```

Install dependencies:

```bash
npm install
```

Start the frontend:

```bash
npm run dev
```

The frontend will be available at:

```text
http://localhost:5173
```

The Vite development server proxies `/api` requests to the backend.

## 🔗 API Endpoints

The backend exposes the following REST API endpoints:

| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/health` | Check backend server status |
| GET | `/api/items` | Retrieve all inventory items |
| POST | `/api/items` | Add a new inventory item |
| PUT | `/api/items/:id` | Update an existing item |
| DELETE | `/api/items/:id` | Delete an inventory item |
| GET | `/api/bills` | Retrieve billing records |
| POST | `/api/bills/checkout` | Process checkout and generate a bill |

## 🔐 Environment Variables

Configure the following environment variables before running or deploying the application.

### Frontend – `client/.env`

| Variable | Description |
|---|---|
| `VITE_API_URL` | Backend API base URL. Use `/api` for local development and the deployed backend API URL in production. |
| `VITE_PROXY_TARGET` | Backend server origin used by the local Vite development proxy. |

Example:

```env
VITE_API_URL=/api
VITE_PROXY_TARGET=http://localhost:5000
```

### Backend – `server/.env`

| Variable | Description |
|---|---|
| `PORT` | Port on which the backend server runs. |
| `NODE_ENV` | Application environment (`development` or `production`). |
| `MONGODB_URI` | MongoDB connection string. |
| `CLIENT_ORIGIN` | Allowed frontend origin or comma-separated frontend origins. |
| `ALLOW_VERCEL_PREVIEWS` | Controls whether Vercel preview deployment URLs are allowed. |

Example:

```env
PORT=5000
NODE_ENV=development
MONGODB_URI=your_mongodb_connection_string
CLIENT_ORIGIN=http://localhost:5173
ALLOW_VERCEL_PREVIEWS=true
```

**Important:** Never commit `.env` files, database credentials, or other sensitive configuration values to GitHub.

## 🚀 Deployment

The application supports separate frontend and backend deployments.

### Frontend Deployment – Vercel

1. Push the project repository to GitHub.
2. Log in to [Vercel](https://vercel.com/).
3. Import your GitHub repository.
4. Keep the repository root as the Root Directory if using the root-level `vercel.json`.
5. Configure the production environment variable:

```env
VITE_API_URL=https://your-backend.onrender.com/api
```

6. Deploy the application.

The Vercel configuration includes a rewrite to `index.html` to support client-side routing and prevent 404 errors when refreshing application routes.

Alternatively, you can configure `client/` as the Root Directory and use the included `client/vercel.json`.

### Backend Deployment – Render

1. Log in to [Render](https://render.com/).
2. Select **New → Blueprint**.
3. Connect your GitHub repository.
4. Render uses the `render.yaml` configuration to create the backend service.
5. Configure the required environment variables:

```env
MONGODB_URI=your_mongodb_atlas_connection_string
CLIENT_ORIGIN=https://your-frontend.vercel.app
```

6. Deploy the backend service.

Render uses the following endpoint to check the backend health:

```text
/api/health
```

Once deployment is complete, copy your Render backend URL and update `VITE_API_URL` in the Vercel project settings. Redeploy the frontend to apply the updated configuration.

## 🔄 Application Workflow

The application follows a straightforward full-stack workflow:

1. The user interacts with the React frontend.
2. The frontend sends HTTP requests to the Express backend.
3. Express processes the incoming requests and executes the required application logic.
4. Mongoose communicates with MongoDB to retrieve or update inventory and billing information.
5. The backend returns the response to the frontend.
6. React updates the interface based on the response.

This separation of responsibilities makes the application easier to maintain, extend, and scale.

## 🎯 Project Objective

The main objective of Billing Agent is to simplify routine billing and inventory operations for small businesses.

By bringing product management, stock tracking, and billing into a single application, the project demonstrates how a full-stack web application can solve practical business problems.

It also provides hands-on implementation of frontend development, backend API design, database integration, and cloud deployment.

## 👨‍💻 Developer

**Abhishek Yadav**

- GitHub: [Abhishek91351](https://github.com/Abhishek91351)
- LinkedIn: [Connect with me](https://www.linkedin.com/in/abhishek-yadava/)

---

⭐ If you find this project useful, consider giving it a star on GitHub!
