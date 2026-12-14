const express = require('express');
const router = express.Router();
const { AccessToken } = require('livekit-server-sdk');

router.get('/token', async (req, res) => {
  try {
    const { room, username } = req.query;

    if (!room || !username) {
      return res.status(400).json({ error: 'room and username are required query params' });
    }

    const apiKey = process.env.LIVEKIT_API_KEY || 'devkey';
    const apiSecret = process.env.LIVEKIT_API_SECRET || 'secret';
    const livekitUrl = process.env.LIVEKIT_URL || 'ws://127.0.0.1:7880';

    const at = new AccessToken(apiKey, apiSecret, {
      identity: username,
      ttl: '2h'
    });

    at.addGrant({
      room,
      roomJoin: true,
      canPublish: true,
      canSubscribe: true,
      canPublishData: true
    });

    const token = await at.toJwt();

    return res.json({
      token,
      url: livekitUrl,
      room,
      username
    });
  } catch (err) {
    console.error('Error generating LiveKit token:', err);
    res.status(500).json({ error: 'Failed to generate token: ' + err.message });
  }
});

module.exports = router;
