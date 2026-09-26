# CollabCode - Real-Time Collaborative Coding Platform

## 📊 Current Project Status (Completed up to Phase 3)

We have successfully completed the foundational architecture for the Real-Time Collaborative Coding Platform:

- ✅ **Phase 1: Setup & Premium UI** 
  - Complete Dark Theme design system.
  - Landing page with dynamic gradients, routing, and a clean user-login flow template.
  - Setup Node.js backend with basic MongoDB models.
  
- ✅ **Phase 2: Real-time Editor Synchronization**
  - Integrated `Monaco Editor` (VS Code Editor engine).
  - Wired editor with `Yjs` and `Socket.io` for true 0-latency Conflict-Free Replicated Data Types (CRDT).
  - Added live colored cursors for multiple concurrent users in the room.

- ✅ **Phase 3: Code Execution Engine**
  - Backend proxy endpoint `/api/execute/run` built to interface safely with the Judge0 API.
  - Integrated a Language Selector and "Run Code" trigger.
  - Integrated the Resizable Output Terminal.
  - *Note: It currently utilizes a Mock response until you provide a true Judge0 API key in `server/.env`.*

**Remaining Phases (To do later):**
- **Phase 4:** Interview Mode (Timer, role restrictions, lock states).
- **Phase 5:** Gemini AI Evaluation.
- **Phase 6:** Polish, real-time chat, and database session saving.

---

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
