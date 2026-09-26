const express = require('express');
const router = express.Router();
const History = require('../models/History');
const mongoose = require('mongoose');

const mockHistory = [];

// Save a code snapshot
router.post('/save', async (req, res) => {
  try {
    const { roomId, username, code, language } = req.body;

    if (mongoose.connection.readyState !== 1) {
      const snapshot = { roomId, username, code, language, timestamp: new Date() };
      mockHistory.push(snapshot);
      return res.status(201).json({ message: 'Snapshot saved to Memory', snapshot });
    }

    const snapshot = new History({
      roomId,
      username,
      code,
      language
    });

    await snapshot.save();
    
    res.status(201).json({ message: 'Snapshot saved successfully', snapshot });
  } catch (err) {
    console.error('History Save Error:', err);
    res.status(500).json({ error: 'Failed to save code history snapshot' });
  }
});

// Fetch all snapshots for a room
router.get('/:roomId', async (req, res) => {
  try {
    if (mongoose.connection.readyState !== 1) {
      return res.json(mockHistory.filter(h => h.roomId === req.params.roomId).reverse().slice(0, 20));
    }

    const history = await History.find({ roomId: req.params.roomId })
                                 .sort({ timestamp: -1 })
                                 .limit(20); // Get latest 20 snapshots
    res.json(history);
  } catch (err) {
    console.error('History Fetch Error:', err);
    res.status(500).json({ error: 'Failed to fetch room history' });
  }
});

module.exports = router;
