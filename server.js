const express = require('express');
const config = require('./config');
const mockData = require('./mock_data');
const aiService = require('./ai_service');

const app = express();
app.use(express.json());

// Serve frontend assets from the public directory
app.use(express.static('public'));

// Keep track of the active radio logs in memory for the demo session
let currentRadioLogs = [...mockData.radioLogs];

// Endpoints:

// 1. Accessibility route generator (RAG-backed)
app.post('/api/accessibility', async (req, res) => {
  const { userProfile, language, startLocation, destination } = req.body;
  if (!userProfile || !language || !startLocation || !destination) {
    return res.status(400).json({ error: "Missing required parameters" });
  }

  try {
    const routeDescription = await aiService.generateAccessibilityRoute(
      userProfile,
      language,
      startLocation,
      destination
    );
    res.json({ route: routeDescription });
  } catch (error) {
    console.error("API Error in /api/accessibility:", error);
    res.status(500).json({ error: "Failed to generate accessibility route guidance" });
  }
});

// 2. Fetch live radio log feed
app.get('/api/radio-chatter', (req, res) => {
  res.json(currentRadioLogs);
});

// 3. Post a new raw radio transmission (Simulate live operations)
app.post('/api/radio-chatter', (req, res) => {
  const { channel, sender, message } = req.body;
  if (!channel || !sender || !message) {
    return res.status(400).json({ error: "Missing radio log data" });
  }

  const now = new Date();
  const timestamp = now.toTimeString().split(' ')[0]; // HH:MM:SS
  const newLog = { timestamp, channel, sender, message };
  currentRadioLogs.push(newLog);

  // Maintain max 20 logs for local demo memory
  if (currentRadioLogs.length > 20) {
    currentRadioLogs.shift();
  }

  res.status(201).json(newLog);
});

// 4. Summarize operational radio chatter (Operational Intelligence)
app.get('/api/radio-summary', async (req, res) => {
  try {
    const summary = await aiService.generateRadioSummary(currentRadioLogs);
    res.json(summary);
  } catch (error) {
    console.error("API Error in /api/radio-summary:", error);
    res.status(500).json({ error: "Failed to summarize operations chatter" });
  }
});

// 5. Get CCTV camera streams
app.get('/api/cctv', (req, res) => {
  res.json(mockData.CCTV_CAMERAS);
});

// 6. CCTV decision support (Control Room Copilot)
app.post('/api/cctv/analyze', async (req, res) => {
  const { cameraId } = req.body;
  const camera = mockData.CCTV_CAMERAS.find(c => c.id === cameraId);
  if (!camera) {
    return res.status(404).json({ error: "Camera feed not found" });
  }

  try {
    const recommendation = await aiService.analyzeCCTVBottleneck(camera);
    res.json({ cameraId, cameraName: camera.location, ...recommendation });
  } catch (error) {
    console.error("API Error in /api/cctv/analyze:", error);
    res.status(500).json({ error: "Failed to generate decision support analysis" });
  }
});

// 7. Human-in-the-Loop Broadcast Alert (Action Execution Gate)
app.post('/api/broadcast-alert', (req, res) => {
  const { alertType, language, customText, requiresApproval } = req.body;
  
  if (requiresApproval) {
    // If the client hasn't checked "Approved", block execution
    return res.status(403).json({ 
      success: false, 
      error: "UNAUTHORIZED: This action requires human operator approval." 
    });
  }

  // Retrieve translation from safe templates if matching type exists
  let messageText = customText;
  if (mockData.SAFETY_ALERTS_TEMPLATES[alertType]) {
    messageText = mockData.SAFETY_ALERTS_TEMPLATES[alertType][language] || mockData.SAFETY_ALERTS_TEMPLATES[alertType]['EN'];
  }

  console.log(`[BROADCAST APPROVED] Broadcasting localized alert: "${messageText}"`);

  res.json({
    success: true,
    timestamp: new Date().toTimeString().split(' ')[0],
    broadcastedMessage: messageText
  });
});

app.listen(config.PORT, () => {
  console.log(`===========================================================`);
  console.log(` FIFA WORLD CUP 2026 STADIUM OPERATIONS PLATFORM ONLINE`);
  console.log(` Host Venue: BC Place Stadium, Vancouver`);
  console.log(` Running on: http://localhost:${config.PORT}`);
  console.log(` Mode: ${config.IS_MOCK_AI ? "MOCK AI (No API Key)" : "LIVE GEMINI API"}`);
  console.log(`===========================================================`);
});
