# 🎬 Playverse

**Playverse** is a modern, full-featured video streaming web app inspired by platforms like YouTube — built with **Next.js 16 (App Router)**, **React 19**, and **TypeScript**. It combines a curated video catalog with **live YouTube Data API search**, a custom video player experience, and a polished, responsive UI with light/dark theming.

---

## ✨ Features

### 🏠 Home & Discovery
- **Featured carousel** highlighting top videos on the home page
- **Category filtering** — Trending, Hindi, English, Music, Gaming, Tech, Live, Cooking, Travel, Fitness, Education, Comedy, Bollywood, and more
- **Curated video catalog** (`data.ts`) with real YouTube video IDs, verified channels, view counts, and durations
- **Instant client-side search** across the local catalog by title or channel

### 🔍 Live YouTube Search
- Real-time video search powered by the **YouTube Data API v3**
- Advanced filters: **Sort by** (Relevance / Date / View count / Rating), **Upload date**, and **Duration**
- **Autocomplete suggestions** as you type, backed by a Next.js API route (`/api/suggestions`) that proxies Google's suggestion service
- Debounced input, keyboard navigation (Arrow keys, Enter, Escape) for the suggestions dropdown
- Graceful loading, empty, and error states

### ▶️ Video Watch Page
- Custom player built on the **YouTube IFrame Player API** (with automatic `<iframe>` fallback on error)
- **Resume playback** — watch progress is saved to `localStorage` and automatically resumed
- **Autoplay next video** with a 5-second countdown overlay (cancelable), plus a manual autoplay toggle
- **Mini-player mode** — the player shrinks into a floating widget when scrolled out of view (via `IntersectionObserver`)
- **Adaptive fullscreen** — true fullscreen support with automatic landscape lock on mobile devices when rotated
- Like / Dislike, Subscribe, Share, and **Save to Watchlist** actions
- Auto-generated video descriptions
- **Related videos** sidebar with live/duration badges
- Verified channel badges

### 🎨 UI / UX
- **Light & Dark theme** toggle, persisted to `localStorage` and applied pre-hydration (no flash of unstyled theme)
- Profile dropdown menu
- Quick-preview video modal from the home grid
- Fully responsive layout with custom, hand-crafted CSS (no UI framework dependency)
- Smooth animations and hover interactions throughout

### ⚙️ Engineering Highlights
- Built on **Next.js App Router** with dynamic routes (`/watch/[id]`)
- Type-safe end-to-end with **TypeScript**
- Code-splitting via `next/dynamic` (video modal is lazy-loaded)
- Custom React hooks (e.g. `useOrientationFullscreen`) encapsulating complex browser APIs
- Memoized filtering/search logic (`useMemo`, `useCallback`) for performance
- Serverless **API route** for suggestion proxying
- ESLint configured with the Next.js rule set

---

## 🛠️ Tech Stack

| Category         | Technology                        |
|-------------------|------------------------------------|
| Framework          | [Next.js 16](https://nextjs.org/) (App Router) |
| UI Library         | [React 19](https://react.dev/)     |
| Language           | [TypeScript 5](https://www.typescriptlang.org/) |
| Styling            | [Tailwind CSS 4](https://tailwindcss.com/) + custom CSS |
| External API       | [YouTube Data API v3](https://developers.google.com/youtube/v3) |
| Linting            | ESLint 9 (`eslint-config-next`)    |
| Fonts              | Sora & Inter (Google Fonts)        |

---

## 📁 Project Structure

```
playverse/
├── app/
│   ├── api/
│   │   └── suggestions/       # API route: YouTube search-suggestion proxy
│   ├── components/
│   │   ├── Description.tsx    # Expandable video description
│   │   ├── FeaturedCarousel.tsx
│   │   ├── FullscreenButton.tsx
│   │   └── VideoCard.tsx
│   ├── hooks/
│   │   └── useOrientationFullscreen.ts
│   ├── lib/
│   │   └── youtube.ts         # YouTube Data API client & helpers
│   ├── watch/[id]/
│   │   └── page.tsx           # Dynamic video watch page
│   ├── data.ts                # Curated video catalog & category list
│   ├── icons.tsx              # SVG icon components
│   ├── layout.tsx             # Root layout & metadata
│   ├── page.tsx                # Home page
│   └── globals.css            # Global styles & theme variables
├── public/                    # Static assets
├── next.config.ts
├── tsconfig.json
└── package.json
```

---

## 🚀 Getting Started

### Prerequisites
- Node.js 18.18+ (recommended: latest LTS)
- npm / yarn / pnpm / bun

### 1. Install dependencies
```bash
npm install
```

### 2. Configure environment variables
Create a `.env.local` file in the project root:

```bash
NEXT_PUBLIC_YT_API_KEY=your_youtube_data_api_v3_key
```

> Get a key from the [Google Cloud Console](https://console.cloud.google.com/) by enabling the **YouTube Data API v3**.

### 3. Run the development server
```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser to see the app.

---

## 📜 Available Scripts

| Command         | Description                          |
|------------------|----------------------------------------|
| `npm run dev`    | Start the development server           |
| `npm run build`  | Build the app for production           |
| `npm run start`  | Start the production server            |
| `npm run lint`   | Run ESLint checks                      |

---

## 🌐 Deployment

Playverse can be deployed on any platform that supports Next.js, such as [Vercel](https://vercel.com/new) (recommended):

1. Push the repository to GitHub/GitLab/Bitbucket
2. Import the project into Vercel
3. Add the `NEXT_PUBLIC_YT_API_KEY` environment variable in the Vercel project settings
4. Deploy 🚀

---

## 🤝 Contributing

Contributions, issues, and feature requests are welcome!
1. Fork the repository
2. Create your feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

---

## 📄 License

This project is available for personal and educational use. Add a license of your choice (e.g. MIT) if you plan to distribute it.

---

<p align="center">Built with ❤️ using Next.js, React & TypeScript</p>
