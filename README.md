# Chat App

A Next.js AI chat application powered by the Groq API, built with TypeScript and Tailwind CSS.

## Features

- **Streaming responses** — tokens render as Groq generates them, with a Stop button to cancel mid-stream.
- **Multiple chat sessions** — a sidebar to create, switch, rename, and delete chats, persisted to `localStorage`.
- **Input validation & rate limiting** — requests are validated with zod and capped per-IP (20 req/min) on the API route.
- **Robustness** — per-request timeout and retry-with-backoff on transient Groq errors, structured JSON server logs, and a React error boundary around the UI.

> The rate limiter is in-memory, so it resets on server restart and isn't shared across multiple server instances. Swap in Redis/Upstash if you deploy behind more than one instance.

---

## Local Development

### 1. Install dependencies

```bash
npm install
```

### 2. Set up environment variables

Create a `.env.local` file in the root of the project:

```bash
GROQ_API_KEY=your_groq_api_key_here
```

Get your API key from [https://console.groq.com](https://console.groq.com)

### 3. Run the development server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

> **Note:** If accessing from another device on the same network (e.g. `192.168.29.186`), make sure `allowedDevOrigins` is set in `next.config.ts` (already configured).

---

## Deploy on Vercel

### Step 1 — Push code to GitHub

If not already done, push your project to a GitHub repository:

```bash
git init
git add .
git commit -m "initial commit"
git branch -M main
git remote add origin https://github.com/your-username/chat-app.git
git push -u origin main
```

### Step 2 — Install Vercel CLI (optional but recommended)

```bash
npm install -g vercel
```

### Step 3 — Login to Vercel

```bash
vercel login
```

This will open a browser window — log in with your email or GitHub account.

### Step 4 — Deploy

Run this command from inside the `chat-app` folder:

```bash
vercel
```

Vercel will ask a few questions:

| Question | Answer |
|---|---|
| Set up and deploy? | `Y` |
| Which scope? | Select your account |
| Link to existing project? | `N` (first time) |
| Project name? | `chat-app` (or any name) |
| In which directory is your code? | `./` |

After this, Vercel will build and deploy your app and give you a preview URL like:
`https://chat-app-xyz.vercel.app`

### Step 5 — Add Environment Variables on Vercel

Your `GROQ_API_KEY` is in `.env.local` which is **not** pushed to GitHub (and should never be). You must add it manually on Vercel.

**Option A — Via Vercel Dashboard:**

1. Go to [https://vercel.com/dashboard](https://vercel.com/dashboard)
2. Click on your `chat-app` project
3. Go to **Settings** → **Environment Variables**
4. Click **Add New**
5. Set:
   - **Name:** `GROQ_API_KEY`
   - **Value:** your actual Groq API key
   - **Environment:** Production, Preview, Development (select all)
6. Click **Save**

**Option B — Via Vercel CLI:**

```bash
vercel env add GROQ_API_KEY
```

It will prompt you to paste the value and select the environment.

### Step 6 — Redeploy after adding env variables

```bash
vercel --prod
```

This deploys to your production URL (e.g. `https://chat-app.vercel.app`).

---

## Vercel Dashboard Deployment (No CLI)

If you prefer not to use the CLI:

1. Go to [https://vercel.com/new](https://vercel.com/new)
2. Click **"Import Git Repository"**
3. Connect your GitHub account and select the `chat-app` repo
4. In the **"Environment Variables"** section, add `GROQ_API_KEY`
5. Click **Deploy**

Vercel will automatically build and deploy on every `git push` to `main`.

---

## Build & Check Locally Before Deploying

```bash
npm run build   # builds the production app
npm run start   # runs the production build locally on port 3000
```

Fix any TypeScript or build errors before deploying.

---

## Scripts

| Command | Description |
|---|---|
| `npm run dev` | Start development server |
| `npm run build` | Build for production |
| `npm run start` | Start production server |
| `npm run lint` | Run ESLint |
