// client.js - Front-End Logic for VenueCore Stadium Dashboard

let selectedCameraId = null;

document.addEventListener("DOMContentLoaded", () => {
  initLiveClock();
  checkApiStatus();
  fetchRadioLogs();
  fetchCCTVFeeds();

  // Button Listeners
  document.getElementById("btn-get-route").addEventListener("click", getAccessibilityRoute);
  document.getElementById("btn-digest-radio").addEventListener("click", getRadioLogsSummary);
  document.getElementById("btn-send-sim").addEventListener("click", sendSimulatedRadioLog);
  document.getElementById("btn-execute-action").addEventListener("click", executeApprovedAction);

  // Checkbox HITL Listener
  document.getElementById("hitl-auth-check").addEventListener("change", handleHitlCheckboxChange);
});

// 1. Live Header Clock
function initLiveClock() {
  const timeEl = document.getElementById("live-time");
  setInterval(() => {
    const now = new Date();
    timeEl.innerHTML = `<i class="mini-icon" data-lucide="clock"></i> ${now.toLocaleTimeString()} PST`;
    if (window.lucide) window.lucide.createIcons();
  }, 1000);
}

// 2. Check API Status & Update Header Pill
async function checkApiStatus() {
  const pillEl = document.getElementById("api-status-pill");
  const textEl = document.getElementById("api-status-text");

  try {
    // We check configuration by calling a simple endpoint or analyzing response properties
    const res = await fetch("/api/cctv");
    if (res.ok) {
      // In this demo, we can check server configuration status. 
      // For simplicity, we make a dynamic inquiry or use a standard active state.
      pillEl.className = "status-pill status-active";
      textEl.innerText = "System Online";
    }
  } catch (err) {
    pillEl.className = "status-pill status-loading";
    textEl.innerText = "Connection Failed";
  }
}

// 3. Accessibility RAG Route Guidance
async function getAccessibilityRoute() {
  const profile = document.getElementById("fan-profile").value;
  const start = document.getElementById("fan-start").value;
  const dest = document.getElementById("fan-dest").value;
  const lang = document.getElementById("fan-lang").value;
  const outputBox = document.getElementById("route-output-box");

  outputBox.innerHTML = `
    <div style="display: flex; flex-direction: column; align-items: center; justify-content: center; height: 140px; color: var(--text-muted);">
      <div class="pulse-dot" style="margin-bottom: 8px; width: 12px; height: 12px; background-color: var(--accent-info);"></div>
      <span>Querying Local RAG Vector Store & Generating step-free route...</span>
    </div>
  `;

  try {
    const response = await fetch("/api/accessibility", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ userProfile: profile, language: lang, startLocation: start, destination: dest })
    });

    const data = await response.json();
    if (response.ok && data.route) {
      outputBox.innerHTML = formatRouteText(data.route);
    } else {
      outputBox.innerHTML = `<p style="color: var(--accent-danger);">Error generating accessibility path. Please contact Guest Services.</p>`;
    }
  } catch (error) {
    console.error("Accessibility Route Error:", error);
    outputBox.innerHTML = `<p style="color: var(--accent-danger);">Connection error. Stadium Local Offline mode active.</p>`;
  }
}

function formatRouteText(text) {
  // Translate standard markdown markers to HTML styling
  let formatted = text
    .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
    .replace(/\*(.*?)\*/g, '<em>$1</em>')
    .replace(/\n/g, '<br>')
    .replace(/(\d\.\s)/g, '<strong>$1</strong>')
    .replace(/\[Grounded in: (.*?)\]/gi, '<span style="display: block; font-size: 10px; color: var(--accent-neon); margin-top: 8px; border-top: 1px dashed var(--border-glow); padding-top: 6px;">🎯 Grounded in Vector DB: $1</span>');
  return `<div>${formatted}</div>`;
}

// 4. Live Radio Logs & Incidents Feed
async function fetchRadioLogs() {
  const container = document.getElementById("radio-logs-stream");

  try {
    const res = await fetch("/api/radio-chatter");
    const logs = await res.json();

    container.innerHTML = "";
    if (logs.length === 0) {
      container.innerHTML = `<div class="empty-state">No transmissions logged</div>`;
      return;
    }

    logs.forEach(log => {
      const logCard = document.createElement("div");
      logCard.className = "radio-log-card";
      
      const channelClass = `channel-${log.channel.toLowerCase()}`;
      const channelLabel = log.channel.replace("_", " ");

      logCard.innerHTML = `
        <div class="radio-header-meta">
          <span class="log-sender"><i data-lucide="user" style="width: 10px; height: 10px; display:inline; margin-right:3px;"></i>${log.sender}</span>
          <span class="log-channel ${channelClass}">${channelLabel}</span>
          <span class="log-time">${log.timestamp}</span>
        </div>
        <div class="log-msg">${log.message}</div>
      `;
      container.appendChild(logCard);
    });

    if (window.lucide) window.lucide.createIcons();
    container.scrollTop = container.scrollHeight; // Auto-scroll to latest logs
  } catch (error) {
    console.error("Error fetching radio logs:", error);
  }
}

// Post Simulated Radio Logs to Server
async function sendSimulatedRadioLog() {
  const channel = document.getElementById("sim-channel").value;
  const senderInput = document.getElementById("sim-sender");
  const messageInput = document.getElementById("sim-message");

  const sender = senderInput.value.trim() || "SEC_ROVER_5";
  const message = messageInput.value.trim();

  if (!message) return;

  try {
    const res = await fetch("/api/radio-chatter", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ channel, sender, message })
    });

    if (res.ok) {
      messageInput.value = "";
      await fetchRadioLogs();
    }
  } catch (err) {
    console.error("Error sending log transmission:", err);
  }
}

// 5. Operational Intelligence AI Summarizer
async function getRadioLogsSummary() {
  const briefEl = document.getElementById("brief-box");
  briefEl.innerHTML = `
    <div style="display: flex; justify-content: center; gap: 8px; color: var(--text-muted);">
      <div class="pulse-dot" style="background-color: var(--accent-neon);"></div>
      <span>Generating AI Brief from chatter logs...</span>
    </div>
  `;

  try {
    const res = await fetch("/api/radio-summary");
    const summary = await res.json();

    let criticalListHtml = "";
    if (summary.criticalIncidents && summary.criticalIncidents.length > 0) {
      criticalListHtml = `
        <div class="brief-critical-list">
          <div style="font-size: 9.5px; font-weight: 700; color: var(--accent-danger); text-transform: uppercase; margin-bottom: 4px;">Active Severity Alerts:</div>
          ${summary.criticalIncidents.map(inc => `
            <div class="brief-critical-item">
              <span>⚠️ <strong>${inc.title}</strong></span>
              <span class="critical-sev-label">${inc.severity}</span>
            </div>
            <div style="font-size: 10px; margin-left: 12px; color: var(--text-muted); margin-bottom: 4px;">Status: ${inc.actionTaken}</div>
          `).join("")}
        </div>
      `;
    }

    briefEl.innerHTML = `
      <div class="brief-content">
        <h5>Control Brief Summary</h5>
        <p class="brief-text">${summary.brief}</p>
        <div class="incident-stats-row">
          <span class="incident-pill danger"><i data-lucide="shield-alert" style="width:10px; height:10px;"></i> ${summary.incidentCount} Logged Alerts</span>
        </div>
        ${criticalListHtml}
      </div>
    `;

    if (window.lucide) window.lucide.createIcons();
  } catch (error) {
    console.error("Error parsing radio brief:", error);
    briefEl.innerHTML = `<p style="color: var(--accent-danger);">Connection timeout during AI operations summary.</p>`;
  }
}

// 6. CCTV Feed Selection & AI Copilot Analysis
async function fetchCCTVFeeds() {
  const container = document.getElementById("cctv-container");

  try {
    const res = await fetch("/api/cctv");
    const cameras = await res.json();

    container.innerHTML = "";
    cameras.forEach(cam => {
      const card = document.createElement("div");
      card.className = `cctv-card ${cam.status === "BOTTLENECK_ALERT" ? "selected" : ""}`;
      card.id = `card-${cam.id}`;
      card.addEventListener("click", () => selectCamera(cam));

      const badgeClass = cam.status === "BOTTLENECK_ALERT" ? "alert" : "normal";

      card.innerHTML = `
        <div class="cctv-video-sim">
          <div class="cctv-overlay-info">
            <span class="cctv-location">${cam.location}</span>
            <span class="cctv-rec"><div class="cctv-rec-dot"></div>REC</span>
          </div>
          <div class="cctv-video-content">
            <i data-lucide="eye"></i>
            <span>Feed ${cam.id.split("_")[1].toUpperCase()}</span>
          </div>
        </div>
        <div class="cctv-status-row">
          <span class="cctv-headcount">Flow count: <strong>${cam.headCount}</strong></span>
          <span class="cctv-badge ${badgeClass}">${cam.status.replace("_", " ")}</span>
        </div>
      `;
      container.appendChild(card);
    });

    if (window.lucide) window.lucide.createIcons();

    // Select the bottleneck camera automatically on load
    const bottleneckCamera = cameras.find(c => c.status === "BOTTLENECK_ALERT");
    if (bottleneckCamera) {
      selectCamera(bottleneckCamera);
    }
  } catch (error) {
    console.error("CCTV Fetch Error:", error);
  }
}

async function selectCamera(camera) {
  // Highlight card
  document.querySelectorAll(".cctv-card").forEach(c => c.classList.remove("selected"));
  const card = document.getElementById(`card-${camera.id}`);
  if (card) card.classList.add("selected");

  selectedCameraId = camera.id;

  const copilotCard = document.getElementById("cctv-copilot-card");
  copilotCard.classList.remove("hidden");

  // Loading state in Copilot
  document.getElementById("copilot-camera-title").innerText = `${camera.location} - Decision Copilot`;
  document.getElementById("copilot-analysis-text").innerHTML = `<em>Querying GenAI Decision Copilot for ${camera.location}...</em>`;
  document.getElementById("copilot-actions-list").innerHTML = "";
  
  // Clear human authorization state
  document.getElementById("hitl-auth-check").checked = false;
  const executeBtn = document.getElementById("btn-execute-action");
  executeBtn.classList.add("disabled");
  executeBtn.disabled = true;

  try {
    const res = await fetch("/api/cctv/analyze", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ cameraId: camera.id })
    });
    
    const analysis = await res.json();
    
    document.getElementById("copilot-analysis-text").innerText = analysis.analysis;
    
    const listEl = document.getElementById("copilot-actions-list");
    listEl.innerHTML = "";
    analysis.actionSteps.forEach(step => {
      const li = document.createElement("li");
      li.innerText = step;
      listEl.appendChild(li);
    });

    // Load pre-drafted warnings
    document.getElementById("announcement-en").innerText = analysis.draftAnnouncementEN;
    document.getElementById("announcement-es").innerText = analysis.draftAnnouncementES;

  } catch (error) {
    console.error("Error analyzing CCTV feed:", error);
    document.getElementById("copilot-analysis-text").innerText = "Unable to fetch Copilot analysis due to server/model error.";
  }
}

// 7. Human-in-the-Loop Validation & Actions
function handleHitlCheckboxChange(e) {
  const executeBtn = document.getElementById("btn-execute-action");
  if (e.target.checked) {
    executeBtn.classList.remove("disabled");
    executeBtn.disabled = false;
  } else {
    executeBtn.classList.add("disabled");
    executeBtn.disabled = true;
  }
}

async function executeApprovedAction() {
  const isChecked = document.getElementById("hitl-auth-check").checked;
  if (!isChecked) {
    alert("Authorization Check required before deploying stadium response actions.");
    return;
  }

  const enText = document.getElementById("announcement-en").innerText;
  const esText = document.getElementById("announcement-es").innerText;

  try {
    const res = await fetch("/api/broadcast-alert", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        alertType: "CONGESTION_WARNING",
        language: "EN",
        customText: `EN: ${enText} | ES: ${esText}`,
        requiresApproval: false // User manually checked the box, so we pass authorization validation
      })
    });

    const data = await res.json();
    if (res.ok && data.success) {
      appendAuditLog(data.timestamp, data.broadcastedMessage);
      
      // Reset state
      document.getElementById("hitl-auth-check").checked = false;
      const executeBtn = document.getElementById("btn-execute-action");
      executeBtn.classList.add("disabled");
      executeBtn.disabled = true;
      
      alert("ACTION DEPLOYED: Alert broadcasted successfully to all dynamic signage panels.");
    }
  } catch (err) {
    console.error("Action Deployment Error:", err);
  }
}

function appendAuditLog(timestamp, message) {
  const container = document.getElementById("broadcast-audit-log");
  const emptyEl = container.querySelector(".audit-empty");
  if (emptyEl) emptyEl.remove();

  const entry = document.createElement("div");
  entry.className = "audit-entry";
  entry.innerHTML = `<span class="audit-time">[${timestamp}]</span> <strong>BROADCAST DEPLOYED:</strong> ${message}`;
  
  container.insertBefore(entry, container.firstChild);
}
