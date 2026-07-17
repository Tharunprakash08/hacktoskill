// Mock Database and RAG Seed Data for Vancouver BC Place (FIFA World Cup 2026 Venue)

// 1. Hardcoded, pre-validated translations for critical safety alerts (Safety Guardrails)
const SAFETY_ALERTS_TEMPLATES = {
  EVACUATION: {
    EN: "ATTENTION: Please evacuate the stadium immediately through the nearest exit. Follow staff instructions.",
    ES: "ATENCIÓN: Evacue el estadio de inmediato por la salida más cercana. Siga las instrucciones del personal.",
    FR: "ATTENTION: Veuillez évacuer le stade immédiatement par la sortie la plus proche. Suivez les instructions du personnel.",
    PT: "ATENÇÃO: Por favor, evacue o estádio imediatamente pela saída mais próxima. Siga as instruções dos funcionários."
  },
  SHELTER_IN_PLACE: {
    EN: "NOTICE: Severe weather approaching. Please remain in covered concourse areas and do not exit.",
    ES: "AVISO: Se aproxima clima severo. Permanezca en las áreas cubiertas del pasillo y no salga.",
    FR: "AVIS: Tempête en approche. Veuillez rester dans les zones couvertes du hall et ne pas sortir.",
    PT: "AVISO: Clima severo se aproximando. Por favor, permaneça nas áreas cobertas dos corredores e não saia."
  },
  CONGESTION_WARNING: {
    EN: "ALERT: High crowd density at your gate. Please wait or proceed to the recommended alternative gate.",
    ES: "ALERTA: Alta densidad de personas en su puerta. Por favor espere o vaya a la puerta alternativa recomendada.",
    FR: "ALERTE: Forte densité de foule à votre porte. Veuillez patienter ou vous diriger vers la porte alternative recommandée.",
    PT: "ALERTA: Alta densidade de público no seu portão. Por favor, aguarde ou dirija-se ao portão alternativo recomendado."
  }
};

// 2. RAG Documents: Ground truth info about BC Place for accessibility routing
const STADIUM_RAG_DOCS = [
  {
    id: "doc_elevators",
    title: "BC Place Accessible Elevators & Lifts Map",
    content: "BC Place features 4 primary passenger elevators for accessible needs. Elevator 1 is near Gate A (serving Levels 1, 2, and 4). Elevator 2 is located near Gate C (serving Levels 2 and 4). Elevator 3 is near Gate E (serving Level 2 and Level 4 wheelchair seating). Elevator 4 is located near Gate G (serving Levels 1, 2, 3, and 4). Elevators are fully wheelchair accessible and staffed by attendants."
  },
  {
    id: "doc_gate_e",
    title: "Gate E Accessibility and Entry Details",
    content: "Gate E (located on Pacific Boulevard) is the primary accessible entrance at BC Place. It features a dedicated ramp with a mild gradient (1:12 slope) leading directly to Level 2. Wheelchair loan programs are available at the Guest Services Suite right inside Gate E. Ticket scanning lanes 12 and 13 at Gate E are extra-wide (36 inches) for motorized wheelchairs."
  },
  {
    id: "doc_gate_a",
    title: "Gate A Entry and Lift Access",
    content: "Gate A is on the west side near Beatty Street. Access to the main concourse (Level 2) from Gate A is via Elevator 1 or the exterior ramp. The ramp is 150 meters long. Elevator 1 is recommended for guests with limited mobility or pushchairs."
  },
  {
    id: "doc_restrooms",
    title: "All-Gender and Accessible Restrooms Locations",
    content: "Universal accessible and all-gender restrooms are located near Sections 211, 225, 237, 248, 415, and 442. All accessible restrooms feature automatic door openers, grab bars, lowered sinks, and emergency assistance pull cords connected to the central control room."
  },
  {
    id: "doc_sensory_room",
    title: "Sensory Friendly Suite and Sensory Kits",
    content: "BC Place provides a Sensory Friendly Suite located on Level 3 near Suite 3-05. It is a quiet, sound-dampened space for individuals with sensory processing needs, autism, or developmental disabilities. Noise-cancelling headphones, fidget tools, and weighted lap pads can be checked out free of charge at any Guest Services Booth (located near Section 234 and 440)."
  },
  {
    id: "doc_seating_214",
    title: "Section 214 Wheelchair Seating and Routing",
    content: "Section 214 features dedicated wheelchair and companion seating rows at the top of the section. The path from Gate E to Section 214 is completely level and step-free. Head south along the Level 2 concourse from Gate E for approximately 40 meters. Accessible restrooms are located directly opposite Section 211 (30 meters north of Section 214)."
  },
  {
    id: "doc_seating_415",
    title: "Section 415 Accessibility and Lift Routing",
    content: "Section 415 is on Level 4. To access Section 415 from Gate E, enter Gate E, take Elevator 3 or Elevator 4 to Level 4, exit the elevator lobby, and head right (counter-clockwise) on the Level 4 concourse until you reach Section 415. The wheelchair seating is in Row WC."
  }
];

// 3. Live Radio / Incident stream log mock generator
let radioLogs = [
  { timestamp: "12:00:15", channel: "GUEST_SERVICES", sender: "GS_LEAD_GATE_E", message: "Large family with double stroller requesting assistance at Gate E scanning lane 12." },
  { timestamp: "12:02:40", channel: "FACILITIES", sender: "ENG_REP_4", message: "Routine maintenance: Elevator 4 at Gate G undergoing a quick sensor reset. Will be offline for 10-15 minutes." },
  { timestamp: "12:05:10", channel: "SECURITY", sender: "SEC_OFFICER_214", message: "Incident: Minor slip on spilled beverage in Section 214 row G. Guest is up, no major injuries reported, but medical is checking them out. Need janitorial for cleanup." },
  { timestamp: "12:08:35", channel: "GUEST_SERVICES", sender: "GS_BOOTH_234", message: "Guest checking out a sensory kit. Checking out headphone unit #14." },
  { timestamp: "12:12:15", channel: "FACILITIES", sender: "ENG_REP_4", message: "Elevator 4 maintenance complete. Sensor reset successful. Elevator 4 is back in service." },
  { timestamp: "12:15:30", channel: "SECURITY", sender: "SEC_SUPERVISOR_ZONEC", message: "Concourse congestion increasing near Gate G exit path. Requesting volunteer squad to guide fans to the outer plaza." }
];

// 4. CCTV Camera Stream Simulations
const CCTV_CAMERAS = [
  {
    id: "cam_gate_e_outer",
    location: "Gate E - Outer Plaza",
    headCount: 240,
    congestionIndex: 3.5, // 1 to 10 scale
    status: "NORMAL",
    lastImageDescription: "Flow of fans moving steadily through security checkpoints. Wide lanes are clear. No queues longer than 3 minutes."
  },
  {
    id: "cam_gate_g_concourse",
    location: "Gate G - Inner Concourse",
    headCount: 890,
    congestionIndex: 8.7, // High bottleneck
    status: "BOTTLENECK_ALERT",
    lastImageDescription: "High crowd density. Fans are packed shoulder-to-shoulder near the main exit stairs. Queue is moving at less than 0.5 meters per second. Volunteers are struggling to direct fans away from the bottleneck."
  },
  {
    id: "cam_sec_214_lobby",
    location: "Section 214 Elevator Lobby",
    headCount: 35,
    congestionIndex: 2.1,
    status: "NORMAL",
    lastImageDescription: "Elevator doors opening. Small queue of wheelchair users and families waiting. Flow is orderly and moving."
  },
  {
    id: "cam_gate_c_plaza",
    location: "Gate C - Entry Plaza",
    headCount: 150,
    congestionIndex: 3.0,
    status: "NORMAL",
    lastImageDescription: "Moderate traffic. Ticketing queues moving swiftly. No security queue backing up."
  }
];

module.exports = {
  SAFETY_ALERTS_TEMPLATES,
  STADIUM_RAG_DOCS,
  radioLogs,
  CCTV_CAMERAS
};
