const { GoogleGenerativeAI } = require('@google/generative-ai');
const config = require('./config');
const { STADIUM_RAG_DOCS, SAFETY_ALERTS_TEMPLATES } = require('./mock_data');

// Initialize Gemini Client if API key is provided
let genAI = null;
if (!config.IS_MOCK_AI) {
  try {
    genAI = new GoogleGenerativeAI(config.GEMINI_API_KEY);
  } catch (err) {
    console.error("Failed to initialize Gemini API Client. Swapping to Mock AI Mode.", err);
  }
}

/**
 * Lightweight local keyword-matching search helper acting as our RAG Vector Store.
 * Ranks stadium document facts based on term overlap.
 */
function searchRAG(query) {
  const queryTerms = query.toLowerCase().split(/\W+/).filter(w => w.length > 2);
  if (queryTerms.length === 0) return STADIUM_RAG_DOCS.slice(0, 2);

  const scored = STADIUM_RAG_DOCS.map(doc => {
    let score = 0;
    const text = (doc.title + " " + doc.content).toLowerCase();
    queryTerms.forEach(term => {
      if (text.includes(term)) {
        score += 1.5;
        if (doc.title.toLowerCase().includes(term)) {
          score += 3.0; // Boost title matches
        }
      }
    });
    return { doc, score };
  });

  // Sort and retrieve top 3 matching documents
  return scored
    .filter(item => item.score > 0)
    .sort((a, b) => b.score - a.score)
    .map(item => item.doc)
    .slice(0, 3);
}

/**
 * 1. Accessibility Routing & Guidance (RAG grounded)
 */
async function generateAccessibilityRoute(userProfile, language, startLocation, destination) {
  const queryText = `accessibility route from ${startLocation} to ${destination} for a ${userProfile}`;
  const matchedDocs = searchRAG(queryText);
  
  // Format RAG context for model grounding
  const contextText = matchedDocs.length > 0 
    ? matchedDocs.map(d => `Source [${d.title}]: ${d.content}`).join("\n\n")
    : "No specific accessibility rules found in RAG database. Standard physical assistance procedures apply.";

  const prompt = `
You are a senior accessibility wayfinding copilot for BC Place Stadium at the FIFA World Cup 2026.
Your task is to generate a highly detailed, step-by-step navigation guide in the requested language.

USER PROFILE: ${userProfile}
STARTING POINT: ${startLocation}
DESTINATION: ${destination}
LANGUAGE: ${language}

GROUND TRUTH REFERENCE INFORMATION (Use ONLY the facts from this text to construct routes. Do not invent hallways, stairs, or elevators not explicitly listed):
---
${contextText}
---

INSTRUCTIONS:
1. Explain the entry scanning procedure, elevators to take, and level details.
2. Outline the exact direction and steps clearly.
3. If the user profile requires step-free routing, verify that the route is step-free using the reference text.
4. Keep the style polite, helpful, and culturally-aware.
5. Translate the final answer completely into the language matching code "${language}" (e.g. ES = Spanish, FR = French, PT = Portuguese, EN = English).
6. State clearly which RAG source document was used for grounding (e.g., "[Grounded in: BC Place Accessible Elevators & Lifts Map]").
`;

  if (config.IS_MOCK_AI || !genAI) {
    // High-quality mock simulation
    return simulateMockAccessibilityRoute(userProfile, language, startLocation, destination, matchedDocs);
  }

  try {
    const model = genAI.getGenerativeModel({ model: "gemini-1.5-flash" });
    const result = await model.generateContent(prompt);
    return result.response.text();
  } catch (error) {
    console.error("Gemini API Error in generateAccessibilityRoute, falling back to mock routing:", error);
    return simulateMockAccessibilityRoute(userProfile, language, startLocation, destination, matchedDocs) + "\n\n*(Note: Fallback route generated due to API timeout/outage)*";
  }
}

/**
 * 2. Operational Intelligence (Incident & Radio logs summary)
 */
async function generateRadioSummary(logs) {
  const formattedLogs = logs.map(l => `[${l.timestamp}] [${l.channel}] ${l.sender}: ${l.message}`).join("\n");
  
  const prompt = `
You are an AI Incident Controller for stadium security operations. 
Below are the recent 15 minutes of raw radio logs and incidents from the venue:
---
${formattedLogs}
---

Analyze these logs and generate a JSON response with the following keys:
1. "brief": A precise, 2-line summary of what is happening in the venue right now.
2. "incidentCount": Total active incidents.
3. "criticalIncidents": An array of object summaries of any active safety or facility failures (e.g. lifts out, accidents). For each critical item, include keys: "title", "severity" (HIGH/MED/LOW), "actionTaken".

Output ONLY valid JSON. Do not write markdown tags (like \`\`\`json) or extra text.
`;

  if (config.IS_MOCK_AI || !genAI) {
    return simulateMockRadioSummary(logs);
  }

  try {
    const model = genAI.getGenerativeModel({ 
      model: "gemini-1.5-flash",
      generationConfig: { responseMimeType: "application/json" }
    });
    const result = await model.generateContent(prompt);
    return JSON.parse(result.response.text().trim());
  } catch (error) {
    console.error("Gemini API Error in generateRadioSummary, falling back to mock summarizer:", error);
    return simulateMockRadioSummary(logs);
  }
}

/**
 * 3. Real-time Decision Support Copilot (CCTV Bottleneck Analysis)
 */
async function analyzeCCTVBottleneck(cameraData) {
  const prompt = `
You are a senior safety consultant advising the Stadium Control Room.
We have received reports from camera "${cameraData.location}" showing high crowd density.

CAMERA METADATA:
- Name: ${cameraData.location}
- Congestion Index: ${cameraData.congestionIndex}/10
- Headcount: ${cameraData.headCount}
- Visual Description: ${cameraData.lastImageDescription}

Draft a safety recommendation for the operators. You must output a JSON object with:
1. "alertLevel": "WARNING" or "CRITICAL" based on the density.
2. "analysis": A quick summary of what the camera is seeing.
3. "actionSteps": An array of concrete mitigation tasks (e.g. open extra lanes, divert fans, dispatch staff).
4. "draftAnnouncementEN": Pre-drafted safety announcement in English for visual screens.
5. "draftAnnouncementES": Pre-drafted safety announcement in Spanish for visual screens.

Output ONLY valid JSON.
`;

  if (config.IS_MOCK_AI || !genAI) {
    return simulateMockCCTVAnalysis(cameraData);
  }

  try {
    const model = genAI.getGenerativeModel({ 
      model: "gemini-1.5-flash",
      generationConfig: { responseMimeType: "application/json" }
    });
    const result = await model.generateContent(prompt);
    return JSON.parse(result.response.text().trim());
  } catch (error) {
    console.error("Gemini API Error in analyzeCCTVBottleneck, falling back to rule-based suggestion:", error);
    return simulateMockCCTVAnalysis(cameraData);
  }
}

// ==================== MOCK GENERATOR FALLBACKS (Ensure 100% offline runtime demo capability) ====================

function simulateMockAccessibilityRoute(profile, lang, start, dest, matchedDocs) {
  const isSpanish = lang === 'ES';
  const isFrench = lang === 'FR';
  const isPortuguese = lang === 'PT';

  let title = "[Grounded in: BC Place Accessible Elevators & Lifts Map]";
  let pathText = "";

  if (start.includes("Gate E") && dest.includes("214")) {
    if (isSpanish) {
      pathText = `Ruta de accesibilidad recomendada para perfil: ${profile}.
1. Ingrese por la Puerta E (Gate E), que cuenta con una rampa dedicada de baja inclinación (pendiente 1:12).
2. Use los carriles de escaneo 12 o 13, que son más anchos (36 pulgadas) para sillas de ruedas.
3. Al ingresar al Nivel 2, gire a la derecha y avance hacia el sur por el pasillo principal unos 40 metros.
4. Llegará a la Sección 214 directamente sin escaleras.
5. Los baños accesibles universales se encuentran frente a la Sección 211 (30 metros al norte).`;
    } else if (isFrench) {
      pathText = `Itinéraire accessible recommandé pour le profil: ${profile}.
1. Entrez par la Porte E (Gate E), dotée d'une rampe d'accès à faible pente (inclinaison 1:12).
2. Utilisez les voies de passage 12 ou 13, plus larges pour les fauteuils roulants (36 pouces).
3. Une fois sur le niveau 2, tournez à droite et continuez vers le sud sur 40 mètres dans le hall principal.
4. Vous atteindrez la Section 214 de plain-pied sans aucune marche.
5. Des toilettes accessibles sont disponibles en face de la Section 211 (30 mètres au nord).`;
    } else if (isPortuguese) {
      pathText = `Rota acessível recomendada para o perfil: ${profile}.
1. Entre pelo Portão E (Gate E), que possui uma rampa acessível dedicada (inclinação de 1:12).
2. Utilize as catracas 12 ou 13, que têm largura extra (36 polegadas).
3. Ao entrar no Nível 2, vire à direita e siga para o sul pelo corredor principal por cerca de 40 metros.
4. Você chegará à Seção 214 diretamente, sem degraus.
5. Banheiros acessíveis estão localizados em frente à Seção 211 (30 metros ao norte).`;
    } else {
      pathText = `Recommended accessibility route for profile: ${profile}.
1. Enter via Gate E, which features a dedicated low-gradient accessibility ramp (1:12 slope).
2. Scan tickets through lanes 12 or 13, designed extra-wide (36 inches) for wheelchairs.
3. Upon entering Level 2, turn right and walk south along the main concourse for approximately 40 meters.
4. You will reach Section 214 directly with step-free level access.
5. Universal accessible restrooms are located directly opposite Section 211 (30 meters north of your section).`;
    }
  } else {
    // Generic fallback based on RAG doc parsing
    if (isSpanish) {
      pathText = `Ruta general de accesibilidad para ${profile} de ${start} a ${dest}:
- Utilice el ascensor más cercano indicado en su mapa.
- Evite las escaleras mecánicas y siga los carteles con el símbolo internacional de accesibilidad.
- Consulte al personal de asistencia vestido de verde si requiere ayuda inmediata.`;
    } else {
      pathText = `General accessibility routing for ${profile} from ${start} to ${dest}:
- Utilize the nearest passenger elevator indicated in the stadium guide.
- Avoid escalators and follow signs marked with the wheelchair accessibility symbol.
- Speak with any volunteer in green for immediate mobility assistance.`;
    }
  }

  // Include reference tags
  const docsUsed = matchedDocs.map(d => d.title).join(", ") || "General Venue Guidelines";
  return `${pathText}\n\n*[Grounded in: ${docsUsed}]*`;
}

function simulateMockRadioSummary(logs) {
  // Count counts of channels
  const activeIncidents = logs.filter(l => l.message.toLowerCase().includes("incident") || l.message.toLowerCase().includes("offline") || l.message.toLowerCase().includes("congestion"));
  
  const critical = [];
  logs.forEach(l => {
    if (l.message.toLowerCase().includes("elevator 4") && l.message.toLowerCase().includes("offline")) {
      critical.push({
        title: "Elevator 4 Offline at Gate G",
        severity: "MED",
        actionTaken: "Maintenance dispatched for sensor reset."
      });
    }
    if (l.message.toLowerCase().includes("slip") || l.message.toLowerCase().includes("medical")) {
      critical.push({
        title: "Slip Incident at Section 214",
        severity: "HIGH",
        actionTaken: "Medical dispatched to scene. Janitorial requested for liquid spill."
      });
    }
  });

  return {
    brief: "Operations running smoothly overall. Elevator 4 recently reset and back in service. A minor slip incident at Section 214 is resolved; crowd density is high but monitored at Gate G.",
    incidentCount: activeIncidents.length,
    criticalIncidents: critical
  };
}

function simulateMockCCTVAnalysis(camera) {
  const actionSteps = camera.id.includes("gate_g") 
    ? [
        "Open the adjacent security lanes at Gate H overflow point.",
        "Deploy the Zone C Rapid Response Volunteer Team to divert incoming foot traffic.",
        "Change dynamic digital display board at the upper concourse to redirect fans."
      ]
    : [
        "Monitor flow rate periodically.",
        "Maintain current security staffing levels."
      ];

  const level = camera.congestionIndex > 7.5 ? "CRITICAL" : "WARNING";

  return {
    alertLevel: level,
    analysis: `Crowd density is elevated at ${camera.location}. Spectators are experiencing delays due to egress bottlenecks. ${camera.lastImageDescription}`,
    actionSteps: actionSteps,
    draftAnnouncementEN: `ATTENTION: Please avoid Gate G due to congestion. Proceed to Gate H for faster egress.`,
    draftAnnouncementES: `ATENCIÓN: Por favor evite la Puerta G debido a la congestión. Proceda a la Puerta H para una salida más rápida.`
  };
}

module.exports = {
  generateAccessibilityRoute,
  generateRadioSummary,
  analyzeCCTVBottleneck,
  searchRAG
};
