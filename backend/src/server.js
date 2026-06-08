import express from 'express';
import http from 'http';
import { Server } from 'socket.io';
import cors from 'cors';
import dotenv from 'dotenv';
import connectDB from './config/db.js';

import authRoutes from './routes/authRoutes.js';
import userRoutes from './routes/userRoutes.js';
import adminRoutes from './routes/adminRoutes.js';
import socketHandler from './sockets/socketHandler.js';

// Load environment variables
dotenv.config();

// Connect to MongoDB
connectDB();

const app = express();
const server = http.createServer(app);

// Configure CORS for APIs
app.use(cors({
  origin: '*', // Allows connections from local client and staging sites
  methods: ['GET', 'POST', 'PUT', 'DELETE'],
  credentials: true
}));

// Body parser
app.use(express.json());

// REST Routes
app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);
app.use('/api/admin', adminRoutes);

// Health Check Route
app.get('/health', (req, res) => {
  res.json({ status: 'healthy', service: 'mafiaverse-api', timestamp: new Date() });
});

// Configure Socket.IO Server
const io = new Server(server, {
  cors: {
    origin: '*',
    methods: ['GET', 'POST'],
    credentials: true
  },
  pingTimeout: 60000,
  pingInterval: 25000
});

// Bind socket actions
socketHandler(io);

// Start listening
const PORT = process.env.PORT || 5001;
server.listen(PORT, () => {
  console.log(`🚀 MafiaVerse server running in ${process.env.NODE_ENV || 'development'} mode on port ${PORT}`);
});
