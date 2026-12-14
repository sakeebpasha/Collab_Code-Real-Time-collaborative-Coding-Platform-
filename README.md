# CollabCode - Real-Time Collaborative Coding Platform
.
.
.
.
.
.


## 💻 Languages Used to Build This Project

- **JavaScript (`.js`)** — Backend server (Node.js & Express), REST API routes, Socket.io & Yjs real-time collaboration, security monitoring hooks, and build/lint configs (`vite.config.js`, `eslint.config.js`)
- **JSX / JavaScript XML (`.jsx`)** — React frontend UI components and pages (`client/src/`)
- **HTML (`.html`)** — Frontend entry document (`client/index.html`)
- **CSS (`.css`)** — Application styling and layout (`client/src/App.css`, `client/src/index.css`)
- **JSON (`.json`)** — Package manifests and dependency lockfiles (`package.json`, `package-lock.json`)
- **TOML (`.toml`)** — Deployment & redirect configuration (`netlify.toml`)
- **SVG / XML (`.svg`)** — Vector icons and assets (`client/public/`, `client/src/assets/`)
- **Markdown (`.md`)** — Project documentation (`README.md`, `client/README.md`)
- **NoSQL / MongoDB Query (via Mongoose)** — Database schemas and queries (`server/src/models/`)

## 🚀 How to Run the Project Locally

You need to run **two** separate development servers to get the application to work (Backend and Frontend). Make sure you have opened two separate terminal windows.

### 1. Run the Backend Server (Port 5000)
1. Open a terminal and navigate to the server folder:
   ```bash
   cd server
   ```
2. Make sure you install the packages if you haven't recently:
   ```bash
   npm install
   ```
3. Start the Node.js server using nodemon (auto-restarts on change):
   ```bash
   npx nodemon server.js
   ```
4. *It should show "Server running on port 5000" and connect to the local MongoDB database.*

### 2. Run the Frontend Application (Vite - Port 5173)
1. Open a **second** new terminal and navigate to the client folder:
   ```bash
   cd client
   ```
2. Ensure you have the client packages installed:
   ```bash
   npm install
   ```
3. Start the robust Vite development server:
   ```bash
   npm run dev
   ```
4. Open your browser and navigate to **[http://localhost:5173](http://localhost:5173)** to enter the app.

---

## 🛠️ Upcoming Errors / Debugging Agenda
Add your notes on bugs and errors to be fixed here so we can tackle them one by one when you are ready:

1. *[Add bug here...]*
2. *[Add bug here...]*
