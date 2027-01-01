# 🛒 Modern Full-Stack E-Commerce Platform

A full-stack e-commerce storefront and admin management platform built with **Next.js 16 (App Router)**, **React 19**, **TypeScript**, **Firebase (Auth & Firestore)**, **Stripe Checkout & Webhooks**, **Vercel Blob**, and **Tailwind CSS v4**.

---

## 🌟 Key Features

### 🛒 Customer Experience
- Dynamic storefront with multi-word category slug routing and featured product showcases
- Real-time smart search via `InstantSearchBar`
- Persistent shopping cart (`CartContextProvider`) with live stock & minimum order quantity checks
- Server-verified Stripe Checkout and automatic post-purchase cart clearing
- Full authentication flow (Sign Up, Sign In, Password Reset, and `HttpOnly` server session cookies)
- Customer order history scoped strictly on the server to the signed-in user

### 🛠️ Admin Dashboard
- Server-authorized Product CRUD with granular Vercel Blob image/thumbnail uploads and automatic Stripe product/price sync
- Idempotent Stripe webhook order processing, stock decrementing, and HTML-escaped Resend confirmation emails
- Order status management and customer role management protected by server-side admin verification and `firestore.rules`

### 🧪 Testing & Quality
- Unit & component tests with **Jest 30** and **React Testing Library**
- End-to-end browser tests with **Playwright**
- Strict TypeScript (`tsc --noEmit`) and **ESLint 9** flat configuration

---

## 🛠️ Tech Stack

- **Framework:** Next.js 16.5 (App Router, Turbopack, Server Actions)
- **UI & Styling:** React 19.3, Tailwind CSS v4, Radix UI / shadcn AlertDialog, Headless UI, Lucide & Heroicons, Sonner
- **Auth & Database:** Firebase Authentication, Cloud Firestore, Firebase Admin SDK (`verifyIdToken`)
- **Storage:** Vercel Blob
- **Payments & Email:** Stripe Checkout + Webhooks, Resend
- **Forms & Validation:** React Hook Form + Zod
- **Testing:** Jest & Playwright

---

## 🚀 Getting Started

### 1. Installation

```bash
git clone https://github.com/emirhanbayatli/ecommerce-store-nextjs.git
cd ecommerce-store-nextjs
npm install
```

### 2. Environment Variables

Copy `.env.example` to `.env.local` (or `.env`) and fill in your credentials:

```bash
cp .env.example .env.local
```

Required variables include Firebase web config (`NEXT_PUBLIC_PROJECT_ID`, `NEXT_PUBLIC_API_KEY`, etc.), `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`, `BLOB_READ_WRITE_TOKEN`, and `RESEND_API_KEY`. Deploy `firestore.rules` to your Firebase project to enforce database-level access control.

### 3. Development Server

```bash
npm run dev
```

Open `http://localhost:3000` in your browser.

### 4. Testing, Type-Checking & Linting

```bash
# Run unit & component tests (Jest)
npm test

# Run ESLint
npm run lint

# Run TypeScript compiler check
npx tsc --noEmit

# Run Playwright E2E tests
npm run test:e2e
```
