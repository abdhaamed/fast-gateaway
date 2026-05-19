# FAST Gateway 🚀

API Gateway for FAST Fintech Microservices architecture. This service serves as the single entry point (`http://localhost:3000`) for the frontend and external clients, proxying requests to downstream services, validating JWT tokens, enforcing rate limits, and implementing security controls.

---

## 🛠️ Tech Stack & Features
- **Reverse Proxy Routing**: Configured using `http-proxy-middleware` to forward requests dynamically.
- **Interactive Swagger UI**: Interactive API documentation served directly at `http://localhost:3000/api-docs/`.
- **Global & Auth Rate Limiting**: Powered by `express-rate-limit` to prevent brute-force attacks.
- **Security Headers & CORS**: Managed using `helmet` and dynamic, allowlist-based `cors`.
- **JWT Verification & Header Forwarding**: Decodes client JWTs and safely injects internal `X-User-Id` / `X-User-Email` downstream.

---

## 🚀 Setup & Running Guide

### 1. Prerequisites
Ensure you have the following installed on your machine:
- [Node.js](https://nodejs.org/) (v18.x or higher recommended)
- [npm](https://www.npmjs.com/) (v9.x or higher)

### 2. Installation
Navigate to the `fast-gateway` directory and install the required dependencies:
```bash
cd fast-gateway
npm install
```

### 3. Environment Configuration
Copy the sample environment file and configure the values:
```bash
cp .env.example .env
```

Open the `.env` file and configure the variables:
```ini
PORT=3000
NODE_ENV=development

# JWT Secret (MUST match the key configured in the Auth Service)
JWT_SECRET=your_jwt_secret_key_here

# Shared Secret for Downstream Services (to prevent header spoofing)
INTERNAL_AUTH_SECRET=your_shared_internal_secret_here

# CORS Allowlist (Comma-separated values)
ALLOWED_ORIGINS=http://localhost:3000,http://localhost:3001

# Downstream Microservices Ports
AUTH_SERVICE_URL=http://localhost:3001
AGGREGATOR_SERVICE_URL=http://localhost:3002
FINANCE_SERVICE_URL=http://localhost:3003
ANALYTICS_SERVICE_URL=http://localhost:3004
```

### 4. Running the Service
* **Development Mode (with Hot Reloading)**:
  ```bash
  npm run dev
  ```
* **Production Mode**:
  ```bash
  npm start
  ```

---

## 📖 API Documentation (Swagger)
Once the API Gateway is running, you can open and test the interactive API documentation directly in your browser:
👉 **[http://localhost:3000/api-docs/](http://localhost:3000/api-docs/)**

From the Swagger UI, you can register new users, verify email addresses, authenticate, and explore request/response payloads easily.

---

## 🔒 Security Architecture
- **Inbound Header Stripping**: Gateway automatically removes `X-User-Id` and `X-User-Email` from incoming client headers to block spoofing attempts.
- **Trust Injection**: Forwarded requests contain the `X-Internal-Auth` header populated with `INTERNAL_AUTH_SECRET`. Downstream services verify this header to establish trusted communication.
- **Strict Auth Rate Limiter**: Accessing `/api/auth/login` is limited to prevent brute-force attacks.

---

## 🧪 Running Verification Tests
To run unit and proxy verification tests locally:
```bash
npm test
```
