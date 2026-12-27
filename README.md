# Online Skardu

Online Skardu is an existing React/Vite storefront with an Express, MongoDB, and Mongoose API. The storefront includes product browsing and search, category and deal pages, customer accounts, cart and wishlist, order history, Stripe checkout, and a protected admin area.

## Requirements

- Node.js 20 or newer and npm
- MongoDB running locally or a MongoDB Atlas connection string
- A Stripe account and test keys to enable card checkout (optional for browsing and administration)

## Setup

Open **two Windows Command Prompt windows** from the project root.

### 1. Configure the backend

```cmd
cd backend
copy .env.example .env
```

Edit `backend\.env` and set:

| Variable | Purpose |
| --- | --- |
| `PORT` | API port (default `5000`) |
| `NODE_ENV` | Set to `development` locally and `production` when deployed |
| `FRONTEND_URL` | Allowed frontend origin; comma-separated origins are supported |
| `DB_URL` | MongoDB connection string, for example `mongodb://127.0.0.1:27017/online_skardu` |
| `JWT_SECRET_KEY` | Private random secret, at least 32 characters |
| `STRIPE_SECRET_KEY` | Private Stripe secret key; required for payment intents |
| `STRIPE_PUBLISHABLE_KEY` | Stripe publishable key; safe for client use |
| `SMTP_SERVICE`, `SMTP_MAIL`, `SMTP_PASSWORD` | Optional SMTP settings for password-reset email |
| `SUPER_ADMIN_NAME`, `SUPER_ADMIN_EMAIL`, `SUPER_ADMIN_PASSWORD` | One-time initial Super Admin setup; use a unique password of at least 12 characters |

Install backend dependencies and create the initial Super Admin:

```cmd
npm install
npm run create-super-admin
```

Start the API in development mode:

```cmd
npm run dev
```

The API waits for a successful MongoDB connection before listening. Its health endpoint is `http://localhost:5000/api/v1/health`.

### 2. Configure and start the frontend

In the second Command Prompt:

```cmd
cd frontend
copy .env.example .env
```

Set `VITE_API_BASE_URL` to the backend API URL. Configure `VITE_STRIPE_PUBLISHABLE_KEY` with the same public key as `STRIPE_PUBLISHABLE_KEY` to enable the Stripe Elements checkout.

```cmd
npm install
npm run dev
```

Open the Vite URL shown in the terminal (normally `http://localhost:5173`).

Do not put MongoDB credentials, JWT secrets, SMTP passwords, or Stripe secret keys in frontend environment variables. Do not commit `.env` files.

## Roles and access

- Public registration always creates a customer account; the submitted role is ignored.
- The initial Super Admin is created only with the backend `create-super-admin` setup command.
- A Super Admin can create admins and grant/revoke admin access in **Admin → Users**.
- Admin API routes verify the signed HTTP-only authentication cookie and role on the backend. Frontend route guards are only a UX layer.
- Customers can only access their own profile, cart, wishlist, and orders.

## API overview

All endpoints use `/api/v1`. Authentication uses an HTTP-only `token` cookie; browser requests include credentials.

| Area | Routes |
| --- | --- |
| Health | `GET /health` |
| Accounts | `POST /users/register-user`, `POST /users/login-user`, `GET /users/logout-user`, `GET /users/get-user/:id`, `PUT /users/update-user/:id`, `PUT /users/update-password/:id`, `POST /users/reset-password`, `POST /users/reset-password/:token` |
| Products | `GET /products/get-all-products` (supports `q`, `category`, `min`, `max`, `inStock`, and `sort`), `GET /products/product-detail/:id` |
| Product administration | `GET /products/manage`, `POST /products/create-product`, `PUT /products/update-product/:id`, `DELETE /products/delete-product/:id` |
| Categories | `GET /categories`, `POST /categories`, `DELETE /categories/:id` |
| Cart | `GET /cart`, `POST /cart/add`, `PUT /cart/update/:productId`, `DELETE /cart/remove/:productId`, `DELETE /cart/clear` |
| Wishlist | `GET /wishlist`, `POST /wishlist/add`, `DELETE /wishlist/remove/:productId`, `DELETE /wishlist/clear` |
| Orders | `POST /orders/create-order`, `GET /orders/my-orders`, `GET /orders/order-detail/:id` |
| Payments | `POST /payment/create-payment-intent`, `GET /payment/stripe-key` |
| Administration | `GET /admin/stats`, `GET /admin/users`, `GET /admin/orders`, `PUT /admin/orders/:id/status`, `POST /admin/admins`, `PUT /admin/users/:id/role` |
| Analytics | `POST /analytics/track`, `GET /analytics?from=<ISO date>&to=<ISO date>` |

Product images are uploaded through the admin product form and stored as data URLs in MongoDB. Stripe payments are disabled until both Stripe keys are configured. Analytics records page paths plus random pseudonymous visitor and session IDs; it does not store IP addresses or user-agent strings, and event records expire after one year.

## Validation

From `frontend`, run `npm run lint` and `npm run build`. From `backend`, run `npm test`. Live account, Stripe, and MongoDB endpoint checks require valid local environment configuration and a running MongoDB instance.
