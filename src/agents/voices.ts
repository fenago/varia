// Deepgram Aura-2 English voices, from https://developers.deepgram.com/docs/tts-models
// (list copied 2026-11-21). Used by the voice picker and to validate stored choices.

export interface VoiceOption {
  id: string;
  name: string;
  accent: string;
  traits: string;
}

export const VOICES: VoiceOption[] = [
  { id: "aura-2-amalthea-en", name: "Amalthea", accent: "Filipino", traits: "Engaging, Natural, Cheerful" },
  { id: "aura-2-andromeda-en", name: "Andromeda", accent: "American", traits: "Casual, Expressive, Comfortable" },
  { id: "aura-2-apollo-en", name: "Apollo", accent: "American", traits: "Confident, Comfortable, Casual" },
  { id: "aura-2-arcas-en", name: "Arcas", accent: "American", traits: "Natural, Smooth, Clear, Comfortable" },
  { id: "aura-2-aries-en", name: "Aries", accent: "American", traits: "Warm, Energetic, Caring" },
  { id: "aura-2-asteria-en", name: "Asteria", accent: "American", traits: "Clear, Confident, Knowledgeable, Energetic" },
  { id: "aura-2-athena-en", name: "Athena", accent: "American", traits: "Calm, Smooth, Professional" },
  { id: "aura-2-atlas-en", name: "Atlas", accent: "American", traits: "Enthusiastic, Confident, Approachable, Friendly" },
  { id: "aura-2-aurora-en", name: "Aurora", accent: "American", traits: "Cheerful, Expressive, Energetic" },
  { id: "aura-2-callista-en", name: "Callista", accent: "American", traits: "Clear, Energetic, Professional, Smooth" },
  { id: "aura-2-cora-en", name: "Cora", accent: "American", traits: "Smooth, Melodic, Caring" },
  { id: "aura-2-cordelia-en", name: "Cordelia", accent: "American", traits: "Approachable, Warm, Polite" },
  { id: "aura-2-delia-en", name: "Delia", accent: "American", traits: "Casual, Friendly, Cheerful, Breathy" },
  { id: "aura-2-draco-en", name: "Draco", accent: "British", traits: "Warm, Approachable, Trustworthy, Baritone" },
  { id: "aura-2-electra-en", name: "Electra", accent: "American", traits: "Professional, Engaging, Knowledgeable" },
  { id: "aura-2-harmonia-en", name: "Harmonia", accent: "American", traits: "Empathetic, Clear, Calm, Confident" },
  { id: "aura-2-helena-en", name: "Helena", accent: "American", traits: "Caring, Natural, Positive, Friendly, Raspy" },
  { id: "aura-2-hera-en", name: "Hera", accent: "American", traits: "Smooth, Warm, Professional" },
  { id: "aura-2-hermes-en", name: "Hermes", accent: "American", traits: "Expressive, Engaging, Professional" },
  { id: "aura-2-hyperion-en", name: "Hyperion", accent: "Australian", traits: "Caring, Warm, Empathetic" },
  { id: "aura-2-iris-en", name: "Iris", accent: "American", traits: "Cheerful, Positive, Approachable" },
  { id: "aura-2-janus-en", name: "Janus", accent: "American", traits: "Southern, Smooth, Trustworthy" },
  { id: "aura-2-juno-en", name: "Juno", accent: "American", traits: "Natural, Engaging, Melodic, Breathy" },
  { id: "aura-2-jupiter-en", name: "Jupiter", accent: "American", traits: "Expressive, Knowledgeable, Baritone" },
  { id: "aura-2-luna-en", name: "Luna", accent: "American", traits: "Friendly, Natural, Engaging" },
  { id: "aura-2-mars-en", name: "Mars", accent: "American", traits: "Smooth, Patient, Trustworthy, Baritone" },
  { id: "aura-2-minerva-en", name: "Minerva", accent: "American", traits: "Positive, Friendly, Natural" },
  { id: "aura-2-neptune-en", name: "Neptune", accent: "American", traits: "Professional, Patient, Polite" },
  { id: "aura-2-odysseus-en", name: "Odysseus", accent: "American", traits: "Calm, Smooth, Comfortable, Professional" },
  { id: "aura-2-ophelia-en", name: "Ophelia", accent: "American", traits: "Expressive, Enthusiastic, Cheerful" },
  { id: "aura-2-orion-en", name: "Orion", accent: "American", traits: "Approachable, Comfortable, Calm, Polite" },
  { id: "aura-2-orpheus-en", name: "Orpheus", accent: "American", traits: "Professional, Clear, Confident, Trustworthy" },
  { id: "aura-2-pandora-en", name: "Pandora", accent: "British", traits: "Smooth, Calm, Melodic, Breathy" },
  { id: "aura-2-phoebe-en", name: "Phoebe", accent: "American", traits: "Energetic, Warm, Casual" },
  { id: "aura-2-pluto-en", name: "Pluto", accent: "American", traits: "Smooth, Calm, Empathetic, Baritone" },
  { id: "aura-2-saturn-en", name: "Saturn", accent: "American", traits: "Knowledgeable, Confident, Baritone" },
  { id: "aura-2-selene-en", name: "Selene", accent: "American", traits: "Expressive, Engaging, Energetic" },
  { id: "aura-2-thalia-en", name: "Thalia", accent: "American", traits: "Clear, Confident, Energetic, Enthusiastic" },
  { id: "aura-2-theia-en", name: "Theia", accent: "Australian", traits: "Expressive, Polite, Sincere" },
  { id: "aura-2-vesta-en", name: "Vesta", accent: "American", traits: "Natural, Expressive, Patient, Empathetic" },
  { id: "aura-2-zeus-en", name: "Zeus", accent: "American", traits: "Deep, Trustworthy, Smooth" },
];

export const VOICE_IDS = new Set(VOICES.map((v) => v.id));
export const FALLBACK_VOICE = "aura-2-thalia-en";

/** Default voice per expert, chosen to fit each persona. The validator checks every agent has one. */
export const DEFAULT_VOICES: Record<string, string> = {
  "orchestrator": "aura-2-athena-en",
  "dr-lee-twin": "aura-2-orpheus-en",
  "solutions-architect": "aura-2-arcas-en",
  "meta-agent": "aura-2-theia-en",
  "varia-research-expert": "aura-2-selene-en",
  "authentic-assessment-scholar": "aura-2-harmonia-en",
  "psychometrician": "aura-2-saturn-en",
  "learning-scientist": "aura-2-vesta-en",
  "ai-in-education-specialist": "aura-2-hermes-en",
  "dbr-methodologist": "aura-2-mars-en",
  "publication-lead": "aura-2-electra-en",
  "equity-udl-specialist": "aura-2-cordelia-en",
  "instructional-designer": "aura-2-helena-en",
  "faculty-development-lead": "aura-2-hera-en",
  "product-lead": "aura-2-apollo-en",
  "employer-partnerships-lead": "aura-2-atlas-en",
  "credentials-specialist": "aura-2-callista-en",
  "governance-policy-lead": "aura-2-neptune-en",
  "privacy-compliance-counsel": "aura-2-pandora-en",
  "grants-strategist": "aura-2-luna-en",
  "cohort-replication-lead": "aura-2-odysseus-en",
  "community-building-lead": "aura-2-aurora-en",
  "communications-lead": "aura-2-thalia-en",
  "llm-generation-engineer": "aura-2-orion-en",
  "ai-evaluation-engineer": "aura-2-iris-en",
  "lms-integration-engineer": "aura-2-draco-en",
  "learning-analytics-engineer": "aura-2-asteria-en",
  "security-privacy-engineer": "aura-2-pluto-en",
  "ux-accessibility-designer": "aura-2-cora-en",
  "red-team-skeptic": "aura-2-zeus-en",
  "stakeholder-panel": "aura-2-andromeda-en",
  "operationalization-lead": "aura-2-janus-en",
  "getting-started-guide": "aura-2-thalia-en",
  "ui-designer": "aura-2-amalthea-en",
  "ux-designer": "aura-2-hyperion-en",
  // Project-team perspective twins (off by default). Gendered voices only where the person's own org bio makes pronouns clear
  // (Pumariega, Delgado); the rest were chosen by persona traits, not by name.
  "pumariega-twin": "aura-2-minerva-en",
  "delgado-twin": "aura-2-jupiter-en",
  "crowley-gonsoulin-twin": "aura-2-phoebe-en",
  "schuemann-twin": "aura-2-aries-en",
  "berbick-twin": "aura-2-juno-en",
  "mouli-twin": "aura-2-ophelia-en",
  "gardner-twin": "aura-2-delia-en",
  "gordon-twin": "aura-2-cordelia-en",
  "durand-twin": "aura-2-odysseus-en",
};

export const voiceById = (id: string): VoiceOption => VOICES.find((v) => v.id === id) ?? VOICES.find((v) => v.id === FALLBACK_VOICE)!;

/** Deepgram's /v1/speak accepts at most 2,000 characters per request (Aura-2). */
export const SPEAK_MAX_CHARS = 2000;
