# 🎬 Bingelyyy

Bingelyyy is a collaborative watchlist platform that helps friends, couples, and groups discover, organize, vote on, and track movies and TV shows together.

Instead of losing recommendations in chats, screenshots, notes apps, or your memory, Bingelyyy brings everything into one shared space where users can create watchlists, discuss content, vote on what to watch next, and track their viewing progress.

## Features

* 🎭 Collaborative Watchlists
* 🗳️ Voting System
* 💬 Comments & Discussions
* 📊 Watch Progress Tracking
* 🔔 Activity Notifications
* 🔍 Movie & TV Show Discovery
* 👤 Google Authentication
* ⚡ Real-Time Synchronization
* 🎨 Personalized Profiles

## Getting Started

First, clone the repository:

```bash
git clone https://github.com/your-username/bingelyyy.git
cd bingelyyy
```

Install dependencies:

```bash
npm install
```

Create a `.env.local` file and add the following variables:

```env
NEXT_PUBLIC_SUPABASE_URL=your_supabase_url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key
NEXT_PUBLIC_TMDB_API_KEY=your_tmdb_api_key
```

Run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open http://localhost:3000 with your browser to see the result.

You can start editing the application by modifying the files inside the `app` directory. Changes are reflected instantly during development.

## Tech Stack

* Next.js
* React
* TypeScript
* Tailwind CSS
* Supabase
* PostgreSQL
* Google OAuth
* TMDB API
* Resend

## Project Structure

```text
app/
├── dashboard/
├── watchlists/
├── profile/
├── settings/
├── components/
├── lib/
├── hooks/
├── services/
└── utils/
```

## Core Functionality

### Watchlists

Create personal or shared watchlists for movies and TV shows.

### Voting

Vote on titles and let the group decide what to watch next.

### Discussions

Comment on movies and discuss recommendations directly within watchlists.

### Progress Tracking

Track content as:

* To Watch
* Watching
* Watched

### Notifications

Receive updates when content is added, voted on, commented on, or shared.

## Learn More

To learn more about the technologies used in this project:

* Next.js Documentation
* Supabase Documentation
* TMDB API Documentation
* Tailwind CSS Documentation

.

## Future Improvements

* AI-Powered Recommendations
* Smart Group Suggestions
* Public Watchlists
* Browser Extension
* Movie Night Scheduling
* Streaming Platform Integrations

#

Built for movie lovers, binge-watchers, couples, roommates, and friend groups who spend more time deciding what to watch than actually watching it.
