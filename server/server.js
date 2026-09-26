const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const http = require('http');
const { Server } = require('socket.io');
const { YSocketIO } = require('y-socket.io/dist/server');
require('dotenv').config();

const app = express();
const server = http.createServer(app);

// Initialize Socket.io
const io = new Server(server, {
  cors: {
    origin: process.env.FRONTEND_URL || '*',
    methods: ['GET', 'POST']
  }
});

// Initialize Yjs Socket.io Backend for CRDT Sync
const ysocketio = new YSocketIO(io);
ysocketio.initialize();

// Initialize Security Socket Handlers
const { registerSecuritySocket } = require('./src/sockets/securitySocket');
registerSecuritySocket(io);

// Middleware
app.use(cors({
  origin: process.env.FRONTEND_URL || '*',
  credentials: true
}));
app.use(express.json());

// Routes
const authRoutes     = require('./src/routes/authRoutes');
const executionRoutes = require('./src/routes/executionRoutes');
const aiRoutes       = require('./src/routes/aiRoutes');
const historyRoutes  = require('./src/routes/historyRoutes');
const securityRoutes = require('./src/routes/securityRoutes');
app.use('/api/auth', authRoutes);
app.use('/api/execute', executionRoutes);
app.use('/api/ai', aiRoutes);
app.use('/api/history', historyRoutes);
app.use('/api/security', securityRoutes);

app.get('/api/health', (req, res) => {
  res.json({ status: 'Platform is running perfectly!' });
});

// Socket.io standard connection handling for Custom Events (Presence, Chat)
io.on('connection', (socket) => {
  console.log('New client connected:', socket.id);

  // Presence logic
  socket.on('join-room-presence', ({ roomId, username, color }) => {
    socket.join(`presence-${roomId}`);
    console.log(`${username} joined presence room ${roomId}`);
    // Broadcast to others in the room
    socket.to(`presence-${roomId}`).emit('user-joined', { 
      socketId: socket.id, 
      username, 
      color 
    });
  });

  socket.on('cursor-move', ({ roomId, cursor, username, color }) => {
    socket.to(`presence-${roomId}`).emit('cursor-update', { 
      socketId: socket.id, 
      cursor, 
      username, 
      color 
    });
  });

  socket.on('send-chat', (data) => {
    socket.to(`presence-${data.roomId}`).emit('chat-message', data);
  });

  socket.on('toggle-lock', ({ roomId, isLocked }) => {
    console.log(`Room ${roomId} lock set to ${isLocked}`);
    socket.to(`presence-${roomId}`).emit('room-lock-changed', { isLocked });
  });

  socket.on('timer-action', ({ roomId, action, timeLeft }) => {
    socket.to(`presence-${roomId}`).emit('timer-updated', { action, timeLeft });
  });

  socket.on('disconnect', () => {
    console.log('Client disconnected:', socket.id);
  });
});

// Connect to MongoDB gracefully
mongoose.connect(process.env.MONGODB_URI, { serverSelectionTimeoutMS: 2000 })
  .then(() => {
    console.log('Connected to MongoDB');
  })
  .catch(err => {
    console.warn('⚠️ MongoDB connection failed (serverSelectionTimeout). Launching in IN-MEMORY MOCK mode.');
  });

// Always listen regardless of DB state
const PORT = process.env.PORT || 5000;
server.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
