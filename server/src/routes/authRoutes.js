const express = require('express');
const router = express.Router();
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const mongoose = require('mongoose');

// In-memory mock storage for when MongoDB is offline
const mockUsers = [];

// Register
router.post('/register', async (req, res) => {
  try {
    const { username, email, password } = req.body;

    // Check DB state
    if (mongoose.connection.readyState !== 1) {
      if (mockUsers.find(u => u.email === email || u.username === username)) {
        return res.status(400).json({ error: 'User with that email or username already exists' });
      }
      const token = jwt.sign({ id: 'mock123', username }, process.env.JWT_SECRET || 'secret', { expiresIn: '7d' });
      const salt = await bcrypt.genSalt(10);
      const hashedPassword = await bcrypt.hash(password, salt);
      const user = { username, email, password: hashedPassword };
      mockUsers.push(user);
      return res.status(201).json({ token, user: { id: 'mock123', username, email } });
    }

    // Check if user exists
    const existingUser = await User.findOne({ $or: [{ email }, { username }] });
    if (existingUser) {
      return res.status(400).json({ error: 'User with that email or username already exists' });
    }

    // Hash password
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    // Create new user
    const newUser = new User({
      username,
      email,
      password: hashedPassword
    });

    await newUser.save();

    // Generate JWT
    const token = jwt.sign(
      { id: newUser._id, username: newUser.username },
      process.env.JWT_SECRET,
      { expiresIn: '7d' }
    );

    res.status(201).json({
      token,
      user: {
        id: newUser._id,
        username: newUser.username,
        email: newUser.email
      }
    });

  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error during registration' });
  }
});

// Login
router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;

    // Check DB state
    if (mongoose.connection.readyState !== 1) {
      const u = mockUsers.find(user => user.email === email);
      if (!u) return res.status(400).json({ error: 'Invalid credentials' });
      const validPassword = await bcrypt.compare(password, u.password);
      if (!validPassword) return res.status(400).json({ error: 'Invalid credentials' });
      const token = jwt.sign({ id: 'mock123', username: u.username }, process.env.JWT_SECRET || 'secret', { expiresIn: '7d' });
      return res.json({ token, user: { id: 'mock123', username: u.username, email: u.email } });
    }

    // Check if user exists
    const user = await User.findOne({ email });
    if (!user) {
      return res.status(400).json({ error: 'Invalid credentials' });
    }

    // Validate password
    const validPassword = await bcrypt.compare(password, user.password);
    if (!validPassword) {
      return res.status(400).json({ error: 'Invalid credentials' });
    }

    // Generate JWT
    const token = jwt.sign(
      { id: user._id, username: user.username },
      process.env.JWT_SECRET,
      { expiresIn: '7d' }
    );

    res.json({
      token,
      user: {
        id: user._id,
        username: user.username,
        email: user.email
      }
    });

  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error during login' });
  }
});

module.exports = router;
