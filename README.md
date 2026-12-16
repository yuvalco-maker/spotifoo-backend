# Spotifoo

A full-stack Spotify clone: browse and play music, build playlists, like songs, and see changes from other users live. It works on desktop and phone.

Songs stream from YouTube, and search covers all of YouTube. Playlists, likes and users are stored in MongoDB, and edits reach other users' open tabs over WebSockets.

**This repo is the server.** It's the Express + MongoDB + socket.io backend, and it also serves the app itself: `public/` holds the production build of the React frontend, whose source is kept in a separate private repo. One server, one URL.

![Playlist page on desktop](docs/screenshots/desktop-playlist.png)

## Features

- **Player**
  - play, pause, next and previous
  - seek bar, volume, shuffle, repeat (off / all / one)
  - a play queue: "Add to queue", with drag & drop to reorder it, or to move songs between "Next in queue" and the playlist's upcoming songs
  - music keeps playing while you move between pages
- **Search**
  - search all of YouTube as you type: debounced, with results cached to save API quota
  - a song page with the song's lyrics
- **Playlists**
  - create, rename, upload a cover image, add and remove songs, delete
  - drag & drop to reorder your own playlist: saved, and live for anyone viewing it
  - search for songs to add from inside your own playlist
  - only the owner can edit a playlist, and the server enforces that
- **Your Library**
  - Liked Songs, your playlists, and playlists you've saved
  - search it by playlist name or creator
  - sort by Recents, Recently added, Alphabetical or Creator
  - "Recently played" is per account: each user's own play history
- **Browse**
  - 12 genres, each with a page that loads more songs as you scroll
  - home page shelves and genre filter chips
- **Accounts**
  - Spotify-style multi-step sign up and log in
  - a profile page with a photo upload
  - logged out, the save buttons show a "Log in to…" prompt
- **Live updates** (socket.io)
  - when a playlist is renamed, edited or deleted, everyone looking at it sees the change
  - your library stays in sync across your tabs
- **Layout**
  - resizable side panels, a collapsible library, and a Now Playing / Queue panel
  - a phone layout: bottom tabs, a mini player, and a full-screen player

| Home | Queue | Browse |
|---|---|---|
| ![Home](docs/screenshots/desktop-home.png) | ![Queue](docs/screenshots/desktop-queue.png) | ![Browse](docs/screenshots/desktop-browse.png) |

| Phone: playlist | Phone: full-screen player |
|---|---|
| <img src="docs/screenshots/phone-playlist.png" width="260" alt="Playlist on a phone"> | <img src="docs/screenshots/phone-player.png" width="260" alt="Full-screen player on a phone"> |

## Tech stack

| | |
|---|---|
| **Frontend** | React 18, Redux, React Router 6, Vite, plain CSS (nesting, grid, container queries) |
| **Backend** | Node.js, Express 5, MongoDB (native driver), socket.io |
| **Auth** | bcrypt password hashing, plus an encrypted login cookie (cryptr) |
| **Services** | YouTube Data API v3 (search), YouTube IFrame player (playback), LRCLIB (lyrics), Cloudinary (image uploads) |

## How it works

### Frontend services
- Every data service has two versions: **local** (localStorage, with no server) and **remote** (the REST API).
- The `VITE_LOCAL` env var picks which one is used.
- Components only call `stationService`, `songService` and `userService`, so they work the same in both modes.

### The REST API
- `/api/auth`, `/api/user`, `/api/station` and `/api/song`.
- Each one is split into routes, a controller and a service.
- **Filtering happens in MongoDB:** search, genre tags, and "in my library" are query criteria and projections.
- **Permissions are checked on the server:**
  - Only the owner can update or delete a playlist; anyone else gets a 403.
  - Liked Songs can never be deleted.

### Live updates
- Every client joins socket.io rooms:
  - `station:<id>` for the playlist it's viewing
  - `user:<id>` for each of its own tabs
- After a write is saved, the server sends the new playlist to the rooms that care about it.
- **Echo prevention:** every request carries the tab's socket id in an `x-socket-id` header, and the server skips that tab. It already has the change.

### YouTube search, through the server
- The browser never calls YouTube: it asks `/api/youtube/search` and `/api/youtube/video/:id`, and the server calls the YouTube Data API with a key that only the server has (`YT_API_KEY`). The key is never in the browser's code.
- A YouTube search costs 100 of the 10,000 daily quota units, so:
  - **typing is debounced** (700 ms, minimum 3 characters)
  - **results are cached twice**: on the server (shared by everyone) and in the browser's localStorage
  - **song lengths come from a second call** (`videos`) that costs 1 unit
- When the daily quota runs out, the server answers 429 and the app shows "Search limit reached".

### Responsive layout
- **Three breakpoints:**
  - 1100px: the right panel turns into an overlay
  - 900px: the library collapses
  - 768px: the phone layout
- **Mostly CSS media and container queries.**
- **The mobile players live next to the YouTube player.** They share its playback state, so the music never restarts when the layout changes.

## Getting started

### Requirements
- Node.js 20.12 or newer (the server reads `.env` with `process.loadEnvFile`)
- a MongoDB database: [Atlas](https://www.mongodb.com/atlas) has a free tier

### 1. Install
```bash
npm install
```

### 2. Environment variables
Create a `.env` file (it's git-ignored):
```
MONGO_URL=mongodb+srv://...
DB_NAME=spotifoo_db
SECRET=some-long-random-string
PORT=3030
YT_API_KEY=...
```
`SECRET` encrypts the login cookie, so use a long random value. `YT_API_KEY` is a YouTube Data API v3 key; the server is the only one that uses it.

### 3. Fill the database
```bash
npm run seed            # 12 genres, 685 songs, 25 playlists (users are left alone)
```

### 4. Run
With `NODE_ENV=production` the server serves the app from `public/`:
```bash
npm run server:prod         # Windows
npm run server:prod:mac     # macOS / Linux
```
Then open http://localhost:3030.

`npm run dev` runs the API only, with nodemon and CORS open for the frontend's own dev server on :5173.

### Deploying
On a host like Render: build command `npm install`, start command `npm start`, and the same five variables plus `NODE_ENV=production`. MongoDB Atlas has to allow the host's connections (Network Access).

## Project structure
```
api/            auth, user, station, song, youtube - routes / controllers / services
services/       db, socket.io, logger, async local storage
middlewares/    requireAuth, optionalAuth, setupAls
config/         loads .env, the db settings
scripts/        seed-db.js
data/           the seed catalog (songs, genres, playlists)
public/         the frontend's production build (served in production)
docs/           the screenshots in this README
server.js       the Express app: the API routes, socket.io, and index.html for every other route
```
