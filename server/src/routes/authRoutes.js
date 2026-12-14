const express = require('express');
const router = express.Router();
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const mongoose = require('mongoose');

const JWT_SECRET = process.env.JWT_SECRET || 'super_secret_dev_key';

// In-memory mock storage for when MongoDB is offline
const mockUsers = [
  {
    id: 'usr_demo_1',
    username: 'Demo User 1',
    email: 'demo1@example.com',
    password: bcrypt.hashSync('password123', 10)
  },
  {
    id: 'usr_demo_2',
    username: 'Demo User 2',
    email: 'demo2@example.com',
    password: bcrypt.hashSync('password123', 10)
  },
  {
    id: 'usr_yash',
    username: 'yash',
    email: 'yash@example.com',
    password: bcrypt.hashSync('password123', 10)
  }
];

// Helper to check DB connection
const isDbConnected = () => mongoose.connection.readyState === 1;

// ── 1. POST /api/auth/register ───────────────────────────────────────────────
router.post('/register', async (req, res) => {
  try {
    const { username, email, password } = req.body;

    if (!username || !username.trim()) {
      return res.status(400).json({ error: 'Username is required' });
    }
    if (!email || !email.trim()) {
      return res.status(400).json({ error: 'Email is required' });
    }
    if (!password || password.length < 6) {
      return res.status(400).json({ error: 'Password must be at least 6 characters' });
    }

    const cleanUsername = username.trim();
    const cleanEmail = email.trim().toLowerCase();

    // Check in-memory store if DB is offline
    if (!isDbConnected()) {
      const existing = mockUsers.find(
        u => u.username.toLowerCase() === cleanUsername.toLowerCase() || u.email.toLowerCase() === cleanEmail
      );
      if (existing) {
        return res.status(400).json({ error: 'User with that email or username already exists' });
      }

      const salt = await bcrypt.genSalt(10);
      const hashedPassword = await bcrypt.hash(password, salt);
      const newMockUser = {
        id: `mock_${Date.now()}`,
        username: cleanUsername,
        email: cleanEmail,
        password: hashedPassword
      };
      mockUsers.push(newMockUser);

      const token = jwt.sign(
        { id: newMockUser.id, username: newMockUser.username, email: newMockUser.email },
        JWT_SECRET,
        { expiresIn: '7d' }
      );

      return res.status(201).json({
        token,
        user: { id: newMockUser.id, username: newMockUser.username, email: newMockUser.email }
      });
    }

    // Database flow
    const existingUser = await User.findOne({
      $or: [
        { email: cleanEmail },
        { username: { $regex: new RegExp(`^${cleanUsername}$`, 'i') } }
      ]
    });

    if (existingUser) {
      return res.status(400).json({ error: 'User with that email or username already exists' });
    }

    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    const newUser = new User({
      username: cleanUsername,
      email: cleanEmail,
      password: hashedPassword
    });

    await newUser.save();

    const token = jwt.sign(
      { id: newUser._id, username: newUser.username, email: newUser.email },
      JWT_SECRET,
      { expiresIn: '7d' }
    );

    return res.status(201).json({
      token,
      user: {
        id: newUser._id,
        username: newUser.username,
        email: newUser.email
      }
    });

  } catch (err) {
    console.error('Registration error:', err);
    res.status(500).json({ error: 'Server error during registration: ' + err.message });
  }
});

// ── 2. POST /api/auth/login ──────────────────────────────────────────────────
router.post('/login', async (req, res) => {
  try {
    const { email, username, identifier, password } = req.body;

    const loginKey = (email || username || identifier || '').trim();
    if (!loginKey) {
      return res.status(400).json({ error: 'Email or username is required' });
    }
    if (!password) {
      return res.status(400).json({ error: 'Password is required' });
    }

    const keyLower = loginKey.toLowerCase();

    // Check in-memory store if DB is offline
    if (!isDbConnected()) {
      const u = mockUsers.find(
        user => user.email.toLowerCase() === keyLower || user.username.toLowerCase() === keyLower
      );
      if (!u) {
        return res.status(400).json({ error: 'No user found with that email or username' });
      }

      const validPassword = await bcrypt.compare(password, u.password);
      if (!validPassword) {
        return res.status(400).json({ error: 'Incorrect password' });
      }

      const token = jwt.sign(
        { id: u.id, username: u.username, email: u.email },
        JWT_SECRET,
        { expiresIn: '7d' }
      );

      return res.json({
        token,
        user: { id: u.id, username: u.username, email: u.email }
      });
    }

    // Database flow (checks both email and username)
    const user = await User.findOne({
      $or: [
        { email: keyLower },
        { username: { $regex: new RegExp(`^${loginKey}$`, 'i') } }
      ]
    });

    if (!user) {
      return res.status(400).json({ error: 'No user found with that email or username' });
    }

    const validPassword = await bcrypt.compare(password, user.password);
    if (!validPassword) {
      return res.status(400).json({ error: 'Incorrect password' });
    }

    const token = jwt.sign(
      { id: user._id, username: user.username, email: user.email },
      JWT_SECRET,
      { expiresIn: '7d' }
    );

    return res.json({
      token,
      user: {
        id: user._id,
        username: user.username,
        email: user.email
      }
    });

  } catch (err) {
    console.error('Login error:', err);
    res.status(500).json({ error: 'Server error during login: ' + err.message });
  }
});

// ── 3. GET /api/auth/me — Validate session token ────────────────────────────
router.get('/me', async (req, res) => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({ error: 'No authorization token provided' });
    }

    const token = authHeader.split(' ')[1];
    const decoded = jwt.verify(token, JWT_SECRET);

    return res.json({
      user: {
        id: decoded.id,
        username: decoded.username,
        email: decoded.email
      }
    });
  } catch (err) {
    res.status(401).json({ error: 'Invalid or expired session token' });
  }
});

// ── 4. POST /api/auth/google — Google OAuth Login & Signup ───────────────────
const axios = require('axios');

router.post('/google', async (req, res) => {
  try {
    const { credential, isDemoGoogle, demoProfile } = req.body;

    let email = null;
    let name = null;
    let googleId = null;
    let picture = null;

    if (credential) {
      // Verify token with Google's public tokeninfo service
      try {
        const googleRes = await axios.get(`https://oauth2.googleapis.com/tokeninfo?id_token=${credential}`);
        const payload = googleRes.data;

        if (!payload || !payload.email) {
          return res.status(400).json({ error: 'Invalid Google credential token' });
        }

        email = payload.email.toLowerCase().trim();
        name = payload.name || payload.given_name || email.split('@')[0];
        googleId = payload.sub;
        picture = payload.picture || null;
      } catch (tokenErr) {
        console.error('Google token verification error:', tokenErr.response?.data || tokenErr.message);
        return res.status(401).json({ error: 'Google verification failed: ' + (tokenErr.response?.data?.error_description || tokenErr.message) });
      }
    } else if (isDemoGoogle && demoProfile) {
      // Instant preview demo fallback
      email = (demoProfile.email || 'google_user@gmail.com').toLowerCase().trim();
      name = demoProfile.name || 'Google Developer';
      googleId = 'google_demo_' + Date.now();
      picture = demoProfile.picture || null;
    } else {
      return res.status(400).json({ error: 'Google credential is required' });
    }

    // Clean username from name or email
    let baseUsername = name.replace(/[^a-zA-Z0-9_]/g, '').toLowerCase();
    if (baseUsername.length < 3) baseUsername = email.split('@')[0].replace(/[^a-zA-Z0-9_]/g, '');
    if (baseUsername.length < 3) baseUsername = 'user_' + Math.floor(1000 + Math.random() * 9000);

    // ── In-Memory store flow (when DB is offline) ──
    if (!isDbConnected()) {
      let existingMock = mockUsers.find(u => u.email === email);
      if (!existingMock) {
        existingMock = {
          id: `mock_g_${Date.now()}`,
          username: baseUsername,
          email,
          googleId,
          picture
        };
        mockUsers.push(existingMock);
      }

      const token = jwt.sign(
        { id: existingMock.id, username: existingMock.username, email: existingMock.email },
        JWT_SECRET,
        { expiresIn: '7d' }
      );

      return res.json({
        token,
        user: {
          id: existingMock.id,
          username: existingMock.username,
          email: existingMock.email,
          picture: existingMock.picture
        }
      });
    }

    // ── Database Flow (MongoDB) ──
    let user = await User.findOne({ email });

    if (!user) {
      // Ensure unique username
      let finalUsername = baseUsername;
      let counter = 1;
      while (await User.findOne({ username: finalUsername })) {
        finalUsername = `${baseUsername}${counter}`;
        counter++;
      }

      user = new User({
        username: finalUsername,
        email,
        googleId,
        picture
      });

      await user.save();
    } else if (!user.googleId && googleId) {
      // Link Google ID if not already linked
      user.googleId = googleId;
      if (picture && !user.picture) user.picture = picture;
      await user.save();
    }

    const token = jwt.sign(
      { id: user._id, username: user.username, email: user.email },
      JWT_SECRET,
      { expiresIn: '7d' }
    );

    return res.json({
      token,
      user: {
        id: user._id,
        username: user.username,
        email: user.email,
        picture: user.picture
      }
    });

  } catch (err) {
    console.error('Google auth route error:', err);
    res.status(500).json({ error: 'Server error during Google authentication: ' + err.message });
  }
});

module.exports = router;
