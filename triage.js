/**
 * AI Triage Engine
 * Simulates an LLM-based classification system for support tickets.
 */

const CATEGORIES = {
  TECHNICAL: 'Technical Support',
  BILLING: 'Billing & Account',
  FEATURE: 'Feature Request',
  GENERAL: 'General Inquiry'
};

const AGENTS = [
  { id: 'agent-1', name: 'Sarah Chen', specialty: CATEGORIES.TECHNICAL, rating: 4.9, skills: { accuracy: 95, speed: 80, empathy: 70, technical: 98, helpfulness: 85 } },
  { id: 'agent-2', name: 'Marcus Rodriguez', specialty: CATEGORIES.BILLING, rating: 4.7, skills: { accuracy: 90, speed: 85, empathy: 95, technical: 60, helpfulness: 90 } },
  { id: 'agent-3', name: 'Aisha Jallow', specialty: CATEGORIES.FEATURE, rating: 4.8, skills: { accuracy: 85, speed: 90, empathy: 85, technical: 75, helpfulness: 95 } },
  { id: 'agent-4', name: 'David Wilson', specialty: CATEGORIES.GENERAL, rating: 4.6, skills: { accuracy: 80, speed: 75, empathy: 90, technical: 50, helpfulness: 88 } }
];

const KEYWORDS = {
  P0: ['down', 'crash', 'urgent', 'emergency', 'security', 'leak', 'hacked', 'breach', 'lost data'],
  P1: ['error', 'broken', 'failed', 'cannot', 'bug', 'critical', 'unable to', 'payment failed'],
  TECHNICAL: ['api', 'code', 'error', 'stack', 'database', 'frontend', 'backend', 'config', 'server', 'log'],
  BILLING: ['invoice', 'receipt', 'charge', 'card', 'subscription', 'refund', 'payment', 'price', 'pricing'],
  FEATURE: ['suggest', 'add', 'would be nice', 'improve', 'feature', 'integration', 'new'],
  SENTIMENT: {
    FRUSTRATED: ['angry', 'terrible', 'worst', 'hate', 'disappointed', 'unacceptable', 'fix now', 'slow', 'stuck', 'useless', 'bad'],
    POSITIVE: ['thank', 'love', 'great', 'happy', 'amazing', 'perfect', 'awesome', 'solved', 'helpful'],
  }
};

const LANGUAGES = {
  EN: 'English',
  ES: 'Spanish',
  FR: 'French',
  DE: 'German',
  JA: 'Japanese'
};

const LANG_KEYWORDS = {
  ES: ['servidor', 'caído', 'factura', 'ayuda', 'problema', 'pago'],
  FR: ['serveur', 'pannes', 'facture', 'aide', 'problème', 'paiement'],
  DE: ['server', 'ausfall', 'rechnung', 'hilfe', 'problem', 'zahlung'],
  JA: ['サーバー', 'ダウン', '請求書', '助けて', '問題', '支払い']
};

function detectLanguage(text) {
  const content = text.toLowerCase();
  if (LANG_KEYWORDS.ES.some(kw => content.includes(kw))) return LANGUAGES.ES;
  if (LANG_KEYWORDS.FR.some(kw => content.includes(kw))) return LANGUAGES.FR;
  if (LANG_KEYWORDS.DE.some(kw => content.includes(kw))) return LANGUAGES.DE;
  if (LANG_KEYWORDS.JA.some(kw => content.includes(kw))) return LANGUAGES.JA;
  return LANGUAGES.EN;
}

function triageTicket(text) {
  const content = text.toLowerCase();
  const language = detectLanguage(text);
  
  // 1. Determine Category
  let category = CATEGORIES.GENERAL;
  if (KEYWORDS.TECHNICAL.some(kw => content.includes(kw)) || content.includes('server') || content.includes('api')) category = CATEGORIES.TECHNICAL;
  else if (KEYWORDS.BILLING.some(kw => content.includes(kw)) || content.includes('factura') || content.includes('renung')) category = CATEGORIES.BILLING;
  else if (KEYWORDS.FEATURE.some(kw => content.includes(kw))) category = CATEGORIES.FEATURE;

  // 2. Detect Sentiment
  let sentiment = 'Neutral';
  if (KEYWORDS.SENTIMENT.FRUSTRATED.some(kw => content.includes(kw))) sentiment = 'Frustrated';
  else if (KEYWORDS.SENTIMENT.POSITIVE.some(kw => content.includes(kw))) sentiment = 'Positive';

  // 3. Determine Priority & Urgency
  let priority = 'P2';
  let urgency = 0.5;
  
  if (KEYWORDS.P0.some(kw => content.includes(kw)) || (sentiment === 'Frustrated' && category === CATEGORIES.TECHNICAL)) {
    priority = 'P0';
    urgency = 0.95;
  } else if (KEYWORDS.P1.some(kw => content.includes(kw)) || sentiment === 'Frustrated') {
    priority = 'P1';
    urgency = 0.75;
  }

  // 3. Predict Resolution Effort (Simulation)
  const effortHours = category === CATEGORIES.TECHNICAL ? (priority === 'P0' ? 8 : 4) : 2;
  const complexity = priority === 'P0' ? 'High' : (priority === 'P1' ? 'Medium' : 'Low');

  // 4. Route to Agent
  const assignedAgent = AGENTS.find(a => a.specialty === category) || AGENTS[3];

  // 5. Generate Response Draft (Multilingual)
  const draft = generateDraft(category, priority, language);

  return {
    category,
    priority,
    urgency,
    effortHours,
    complexity,
    assignedAgent,
    language,
    sentiment,
    draft,
    reasoning: `Detected ${language} ticket. Categorized as ${category} with ${priority} priority.`,
    timestamp: new Date().toISOString(),
    translatedSummary: language === LANGUAGES.EN ? null : `[AI Summary]: Technical issue reported in ${language}. Urgent assistance required.`
  };
}

function generateDraft(category, priority, language) {
  const drafts = {
    [LANGUAGES.EN]: { greeting: "Hello,", technical: "We're investigating the technical issue.", billing: "Finance is looking into your invoice.", general: "We've received your request." },
    [LANGUAGES.ES]: { greeting: "Hola,", technical: "Estamos investigando el problema técnico.", billing: "Contabilidad está revisando su factura.", general: "Hemos recibido su solicitud." },
    [LANGUAGES.FR]: { greeting: "Bonjour,", technical: "Nous enquêtons sur le problème technique.", billing: "Le service financier examine votre facture.", general: "Nous avons reçu votre demande." },
    [LANGUAGES.JA]: { greeting: "こんにちは、", technical: "技術的な問題を調査しています。", billing: "財務部が請求書を確認しています。", general: "リクエストを承りました。" }
  };

  const langSet = drafts[language] || drafts[LANGUAGES.EN];
  let body = langSet.general;
  if (category === CATEGORIES.TECHNICAL) body = langSet.technical;
  if (category === CATEGORIES.BILLING) body = langSet.billing;

  return `${langSet.greeting}\n\n${body}\n\nBest regards,\nSentryAI Global Scale`;
}

// Export for use in app.js
if (typeof module !== 'undefined') {
  module.exports = { triageTicket, CATEGORIES, AGENTS };
}
