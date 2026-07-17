# This is done for Vitural-promt Wars for event just using single promt in antigravity


# VenueCore // FIFA World Cup 2026 Stadium Operations Platform

VENUECORE is a GenAI-enabled stadium operations and spectator experience dashboard. It utilizes grounded RAG accessibility guidance, operational radio log digests, and CCTV visual bottleneck copilot recommendations with a safety-gated Human-in-the-Loop workflow.

## 🚀 Setup & Run Instructions

### 1. Prerequisites
Ensure you have [Node.js](https://nodejs.org/) (v18+) installed.

### 2. Installation
Navigate to the project directory and install the package dependencies:
```bash
npm install
```

### 3. Configure Gemini API Key (Optional)
Open the `.env` file in the root directory and add your Google Gemini API key:
```env
GEMINI_API_KEY=your_actual_gemini_api_key_here
PORT=3000
```
*Note: If no API key is provided, the platform automatically starts in **Mock AI Mode**. All UI dashboards, accessibility RAG lookups, CCTV safety analytics, and radio chatter digests remain fully active and use simulated model responses.*

### 4. Running the Project

#### Run Automated Offline Tests
Verify the backend routing and RAG search logic:
```bash
node verify.js
```

#### Start the Server
Launch the server in development mode:
```bash
node server.js
```

#### Access the Dashboard
Open your browser and navigate to:
**[http://localhost:3000](http://localhost:3000)**

---

## 📁 File Structure

```text
hacktoskill/
├── .env                  # Configuration keys and ports
├── config.js             # Environment loader and fallback gatekeeper
├── mock_data.js          # Ground-truth RAG documents, radio logs, cctv feeds
├── ai_service.js         # RAG query retrieval and Gemini API orchestration
├── server.js             # Express.js REST API routes
├── verify.js             # Automated offline validation tests
├── package.json          # Node package definition
└── public/               # Frontend Assets
    ├── index.html        # App interface (Fan Simulator & Staff Console)
    ├── style.css         # Glassmorphism dark-theme stylesheets
    └── client.js         # Front-end AJAX, DOM and approval handlers
```

---

## 🏟️ Core pillars implemented

1. **Accessibility Wayfinding (Pillar 3)**: Dynamically generates step-free routes for disabled and family guests, grounded in a local RAG vector document database.
2. **Operational Intelligence (Pillar 7)**: Digests raw radio chatter and identifies active critical incident types.
3. **Control Room Decision Support (Pillar 8)**: Analyzes CCTV camera congestion states and recommends mitigations, requiring Human-in-the-Loop approval before broadcasting.
