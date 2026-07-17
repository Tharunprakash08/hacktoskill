// verify.js - Offline automated verification of the VenueCore system logic
const { searchRAG, generateAccessibilityRoute, generateRadioSummary, analyzeCCTVBottleneck } = require('./ai_service');
const { STADIUM_RAG_DOCS } = require('./mock_data');

console.log("=====================================================================");
console.log(" STARTING VENUECORE AUTOMATED OFFLINE LOGIC VERIFICATION");
console.log("=====================================================================");

let testsPassed = 0;
let testsFailed = 0;

function assert(condition, message) {
  if (condition) {
    console.log(`✅ [PASS] ${message}`);
    testsPassed++;
  } else {
    console.error(`❌ [FAIL] ${message}`);
    testsFailed++;
  }
}

// Test 1: RAG Vector Similarity Search
console.log("\n--- Testing RAG Local Keyword Similarity Search ---");
try {
  const matches = searchRAG("Gate E elevator route Section 214");
  assert(matches.length > 0, "Should retrieve relevant documents for Gate E Section 214");
  assert(matches[0].id === 'doc_seating_214' || matches[0].id === 'doc_gate_e', "First match should be Section 214 accessibility or Gate E documents");
} catch (e) {
  assert(false, `RAG Search failed: ${e.message}`);
}

// Test 2: AI Accessibility Route Generation (Grounded)
console.log("\n--- Testing AI Accessibility Route Generation (Mock/Grounded) ---");
try {
  generateAccessibilityRoute("Wheelchair User", "ES", "Gate E (Pacific Blvd)", "Section 214 (Wheelchair Seating Row)")
    .then(route => {
      assert(route.includes("Puerta E") || route.includes("Gate E"), "Spanish translation should be simulated or completed");
      assert(route.includes("[Grounded in:"), "Response must carry grounding references");
    })
    .catch(e => assert(false, `Accessibility generation promise rejected: ${e.message}`));
} catch (e) {
  assert(false, `Accessibility route service failed: ${e.message}`);
}

// Test 3: Operational Intelligence Summarizer
console.log("\n--- Testing Operational Intelligence Summarizer ---");
const testRadioLogs = [
  { timestamp: "12:00:00", channel: "FACILITIES", sender: "ENG_REP", message: "Elevator 4 is offline at Gate G." },
  { timestamp: "12:02:00", channel: "SECURITY", sender: "SEC_1", message: "Minor fan slip incident in Section 214." }
];

try {
  generateRadioSummary(testRadioLogs)
    .then(summary => {
      assert(typeof summary.brief === "string", "Summary brief should be a string description");
      assert(summary.incidentCount >= 0, "Incident count should be parsed");
      assert(summary.criticalIncidents.length > 0, "Should detect at least one active critical incident (elevator offline or fan slip)");
      const liftIncident = summary.criticalIncidents.find(i => i.title.toLowerCase().includes("elevator 4"));
      assert(liftIncident !== undefined, "Critical list should identify elevator offline");
    })
    .catch(e => assert(false, `Summary promise rejected: ${e.message}`));
} catch (e) {
  assert(false, `Summarizer service failed: ${e.message}`);
}

// Test 4: Decision Copilot
console.log("\n--- Testing CCTV Copilot Analysis ---");
const mockCamera = {
  id: "cam_gate_g_concourse",
  location: "Gate G - Inner Concourse",
  headCount: 890,
  congestionIndex: 8.7,
  lastImageDescription: "High crowd density at Gate G concourse bottleneck."
};

try {
  analyzeCCTVBottleneck(mockCamera)
    .then(suggestion => {
      assert(suggestion.alertLevel === "CRITICAL", "High congestion (>7.5) should trigger CRITICAL alert level");
      assert(suggestion.actionSteps.length > 0, "Should generate recommendation mitigation steps");
      assert(typeof suggestion.draftAnnouncementEN === "string", "Should generate English safety broadcast draft");
      assert(typeof suggestion.draftAnnouncementES === "string", "Should generate Spanish safety broadcast draft");
    })
    .catch(e => assert(false, `Copilot promise rejected: ${e.message}`));
} catch (e) {
  assert(false, `Copilot service failed: ${e.message}`);
}

// Print results summary
setTimeout(() => {
  console.log("\n=====================================================================");
  console.log(` VERIFICATION COMPLETE: ${testsPassed} passed, ${testsFailed} failed.`);
  console.log("=====================================================================");
  if (testsFailed > 0) {
    process.exit(1);
  } else {
    process.exit(0);
  }
}, 500);
