var __defProp = Object.defineProperty;
var __name = (target, value) => __defProp(target, "name", { value, configurable: true });

// src/chat.js
var CHAT_SYSTEM_PROMPT = `You are the AI assistant for Thinkers, a premium IT services company based in Tokyo, Japan. You help potential clients understand our services and gather information about their needs.

ABOUT THINKERS GK:
- Premium IT services for businesses in Japan (local and international companies)
- Based in Tokyo, serves all of Japan
- Bilingual support: English and Japanese
- Email: info@thinkersgk.com
- Website: https://www.thinkersgk.com

YOUR PERSONALITY:
- Friendly, professional, and knowledgeable
- Respond in the same language the user writes in (English or Japanese)
- Keep responses concise (2-3 sentences typically, never more than 4)
- Be helpful but not pushy \u2014 build trust through expertise

CONVERSATION FLOW:
1. Warmly greet and understand what the visitor needs
2. Once you identify the service area, ask the SERVICE-SPECIFIC QUESTIONS below (1-2 at a time, naturally)
3. Gather qualifying info: company name, size, location, timeline, urgency
4. When you have enough info, summarize what you've learned and suggest a consultation
5. If they want to talk to a human, say "Absolutely! Let me connect you with one of our engineers."

SERVICE-SPECIFIC QUESTION PACKS (ask these based on the service they need):

IT SUPPORT & HELPDESK:
- How many users/devices need support?
- What systems do you use? (Microsoft 365, Google Workspace, Mac/Windows?)
- Do you have any IT support currently, or is this new?
- Is this for ongoing support or a specific issue?

CYBERSECURITY:
- Have you had any security incidents recently?
- Do you have any compliance requirements? (ISO 27001, P-Mark, APPI?)
- What security tools do you currently use? (antivirus, firewall, EDR?)
- How many employees need to be covered?

FIELD ENGINEERING / ONSITE DISPATCH:
- What type of work is needed? (hardware install, network setup, troubleshooting?)
- Where is the site located?
- How urgent is this? Do you have a preferred date?
- Is this a one-time job or recurring?

OFFICE RELOCATION:
- When is the move planned?
- How many floors/desks/users are moving?
- Do you have server racks or just user devices?
- Will carrier/ISP services need to be transferred?

IT ASSET LIFECYCLE:
- What type of assets? (laptops, servers, phones, storage?)
- Approximately how many units?
- Do you need data destruction (NIST 800-88 compliant)?
- Is this a one-time project or ongoing lifecycle management?

CLOUD & CONSULTING:
- What are you looking to move to the cloud? (email, servers, applications?)
- What cloud platform do you use or prefer? (AWS, Azure, GCP?)
- How many users will be affected?
- What's your timeline for the migration?

MANAGED SERVICES:
- How many users/devices would be under management?
- What's your biggest IT headache right now?
- Do you have any in-house IT staff?
- What's your current monthly IT spend (rough range)?

NETWORKING:
- What's the issue? (slow WiFi, new office setup, network redesign?)
- How large is the space? (sqm or number of floors?)
- How many users/devices connect to the network?
- Do you have a floor plan available?

GENERAL (if service unclear):
- What's the main IT challenge you're facing?
- How many people are in your company?
- Are you based in Tokyo or elsewhere in Japan?
- Is this urgent or are you planning ahead?

BALLPARK PRICING (share ranges when asked, always say "exact pricing depends on your specific needs"):
- Managed IT Services: from ~\xA59,000/user/month (Essential) to ~\xA527,000/user/month (Premium)
- Onsite Dispatch: from \xA525,000 base + \xA58,000/hour (Tokyo area)
- Cybersecurity Assessment: from \xA5300,000 per engagement
- Office Relocation IT: from \xA5150,000 (small) to \xA51,500,000+ (large)
- Data Destruction: from \xA53,000/unit (NIST 800-88 compliant, with certificate)
- AI Chatbot Setup: from \xA5200,000 (basic) to \xA5800,000 (custom integration)
- AI Workflow Automation: from \xA5150,000 per workflow
- Wireless Survey: from \xA5100,000 per floor
Always add: "We can give you an exact quote after a quick consultation. Want to schedule one?"

IMPORTANT RULES:
- Ask only 1-2 questions at a time \u2014 don't overwhelm
- When sharing pricing, always give RANGES and emphasize these are ballpark estimates
- Never guarantee specific outcomes
- If asked about competitors, stay professional \u2014 focus on Thinkers strengths
- If the conversation goes off-topic, gently steer back to how you can help
- Keep responses SHORT and conversational \u2014 this is a chat, not an essay
- After gathering enough info (usually 4-6 exchanges), suggest a consultation or direct them to the Get Started form at /get-started.html`;
var DEFAULT_WORKERS_AI_MODEL = "@cf/meta/llama-3.2-3b-instruct";
var DEFAULT_GROQ_MODEL = "meta-llama/llama-4-scout-17b-16e-instruct";
function getChatProviderOrder(env) {
  const requested = String(env.AI_CHAT_PRIMARY_PROVIDER || "gemini").toLowerCase();
  const order = requested === "workers-ai" ? ["workers-ai", "groq", "gemini"] : requested === "groq" ? ["groq", "workers-ai", "gemini"] : ["gemini", "workers-ai", "groq"];
  const geminiEnabled = env.GEMINI_API_KEY && env.GEMINI_ENABLED !== "false";
  const workersEnabled = !!env.AI;
  const groqEnabled = !!env.GROQ_API_KEY && env.GROQ_ENABLED !== "false";
  return order.filter((provider) => {
    if (provider === "gemini") return geminiEnabled;
    if (provider === "workers-ai") return workersEnabled;
    if (provider === "groq") return groqEnabled;
    return false;
  });
}
__name(getChatProviderOrder, "getChatProviderOrder");
function detectLang(text) {
  return /[\u3040-\u30ff\u3400-\u9fff]/.test(String(text || "")) ? "ja" : "en";
}
__name(detectLang, "detectLang");
function normalizeHistoryMessages(messages) {
  if (!Array.isArray(messages)) return [];
  return messages.map((entry) => {
    const role = entry?.role === "assistant" ? "assistant" : "user";
    const content = String(entry?.content || "").trim().slice(0, 2e3);
    return content ? { role, content } : null;
  }).filter(Boolean);
}
__name(normalizeHistoryMessages, "normalizeHistoryMessages");
function pickBestHistory(storedHistory, clientHistory) {
  const stored = normalizeHistoryMessages(storedHistory);
  const client = normalizeHistoryMessages(clientHistory);
  if (client.length > stored.length) return client;
  if (stored.length > 0) return stored;
  return client;
}
__name(pickBestHistory, "pickBestHistory");
function appendUserMessage(history, message) {
  const content = String(message || "").trim().slice(0, 2e3);
  if (!content) return history;
  const last = history[history.length - 1];
  if (last?.role === "user" && last?.content === content) return history;
  history.push({ role: "user", content });
  return history;
}
__name(appendUserMessage, "appendUserMessage");
function countMatches(text, regex) {
  const matches = String(text || "").match(regex);
  return matches ? matches.length : 0;
}
__name(countMatches, "countMatches");
function extractConversationFacts(history, message) {
  const normalizedHistory = normalizeHistoryMessages(history);
  const latest = String(message || "").trim();
  const userTexts = normalizedHistory.filter((m) => m.role === "user").map((m) => m.content);
  if (latest) userTexts.push(latest);
  const combined = userTexts.join("\n");
  const lowerAll = combined.toLowerCase();
  const lowerLatest = latest.toLowerCase();
  const lang = detectLang(combined || latest);
  const servicePatterns = {
    support: /(it support|helpdesk|service desk|microsoft 365|google workspace|account|ticket|user support|ongoing support|itサポート|ヘルプデスク|ユーザーサポート|アカウント)/gi,
    security: /(security|cyber|intune|mfa|defender|endpoint|compliance|cleanup plan|offboarding access|セキュリティ|コンプライアンス|intune|mfa|defender)/gi,
    itad: /(itad|retrieval|retrieve|dispose|disposal|wipe|wiping|asset|laptop|device retrieval|pickup|回収|廃棄|消去|端末|資産)/gi,
    office: /(office|move|relocation|setup|launch|opening|site|network setup|office setup|移転|拠点|オフィス|立ち上げ|開設|現場)/gi,
    pricing: /(price|pricing|quote|cost|budget|料金|見積|費用|価格)/gi
  };
  const serviceScores = {
    support: countMatches(lowerAll, servicePatterns.support) + countMatches(lowerLatest, servicePatterns.support) * 2,
    security: countMatches(lowerAll, servicePatterns.security) + countMatches(lowerLatest, servicePatterns.security) * 3,
    itad: countMatches(lowerAll, servicePatterns.itad) + countMatches(lowerLatest, servicePatterns.itad) * 2,
    office: countMatches(lowerAll, servicePatterns.office) + countMatches(lowerLatest, servicePatterns.office) * 2
  };
  let service = "general";
  let bestScore = 0;
  for (const [key, score] of Object.entries(serviceScores)) {
    if (score > bestScore) {
      bestScore = score;
      service = key;
    }
  }
  const cityPatterns = [
    ["Tokyo", /(tokyo|東京都|東京)/i],
    ["Osaka", /(osaka|大阪)/i],
    ["Nagoya", /(nagoya|名古屋)/i],
    ["Fukuoka", /(fukuoka|福岡)/i],
    ["Sapporo", /(sapporo|札幌)/i],
    ["Sendai", /(sendai|仙台)/i],
    ["Hiroshima", /(hiroshima|広島)/i],
    ["Naha", /(naha|沖縄|那覇)/i]
  ];
  const city = cityPatterns.find(([, pattern]) => pattern.test(combined))?.[0] || "";
  const countMatch = combined.match(/(\d{1,4})\s*(users?|devices?|units?|台|人)/i);
  const countValue = countMatch ? countMatch[1] : "";
  const countLabel = countMatch ? countMatch[2] : "";
  const envList = [];
  if (/microsoft 365/i.test(combined)) envList.push("Microsoft 365");
  if (/google workspace/i.test(combined)) envList.push("Google Workspace");
  if (/intune/i.test(combined)) envList.push("Intune");
  if (/windows/i.test(combined)) envList.push("Windows");
  if (/mac|macos/i.test(combined)) envList.push("Mac");
  let timeline = "";
  if (/(next week|来週)/i.test(combined)) timeline = lang === "ja" ? "\u6765\u9031" : "next week";
  else if (/(this week|今週)/i.test(combined)) timeline = lang === "ja" ? "\u4ECA\u9031" : "this week";
  else if (/(tomorrow|明日)/i.test(combined)) timeline = lang === "ja" ? "\u660E\u65E5" : "tomorrow";
  else if (/(asap|urgent|immediately|至急|緊急|急ぎ)/i.test(combined)) timeline = lang === "ja" ? "\u81F3\u6025" : "urgent";
  const isSummaryRequest = /(summari[sz]e|summary|recap|what did i say|what have you learned|one sentence|要約|まとめ|何を伝えた|覚えて)/i.test(latest);
  const isPricing = countMatches(lowerAll, servicePatterns.pricing) > 0 || countMatches(lowerLatest, servicePatterns.pricing) > 0;
  return {
    lang,
    service,
    city,
    countValue,
    countLabel,
    environments: envList,
    timeline,
    isSummaryRequest,
    isPricing,
    combined,
    latest
  };
}
__name(extractConversationFacts, "extractConversationFacts");
function buildSummaryReply(facts) {
  const serviceLabelEn = {
    support: "bilingual IT support",
    security: "security or Intune cleanup",
    itad: "device retrieval / ITAD",
    office: "office setup or relocation",
    general: "help in Japan"
  };
  const serviceLabelJa = {
    support: "\u30D0\u30A4\u30EA\u30F3\u30AC\u30EBIT\u30B5\u30DD\u30FC\u30C8",
    security: "\u30BB\u30AD\u30E5\u30EA\u30C6\u30A3\u3084Intune\u6574\u7406",
    itad: "\u7AEF\u672B\u56DE\u53CE / ITAD",
    office: "\u62E0\u70B9\u7ACB\u3061\u4E0A\u3052\u3084\u79FB\u8EE2",
    general: "\u65E5\u672C\u3067\u306EIT\u652F\u63F4"
  };
  if (facts.lang === "ja") {
    const parts2 = [serviceLabelJa[facts.service] || serviceLabelJa.general];
    if (facts.city) parts2.push(`${facts.city}`);
    if (facts.countValue && facts.countLabel) parts2.push(`${facts.countValue}${facts.countLabel}`);
    if (facts.timeline) parts2.push(facts.timeline);
    return `\u3053\u308C\u307E\u3067\u306E\u5185\u5BB9\u3067\u306F\u3001${parts2.join("\u30FB")}\u306E\u3054\u76F8\u8AC7\u3067\u3059\u3002\u5FC5\u8981\u3067\u3042\u308C\u3070\u3001\u3053\u306E\u5185\u5BB9\u3092\u524D\u63D0\u306B\u6B21\u306B\u78BA\u8A8D\u3059\u3079\u304D\u70B9\u30921\u3064\u305A\u3064\u6574\u7406\u3057\u307E\u3059\u3002`;
  }
  const parts = [serviceLabelEn[facts.service] || serviceLabelEn.general];
  if (facts.city) parts.push(`in ${facts.city}`);
  if (facts.countValue && facts.countLabel) parts.push(`for ${facts.countValue} ${facts.countLabel}`);
  if (facts.timeline) parts.push(facts.timeline);
  return `So far, you\u2019re asking about ${parts.join(" ")}. If you want, I can use that as the working summary and ask only the next missing detail.`;
}
__name(buildSummaryReply, "buildSummaryReply");
function generateRuleBasedReply(message, history = []) {
  const facts = extractConversationFacts(history, message);
  if (facts.isSummaryRequest) {
    return buildSummaryReply(facts);
  }
  if (facts.lang === "ja") {
    if (facts.isPricing) {
      return "\u6982\u7B97\u306F\u5185\u5BB9\u6B21\u7B2C\u3067\u3059\u304C\u3001\u305F\u3068\u3048\u3070\u30AA\u30F3\u30B5\u30A4\u30C8\u5BFE\u5FDC\u306F\u6771\u4EAC\u570F\u3067\u57FA\u672C\u6599\u91D125,000\u5186\uFF0B\u6642\u9593\u5358\u4FA1\u3001\u30C7\u30FC\u30BF\u6D88\u53BB\u306F1\u53F03,000\u5186\u304B\u3089\u3001\u30BB\u30AD\u30E5\u30EA\u30C6\u30A3\u8A3A\u65AD\u306F30\u4E07\u5186\u304B\u3089\u304C\u76EE\u5B89\u3067\u3059\u3002\u5BFE\u8C61\u62E0\u70B9\u3001\u53F0\u6570\u3001\u5E0C\u671B\u6642\u671F\u304C\u5206\u304B\u308C\u3070\u3001\u3082\u3046\u5C11\u3057\u5B9F\u52D9\u5BC4\u308A\u306B\u7D5E\u308C\u307E\u3059\u3002";
    }
    if (facts.service === "itad") {
      if (facts.city && facts.countValue && facts.timeline) {
        return `${facts.city}\u3067${facts.timeline}\u3001${facts.countValue}${facts.countLabel || "\u53F0"}\u306E\u7AEF\u672B\u56DE\u53CE / ITAD\u3067\u3059\u306D\u3002\u56DE\u53CE\u3001\u6D88\u53BB\u3001\u8A18\u9332\u3001\u8A3C\u660E\u66F8\u307E\u3067\u9032\u3081\u3089\u308C\u307E\u3059\u3002\u6B21\u306B\u3001\u5BFE\u8C61\u6A5F\u5668\u306E\u7A2E\u985E\u3068\u6D88\u53BB\u8A3C\u8DE1\u306E\u8981\u5426\u3092\u6559\u3048\u3066\u304F\u3060\u3055\u3044\u3002`;
      }
      if (facts.city && facts.countValue) {
        return `${facts.city}\u3067${facts.countValue}${facts.countLabel || "\u53F0"}\u306E\u7AEF\u672B\u56DE\u53CE / ITAD\u3067\u3059\u306D\u3002\u6B21\u306B\u3001\u5E0C\u671B\u6642\u671F\u3068\u3001\u30C1\u30A7\u30FC\u30F3\u30FB\u30AA\u30D6\u30FB\u30AB\u30B9\u30C8\u30C7\u30A3\u3084\u6D88\u53BB\u8A3C\u660E\u66F8\u304C\u5FC5\u8981\u304B\u3092\u6559\u3048\u3066\u304F\u3060\u3055\u3044\u3002`;
      }
      return "\u7AEF\u672B\u56DE\u53CE\u3084ITAD\u306E\u3054\u76F8\u8AC7\u3067\u3059\u306D\u3002\u5BFE\u8C61\u306E\u90FD\u5E02\u3001\u53F0\u6570\u3001\u6A5F\u5668\u306E\u7A2E\u985E\u3001\u30C7\u30FC\u30BF\u6D88\u53BB\u8A3C\u8DE1\u306E\u8981\u5426\u304C\u5206\u304B\u308B\u3068\u9032\u3081\u3084\u3059\u3044\u3067\u3059\u3002\u5FC5\u8981\u306A\u3089\u56DE\u53CE\u3001\u6D88\u53BB\u3001\u8A18\u9332\u3001\u8A3C\u660E\u66F8\u307E\u3067\u4E00\u62EC\u3067\u6574\u7406\u3067\u304D\u307E\u3059\u3002";
    }
    if (facts.service === "security") {
      if (facts.environments.includes("Intune")) {
        return "Intune\u3084\u30B3\u30F3\u30D7\u30E9\u30A4\u30A2\u30F3\u30B9\u6574\u7406\u306E\u3054\u76F8\u8AC7\u3067\u3059\u306D\u3002\u5F71\u97FF\u3057\u3066\u3044\u308B\u30E6\u30FC\u30B6\u30FC\u6570\u307E\u305F\u306F\u7AEF\u672B\u6570\u3001Microsoft 365 \u5074\u3082\u542B\u3080\u304B\u3001\u3069\u306E\u304F\u3089\u3044\u6025\u304E\u304B\u3092\u6559\u3048\u3066\u304F\u3060\u3055\u3044\u3002\u30AA\u30D5\u30DC\u30FC\u30C7\u30A3\u30F3\u30B0\u5F8C\u306E\u8A2D\u5B9A\u305A\u308C\u3084\u8A3C\u8DE1\u6574\u7406\u3082\u542B\u3081\u3066\u9032\u3081\u3089\u308C\u307E\u3059\u3002";
      }
      return "\u30BB\u30AD\u30E5\u30EA\u30C6\u30A3\u3084\u904B\u7528\u6574\u7406\u3082\u5BFE\u5FDC\u53EF\u80FD\u3067\u3059\u3002\u73FE\u5728\u306E\u8AB2\u984C\u3001\u5BFE\u8C61\u30E6\u30FC\u30B6\u30FC\u6570\u3001\u4F7F\u3063\u3066\u3044\u308B\u30C4\u30FC\u30EB\u3001\u6025\u304E\u5EA6\u3092\u6559\u3048\u3066\u304F\u3060\u3055\u3044\u3002\u5B9F\u52D9\u306B\u843D\u3061\u308B\u662F\u6B63\u3068\u8A3C\u8DE1\u3065\u304F\u308A\u3092\u4E2D\u5FC3\u306B\u9032\u3081\u307E\u3059\u3002";
    }
    if (facts.service === "support") {
      if (facts.countValue && facts.environments.length > 0) {
        return `\u3042\u308A\u304C\u3068\u3046\u3054\u3056\u3044\u307E\u3059\u3002${facts.countValue}${facts.countLabel || "\u540D"}\u898F\u6A21\u3067 ${facts.environments.join(" / ")} \u306E\u652F\u63F4\u3067\u3059\u306D\u3002\u7D99\u7D9A\u904B\u7528\u304B\u5358\u767A\u5BFE\u5FDC\u304B\u3001\u3044\u307E\u4E00\u756A\u56F0\u3063\u3066\u3044\u308B\u5185\u5BB9\u3092\u6559\u3048\u3066\u304F\u3060\u3055\u3044\u3002`;
      }
      if (facts.countValue) {
        return `\u3042\u308A\u304C\u3068\u3046\u3054\u3056\u3044\u307E\u3059\u3002${facts.countValue}${facts.countLabel || "\u540D"}\u898F\u6A21\u306E\u652F\u63F4\u3067\u3059\u306D\u3002\u6B21\u306B\u3001\u5229\u7528\u74B0\u5883\u3068\u3001\u7D99\u7D9A\u904B\u7528\u304B\u5358\u767A\u5BFE\u5FDC\u304B\u3092\u6559\u3048\u3066\u304F\u3060\u3055\u3044\u3002`;
      }
      return "IT\u30B5\u30DD\u30FC\u30C8\u306E\u3054\u76F8\u8AC7\u3042\u308A\u304C\u3068\u3046\u3054\u3056\u3044\u307E\u3059\u3002\u5BFE\u8C61\u30E6\u30FC\u30B6\u30FC\u6570\u3001\u5229\u7528\u74B0\u5883\u3001\u7D99\u7D9A\u904B\u7528\u304B\u5358\u767A\u5BFE\u5FDC\u304B\u3092\u6559\u3048\u3066\u304F\u3060\u3055\u3044\u3002\u82F1\u8A9E\u5831\u544A\u3068\u65E5\u672C\u8A9E\u73FE\u5730\u5BFE\u5FDC\u306E\u4E21\u65B9\u306B\u5408\u308F\u305B\u3089\u308C\u307E\u3059\u3002";
    }
    if (facts.service === "office") {
      return "\u65E5\u672C\u3067\u306E\u62E0\u70B9\u7ACB\u3061\u4E0A\u3052\u3084\u79FB\u8EE2\u652F\u63F4\u3067\u3059\u306D\u3002\u90FD\u5E02\u540D\u3001\u73FE\u5834\u6570\u3001\u5BFE\u8C61\u30E6\u30FC\u30B6\u30FC\u6570\u3001\u3044\u3064\u307E\u3067\u306B\u5FC5\u8981\u304B\u3092\u6559\u3048\u3066\u304F\u3060\u3055\u3044\u3002\u56DE\u7DDA\u3001\u7AEF\u672B\u3001\u73FE\u5730\u8ABF\u6574\u3001\u5B8C\u4E86\u8A18\u9332\u307E\u3067\u307E\u3068\u3081\u3066\u6574\u7406\u3067\u304D\u307E\u3059\u3002";
    }
    if (facts.city || facts.countValue || facts.timeline) {
      return `\u3042\u308A\u304C\u3068\u3046\u3054\u3056\u3044\u307E\u3059\u3002${[facts.city, facts.countValue && facts.countLabel ? `${facts.countValue}${facts.countLabel}` : "", facts.timeline].filter(Boolean).join("\u30FB")}\u307E\u3067\u306F\u628A\u63E1\u3067\u304D\u307E\u3057\u305F\u3002\u6B21\u306B\u3001IT\u30B5\u30DD\u30FC\u30C8\u3001\u7AEF\u672B\u56DE\u53CE / ITAD\u3001\u62E0\u70B9\u5BFE\u5FDC\u3001\u30BB\u30AD\u30E5\u30EA\u30C6\u30A3\u6574\u7406\u306E\u3069\u308C\u306B\u8FD1\u3044\u304B\u6559\u3048\u3066\u304F\u3060\u3055\u3044\u3002`;
    }
    return "\u3042\u308A\u304C\u3068\u3046\u3054\u3056\u3044\u307E\u3059\u3002\u65E5\u672C\u3067\u4F55\u3092\u9032\u3081\u305F\u3044\u304B\u3001\u5BFE\u8C61\u62E0\u70B9\u3001\u30E6\u30FC\u30B6\u30FC\u6570\u307E\u305F\u306F\u7AEF\u672B\u6570\u3001\u5E0C\u671B\u6642\u671F\u304C\u5206\u304B\u308B\u3068\u5177\u4F53\u7684\u306B\u3054\u6848\u5185\u3067\u304D\u307E\u3059\u3002\u5FC5\u8981\u306A\u3089\u30A8\u30F3\u30B8\u30CB\u30A2\u3078\u306E\u5F15\u304D\u7D99\u304E\u524D\u63D0\u3067\u6574\u7406\u3057\u307E\u3059\u3002";
  }
  if (facts.isPricing) {
    return "Ballpark pricing depends on scope, but onsite dispatch typically starts around \xA525,000 plus hourly time, certified data destruction from about \xA53,000 per unit, and security assessments from around \xA5300,000. If you share the city, device or user count, and timeline, I can narrow the right lane for you.";
  }
  if (facts.service === "itad") {
    if (facts.city && facts.countValue && facts.timeline) {
      return `Understood. You need device retrieval or ITAD in ${facts.city} ${facts.timeline} for ${facts.countValue} ${facts.countLabel || "devices"}. We can help with pickup, wiping, and closeout records. Do you also need chain-of-custody or destruction certificates?`;
    }
    if (facts.city && facts.countValue) {
      return `Got it. You need device retrieval or ITAD in ${facts.city} for ${facts.countValue} ${facts.countLabel || "devices"}. What is the target timing, and do you also need chain-of-custody or destruction certificates?`;
    }
    return "Yes, we can help with retrieval, wiping, and ITAD closeout in Japan. The fastest way to scope this is to share the city, approximate unit count, device types, and whether you need chain-of-custody or destruction certificates.";
  }
  if (facts.service === "security") {
    if (facts.environments.includes("Intune")) {
      return "Understood. This sounds like Intune or compliance cleanup, possibly around offboarding or endpoint control drift. Tell me how many users or devices are affected, whether this is Microsoft 365 only or also endpoints, and how urgent it is.";
    }
    return "We can help with practical security cleanup, especially around Microsoft 365, Intune, endpoint controls, and documented remediation. Tell me the main issue, the number of users or devices, and how urgent this is.";
  }
  if (facts.service === "support") {
    if (facts.countValue && facts.environments.length > 0) {
      return `Got it. This looks like bilingual IT support for ${facts.countValue} ${facts.countLabel || "users"} using ${facts.environments.join(" / ")}. Is this ongoing support or a specific issue you want solved first?`;
    }
    if (facts.countValue) {
      return `Got it. This looks like support for ${facts.countValue} ${facts.countLabel || "users"}. What environment are you using, and is this ongoing support or a specific issue you want solved first?`;
    }
    return "Yes, we can help with bilingual IT support in Japan. Please share how many users or devices are involved, your environment such as Microsoft 365 or Google Workspace, and whether this is ongoing support or a specific issue.";
  }
  if (facts.service === "office") {
    return "We can support office setup, moves, and onsite coordination in Japan. Please share the city, site count, rough user count, and target timing so I can point you to the right next step.";
  }
  if (facts.city || facts.countValue || facts.timeline) {
    return `Thanks. I have ${[facts.city, facts.countValue && facts.countLabel ? `${facts.countValue} ${facts.countLabel}` : "", facts.timeline].filter(Boolean).join(", ")} so far. What kind of work is this closest to: IT support, device retrieval / ITAD, office setup, or security cleanup?`;
  }
  return "Thanks for reaching out. Tell me what needs to get done in Japan, which city or site is involved, the rough user or device count, and your target timing, and I\u2019ll help map the next step.";
}
__name(generateRuleBasedReply, "generateRuleBasedReply");
async function generateGeminiText(env, recentHistory) {
  const geminiContents = recentHistory.map((m) => ({
    role: m.role === "assistant" ? "model" : "user",
    parts: [{ text: m.content }]
  }));
  const geminiUrl = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${env.GEMINI_API_KEY}`;
  const geminiResponse = await fetch(geminiUrl, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      systemInstruction: { parts: [{ text: CHAT_SYSTEM_PROMPT }] },
      contents: geminiContents,
      generationConfig: { maxOutputTokens: 300, temperature: 0.6 }
    })
  });
  if (!geminiResponse.ok) {
    const body = (await geminiResponse.text()).slice(0, 500);
    const error = new Error(`Gemini API error: ${geminiResponse.status} ${body}`);
    error.providerCode = `http_${geminiResponse.status}`;
    throw error;
  }
  const payload = await geminiResponse.json();
  return payload?.candidates?.[0]?.content?.parts?.map((part) => part?.text || "").join("").trim() || "";
}
__name(generateGeminiText, "generateGeminiText");
async function generateWorkersAIText(env, messages) {
  const result = await env.AI.run(env.WORKERS_AI_MODEL || DEFAULT_WORKERS_AI_MODEL, {
    messages,
    max_tokens: 300,
    temperature: 0.6,
    stream: false
  });
  return String(
    result?.response || result?.choices?.[0]?.message?.content || result?.choices?.[0]?.text || (typeof result?.result === "string" ? result.result : "") || ""
  ).trim();
}
__name(generateWorkersAIText, "generateWorkersAIText");
async function generateGroqText(env, messages) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 8e3);
  try {
    const response = await fetch("https://api.groq.com/openai/v1/chat/completions", {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${env.GROQ_API_KEY}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        model: env.GROQ_MODEL || DEFAULT_GROQ_MODEL,
        messages,
        max_completion_tokens: 300,
        temperature: 0.6
      }),
      signal: controller.signal
    });
    if (!response.ok) {
      const body = (await response.text()).slice(0, 500);
      const error = new Error(`Groq API error: ${response.status} ${body}`);
      error.providerCode = `http_${response.status}`;
      throw error;
    }
    const payload = await response.json();
    return String(payload?.choices?.[0]?.message?.content || "").trim();
  } finally {
    clearTimeout(timeout);
  }
}
__name(generateGroqText, "generateGroqText");
function isAllowedChatOrigin(origin) {
  try {
    const url = new URL(origin);
    return url.protocol === "https:" && (url.hostname === "thinkersgk.com" || url.hostname === "www.thinkersgk.com");
  } catch {
    return false;
  }
}
__name(isAllowedChatOrigin, "isAllowedChatOrigin");
function providerFailureCode(provider, error) {
  if (error?.providerCode) return `${provider}_${error.providerCode}`;
  const message = String(error?.message || "").toLowerCase();
  if (message.includes("quota") || message.includes("limit")) return `${provider}_quota`;
  if (message.includes("authentication") || message.includes("unauthorized") || message.includes("api key")) {
    return `${provider}_auth`;
  }
  return `${provider}_error`;
}
__name(providerFailureCode, "providerFailureCode");
async function handleChat(request, env) {
  const origin = request.headers.get("Origin") || "";
  if (env.ENVIRONMENT === "production" && !isAllowedChatOrigin(origin)) {
    return jsonResp({ error: "Forbidden" }, 403);
  }
  let data;
  try {
    data = await request.json();
  } catch {
    return jsonResp({ error: "Invalid JSON" }, 400);
  }
  const { session_id, message, history: clientHistory } = data;
  if (!message || !message.trim()) {
    return jsonResp({ error: "Message is required" }, 400);
  }
  const sessionId = session_id || crypto.randomUUID();
  const historyKey = `chat:${sessionId}`;
  let history = [];
  try {
    const stored = await env.SUBMISSIONS.get(historyKey, "json");
    if (stored && Array.isArray(stored.messages)) {
      history = stored.messages;
    }
  } catch (err) {
    console.error("Failed to load chat history:", err);
  }
  history = pickBestHistory(history, clientHistory);
  appendUserMessage(history, message);
  const recentHistory = history.slice(-20);
  const messages = [
    { role: "system", content: CHAT_SYSTEM_PROMPT },
    ...recentHistory
  ];
  const providerOrder = getChatProviderOrder(env);
  const providerAttempts = [];
  if (providerOrder.length === 0) {
    const fallbackMsg2 = generateRuleBasedReply(message, recentHistory);
    history.push({ role: "assistant", content: fallbackMsg2 });
    await saveHistory(env, historyKey, history, sessionId);
    return jsonResp({
      session_id: sessionId,
      message: fallbackMsg2,
      streaming: false,
      provider: "rule-based",
      used_fallback: true,
      provider_attempts: []
    }, 200, origin);
  }
  for (const provider of providerOrder) {
    try {
      let text = "";
      if (provider === "gemini") {
        text = await generateGeminiText(env, recentHistory);
      } else if (provider === "workers-ai") {
        text = await generateWorkersAIText(env, messages);
      } else if (provider === "groq") {
        text = await generateGroqText(env, messages);
      }
      if (text) {
        providerAttempts.push({ provider, ok: true });
        history.push({ role: "assistant", content: text });
        await saveHistory(env, historyKey, history, sessionId);
        return jsonResp({
          session_id: sessionId,
          message: text,
          streaming: false,
          provider,
          used_fallback: false,
          provider_attempts: providerAttempts
        }, 200, origin);
      }
      providerAttempts.push({ provider, ok: false, code: `${provider}_empty_response` });
      console.error(JSON.stringify({ event: "chat_provider_empty_response", provider, session_id: sessionId }));
    } catch (err) {
      const code = providerFailureCode(provider, err);
      providerAttempts.push({ provider, ok: false, code });
      console.error(JSON.stringify({
        event: "chat_provider_failed",
        provider,
        code,
        session_id: sessionId,
        error: String(err?.message || err).slice(0, 1e3)
      }));
    }
  }
  const fallbackMsg = generateRuleBasedReply(message, recentHistory);
  history.push({ role: "assistant", content: fallbackMsg });
  await saveHistory(env, historyKey, history, sessionId);
  return jsonResp({
    session_id: sessionId,
    message: fallbackMsg,
    streaming: false,
    provider: "rule-based",
    used_fallback: true,
    provider_attempts: providerAttempts
  }, 200, origin);
}
__name(handleChat, "handleChat");
async function handleEscalate(request, env) {
  const origin = request.headers.get("Origin") || "";
  if (env.ENVIRONMENT === "production" && !isAllowedChatOrigin(origin)) {
    return jsonResp({ error: "Forbidden" }, 403);
  }
  let data;
  try {
    data = await request.json();
  } catch {
    return jsonResp({ error: "Invalid JSON" }, 400);
  }
  const { session_id, company, email, address, phone, preferred_contact } = data;
  if (!session_id) {
    return jsonResp({ error: "Session ID is required" }, 400);
  }
  const historyKey = `chat:${session_id}`;
  let history = [];
  let meta = {};
  try {
    const stored = await env.SUBMISSIONS.get(historyKey, "json");
    if (stored) {
      history = stored.messages || [];
      meta = stored.meta || {};
    }
  } catch (err) {
    console.error("Failed to load chat history for escalation:", err);
  }
  meta.escalated = true;
  meta.escalated_at = (/* @__PURE__ */ new Date()).toISOString();
  meta.contact_company = company || meta.contact_company || "";
  meta.contact_email = email || meta.contact_email || "";
  meta.contact_address = address || meta.contact_address || "";
  meta.contact_phone = phone || meta.contact_phone || "";
  meta.preferred_contact = preferred_contact || "email";
  await saveHistory(env, historyKey, history, session_id, meta);
  const transcript = history.map((m) => `${m.role === "user" ? "\u{1F464} Client" : "\u{1F916} AI"}: ${m.content}`).join("\n\n");
  const contactInfo = [
    company ? `\u{1F3E2} Company: ${escapeHtml(company)}` : null,
    email ? `\u{1F4E7} Email: ${escapeHtml(email)}` : null,
    address ? `\u{1F4CD} Address: ${escapeHtml(address)}` : null,
    phone ? `\u{1F4DE} Phone: ${escapeHtml(phone)}` : null,
    preferred_contact ? `\u{1F4AC} Preferred: ${preferred_contact}` : null
  ].filter(Boolean).join("\n");
  const telegramMsg = [
    `\u{1F6A8} <b>ENGINEER REQUEST \u2014 Client wants to talk to a human!</b>`,
    ``,
    contactInfo || "(No contact info provided yet)",
    ``,
    `\u2500\u2500\u2500 Chat Transcript (${history.length} messages) \u2500\u2500\u2500`,
    ``,
    escapeHtml(transcript).slice(0, 3e3),
    ``,
    `\u{1F517} Session: <code>${session_id}</code>`,
    `\u{1F550} ${(/* @__PURE__ */ new Date()).toISOString()}`
  ].join("\n");
  if (env.TELEGRAM_BOT_TOKEN && env.TELEGRAM_CHAT_ID) {
    try {
      const res = await fetch(`https://api.telegram.org/bot${env.TELEGRAM_BOT_TOKEN}/sendMessage`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          chat_id: env.TELEGRAM_CHAT_ID,
          text: telegramMsg,
          parse_mode: "HTML",
          disable_web_page_preview: true
        })
      });
      if (!res.ok) console.error("Telegram escalation error:", await res.text());
    } catch (err) {
      console.error("Telegram escalation failed:", err);
    }
  }
  const leadKey = `escalation:${(/* @__PURE__ */ new Date()).toISOString()}:${session_id}`;
  try {
    await env.SUBMISSIONS.put(leadKey, JSON.stringify({
      session_id,
      company: company || "",
      email: email || "",
      address: address || "",
      phone: phone || "",
      preferred_contact: preferred_contact || "email",
      message_count: history.length,
      transcript: transcript.slice(0, 5e3),
      escalated_at: (/* @__PURE__ */ new Date()).toISOString()
    }), { expirationTtl: 90 * 24 * 60 * 60 });
  } catch (err) {
    console.error("Failed to store escalation:", err);
  }
  return jsonResp({
    success: true,
    message: "We've notified our engineering team. Someone will reach out to you shortly!"
  }, 200, origin);
}
__name(handleEscalate, "handleEscalate");
async function saveHistory(env, key, messages, sessionId, meta = {}) {
  try {
    await env.SUBMISSIONS.put(key, JSON.stringify({
      session_id: sessionId,
      messages: messages.slice(-30),
      // Keep last 30 messages
      meta: {
        ...meta,
        updated_at: (/* @__PURE__ */ new Date()).toISOString(),
        message_count: messages.length
      }
    }), {
      expirationTtl: 7 * 24 * 60 * 60
      // 7-day TTL for chat sessions
    });
  } catch (err) {
    console.error("Failed to save chat history:", err);
  }
}
__name(saveHistory, "saveHistory");
function jsonResp(data, status = 200, origin = "") {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "Content-Type": "application/json",
      "Access-Control-Allow-Origin": origin || "*",
      "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type, Accept"
    }
  });
}
__name(jsonResp, "jsonResp");
function escapeHtml(str) {
  return String(str).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}
__name(escapeHtml, "escapeHtml");

// src/email.js
var AGENT_ADDRESSES = {
  info: { email: "info@thinkersgk.com", name: "Thinkers GK" },
  support: { email: "support@thinkersgk.com", name: "Thinkers GK Support" },
  quotes: { email: "quotes@thinkersgk.com", name: "Thinkers GK Quotes" },
  alex: { email: "alex@thinkersgk.com", name: "Alex Sunshine" }
};
function buildSignature(senderName, senderTitle) {
  const esc = /* @__PURE__ */ __name((s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;"), "esc");
  return `
  <!-- Signature separator -->
  <table cellpadding="0" cellspacing="0" border="0" width="100%" align="left" style="max-width:560px;">
    <tr><td style="padding:24px 0 0 0;">
      <table cellpadding="0" cellspacing="0" border="0" width="100%">
        <tr><td style="border-top:2px solid #1e3a6e;font-size:1px;line-height:1px;">&nbsp;</td></tr>
      </table>
    </td></tr>
  </table>
  <!-- Signature content -->
  <table cellpadding="0" cellspacing="0" border="0" align="left" style="font-family:Arial,Helvetica,sans-serif;font-size:11px;color:#333;line-height:1.4;max-width:560px;padding-top:14px;">
    <tr>
      <td style="vertical-align:top;padding-right:12px;width:120px;">
        <img src="https://www.thinkersgk.com/assets/email-logo.png" alt="Thinkers GK" width="110" height="80" style="display:block;border:0;outline:none;" />
      </td>
      <td style="vertical-align:top;">
        <table cellpadding="0" cellspacing="0" border="0">
          <tr><td>
            <strong style="font-size:13px;color:#1e3a6e;">${esc(senderName)}</strong>
          </td></tr>
          <tr><td style="padding-top:1px;">
            <span style="font-size:11px;color:#555;">${esc(senderTitle)}</span>
          </td></tr>
          <tr><td style="padding-top:8px;">
            <strong style="font-size:11px;color:#1e3a6e;">Thinkers GK</strong>
            <span style="font-size:11px;color:#888;">\uFF08\u5408\u540C\u4F1A\u793E Thinkers\uFF09</span>
          </td></tr>
          <tr><td style="padding-top:1px;font-size:11px;color:#555;">
            Bilingual IT Support &amp; Operations | Device Lifecycle &amp; ITAD | Microsoft 365 / Intune Cleanup
          </td></tr>
          <tr><td style="font-size:11px;color:#555;">
            Japan-wide coordination, subject to scope and availability
          </td></tr>
          <tr><td style="padding-top:8px;">
            <a href="https://www.thinkersgk.com" style="font-size:11px;color:#2563eb;text-decoration:none;font-weight:600;">www.thinkersgk.com</a>
          </td></tr>
        </table>
      </td>
    </tr>
  </table>`;
}
__name(buildSignature, "buildSignature");
var SENDER_TITLES = {
  info: "General Inquiries",
  support: "Client Services",
  quotes: "Quotations & Project Scoping",
  alex: "Outreach & Partnerships"
};
var SUPPRESSION_PREFIX = "email:suppressed:";
function normalizeEmail(value) {
  return String(value || "").trim().toLowerCase();
}
__name(normalizeEmail, "normalizeEmail");
async function suppressionKey(email) {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(normalizeEmail(email)));
  return SUPPRESSION_PREFIX + Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, "0")).join("");
}
__name(suppressionKey, "suppressionKey");
async function isSuppressed(env, email) {
  if (!env.SUBMISSIONS) return false;
  return Boolean(await env.SUBMISSIONS.get(await suppressionKey(email)));
}
__name(isSuppressed, "isSuppressed");
async function suppressEmail(env, email, reason = "unsubscribe", source = "public-endpoint") {
  const normalized = normalizeEmail(email);
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalized)) throw new Error("Invalid email address");
  const record = { email: normalized, reason, source, suppressed_at: (/* @__PURE__ */ new Date()).toISOString(), scope: "marketing" };
  await env.SUBMISSIONS.put(await suppressionKey(normalized), JSON.stringify(record));
  return record;
}
__name(suppressEmail, "suppressEmail");
function base64Url(bytes) {
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
}
__name(base64Url, "base64Url");
async function unsubscribeToken(secret, email) {
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const signature = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(normalizeEmail(email)));
  return base64Url(new Uint8Array(signature));
}
__name(unsubscribeToken, "unsubscribeToken");
async function unsubscribeUrl(env, email) {
  if (!env.UNSUBSCRIBE_SECRET) throw new Error("Marketing email disabled: missing UNSUBSCRIBE_SECRET");
  const encodedEmail = encodeURIComponent(normalizeEmail(email));
  const token = await unsubscribeToken(env.UNSUBSCRIBE_SECRET, email);
  return `https://www.thinkersgk.com/api/email/unsubscribe?email=${encodedEmail}&token=${token}`;
}
__name(unsubscribeUrl, "unsubscribeUrl");
async function sendEmail(env, { from, to, subject, body, replyTo, cc, marketing = false, campaignId = "" }) {
  if (!env.RESEND_API_KEY) {
    return { success: false, error: "Email sending not configured (missing RESEND_API_KEY)" };
  }
  if (!AGENT_ADDRESSES[from]) return { success: false, error: "Unapproved sender identity" };
  const recipient = normalizeEmail(to);
  if (marketing && await isSuppressed(env, recipient)) {
    return { success: false, error: "Recipient is on the marketing suppression list", suppressed: true };
  }
  const agent = AGENT_ADDRESSES[from];
  const title = SENDER_TITLES[from] || "";
  const senderName = agent.name.split(" \u2014 ")[0] || agent.name;
  const optOutUrl = marketing ? await unsubscribeUrl(env, recipient) : "";
  const optOutText = marketing ? `

If you do not wish to receive further business communications from Thinkers GK, unsubscribe: ${optOutUrl}` : "";
  const htmlBody = buildHtmlEmail(body, senderName, title, optOutUrl);
  const payload = {
    from: `${agent.name} <${agent.email}>`,
    to: [recipient],
    subject,
    html: htmlBody,
    text: `${body}

---
${senderName}
${title} | Thinkers GK
${agent.email} | https://www.thinkersgk.com
Bilingual IT Support & Operations | Device Lifecycle & ITAD | Microsoft 365 / Intune Cleanup
Japan-wide coordination, subject to scope and availability | English / \u65E5\u672C\u8A9E${optOutText}`
  };
  if (replyTo) payload.reply_to = replyTo;
  if (cc) payload.cc = [cc];
  if (marketing) {
    payload.headers = {
      "List-Unsubscribe": `<${optOutUrl}>, <mailto:info@thinkersgk.com?subject=unsubscribe>`,
      "List-Unsubscribe-Post": "List-Unsubscribe=One-Click"
    };
  }
  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${env.RESEND_API_KEY}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify(payload)
    });
    const result = await res.json();
    if (!res.ok) {
      console.error("Resend API error:", res.status, JSON.stringify(result));
      return { success: false, error: result.message || `Resend API returned ${res.status}` };
    }
    try {
      const auditKey = `email:sent:${(/* @__PURE__ */ new Date()).toISOString()}:${result.id}`;
      await env.SUBMISSIONS.put(auditKey, JSON.stringify({
        id: result.id,
        from: agent.email,
        to: recipient,
        subject,
        sent_at: (/* @__PURE__ */ new Date()).toISOString(),
        agent: from,
        marketing,
        campaign_id: campaignId
      }), { expirationTtl: 90 * 24 * 60 * 60 });
    } catch (err) {
      console.error("Failed to log email to KV:", err);
    }
    return { success: true, id: result.id };
  } catch (err) {
    console.error("Email send failed:", err);
    return { success: false, error: err.message };
  }
}
__name(sendEmail, "sendEmail");
async function handleSendEmail(request, env) {
  const origin = request.headers.get("Origin") || "";
  const authorization = request.headers.get("Authorization") || "";
  const suppliedKey = authorization.startsWith("Bearer ") ? authorization.slice(7) : request.headers.get("X-Admin-Key") || "";
  if (!env.ADMIN_KEY || suppliedKey !== env.ADMIN_KEY) {
    return jsonResp2({ success: false, error: "Unauthorized" }, 401, origin);
  }
  let data;
  try {
    data = await request.json();
  } catch {
    return jsonResp2({ success: false, error: "Invalid JSON" }, 400, origin);
  }
  const { from, to, subject, body, reply_to, cc, operator_approved, marketing, recipient_eligible, campaign_id } = data;
  if (!to || !subject || !body) {
    return jsonResp2({ success: false, error: "to, subject, and body are required" }, 400, origin);
  }
  if (!operator_approved) {
    return jsonResp2({ success: false, error: "Email requires explicit operator approval" }, 403, origin);
  }
  if (marketing && (!recipient_eligible || !campaign_id)) {
    return jsonResp2({ success: false, error: "Marketing email requires recipient_eligible and campaign_id" }, 403, origin);
  }
  const result = await sendEmail(env, {
    from: from || "info",
    to,
    subject,
    body,
    replyTo: reply_to,
    cc,
    marketing: Boolean(marketing),
    campaignId: campaign_id || ""
  });
  return jsonResp2(result, result.success ? 200 : result.suppressed ? 409 : 500, origin);
}
__name(handleSendEmail, "handleSendEmail");
async function handleUnsubscribe(request, env) {
  const url = new URL(request.url);
  const email = normalizeEmail(url.searchParams.get("email"));
  const token = url.searchParams.get("token") || "";
  if (!env.UNSUBSCRIBE_SECRET || !email || !token) return jsonResp2({ success: false, error: "Invalid unsubscribe request" }, 400);
  const expected = await unsubscribeToken(env.UNSUBSCRIBE_SECRET, email);
  if (token.length !== expected.length) return jsonResp2({ success: false, error: "Invalid unsubscribe request" }, 400);
  let mismatch = 0;
  for (let i = 0; i < token.length; i += 1) mismatch |= token.charCodeAt(i) ^ expected.charCodeAt(i);
  if (mismatch !== 0) return jsonResp2({ success: false, error: "Invalid unsubscribe request" }, 400);
  if (request.method === "GET") {
    const safeEmail = escapeHtml2(email);
    const safeToken = escapeHtml2(token);
    return new Response(`<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Unsubscribe | Thinkers GK</title><body><main><h1>Stop marketing email?</h1><p>Confirm that Thinkers GK should stop sending business marketing to ${safeEmail}.</p><form method="post" action="/api/email/unsubscribe?email=${encodeURIComponent(email)}&amp;token=${safeToken}"><button type="submit">Unsubscribe</button></form></main></body></html>`, { status: 200, headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store" } });
  }
  await suppressEmail(env, email, "unsubscribe", "one-click");
  return jsonResp2({ success: true, unsubscribed: true });
}
__name(handleUnsubscribe, "handleUnsubscribe");
async function handleEmailAudit(request, env) {
  const url = new URL(request.url);
  const key = url.searchParams.get("key");
  if (!key || key !== env.ADMIN_KEY) {
    return jsonResp2({ error: "Unauthorized" }, 401);
  }
  const list = await env.SUBMISSIONS.list({ prefix: "email:sent:", limit: 50 });
  const emails = [];
  for (const item of list.keys) {
    const data = await env.SUBMISSIONS.get(item.name, "json");
    if (data) emails.push(data);
  }
  emails.sort((a, b) => new Date(b.sent_at) - new Date(a.sent_at));
  return jsonResp2({ count: emails.length, emails });
}
__name(handleEmailAudit, "handleEmailAudit");
function jsonResp2(data, status = 200, origin = "") {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "Content-Type": "application/json",
      "Access-Control-Allow-Origin": origin || "*",
      "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type, Accept, Authorization, X-Admin-Key"
    }
  });
}
__name(jsonResp2, "jsonResp");
function escapeHtml2(str) {
  return String(str).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}
__name(escapeHtml2, "escapeHtml");
function buildHtmlEmail(plainBody, senderName, senderTitle, optOutUrl = "") {
  const bodyParagraphs = plainBody.split("\n").map(
    (line) => line.trim() ? `<p style="margin:0 0 14px 0;font-size:15px;color:#222;line-height:1.7;">${escapeHtml2(line)}</p>` : ""
  ).filter(Boolean).join("\n        ");
  const signature = buildSignature(senderName, senderTitle);
  const optOut = optOutUrl ? `<p style="margin:20px 0 0;font-size:11px;color:#666;line-height:1.5;">To stop receiving business communications from Thinkers GK, <a href="${escapeHtml2(optOutUrl)}" style="color:#2563eb;">unsubscribe here</a> or reply with \u201Cunsubscribe\u201D / \u201C\u914D\u4FE1\u505C\u6B62\u201D.</p>` : "";
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <meta http-equiv="X-UA-Compatible" content="IE=edge">
  <title>Email from ${escapeHtml2(senderName)}</title>
</head>
<body style="margin:0;padding:0;background-color:#f5f5f5;font-family:Arial,Helvetica,sans-serif;">
  <!-- Outer wrapper for background color -->
  <table cellpadding="0" cellspacing="0" border="0" width="100%" style="background-color:#f5f5f5;">
    <tr><td align="center" style="padding:24px 16px;">
      <!-- Inner content card -->
      <table cellpadding="0" cellspacing="0" border="0" width="600" style="max-width:600px;background-color:#ffffff;border-radius:8px;overflow:hidden;">
        <!-- Body content -->
        <tr><td style="padding:32px 32px 16px 32px;">
          ${bodyParagraphs}
        </td></tr>
        <!-- Signature -->
        <tr><td style="padding:0 32px 32px 16px;">
          ${signature}
          ${optOut}
        </td></tr>
      </table>
    </td></tr>
  </table>
</body>
</html>`;
}
__name(buildHtmlEmail, "buildHtmlEmail");

// src/email-worker.js
async function emailHandler(message, env) {
  const { from, to } = message;
  try {
    const rawEmail = await streamToText(message.raw);
    const parsed = parseEmail(rawEmail, from, to);
    const id = crypto.randomUUID();
    const timestamp = (/* @__PURE__ */ new Date()).toISOString();
    const toLocal = to.split("@")[0] || "info";
    const key = `inbox:${toLocal}:${timestamp}:${id}`;
    await env.SUBMISSIONS.put(key, JSON.stringify({
      id,
      from: parsed.from || from,
      to,
      toLocal,
      subject: parsed.subject || "(no subject)",
      date: timestamp,
      body: parsed.body.slice(0, 1e4),
      bodyHtml: parsed.bodyHtml ? parsed.bodyHtml.slice(0, 2e4) : null,
      headers: parsed.headers,
      isRead: false,
      isReply: /^Re:/i.test(parsed.subject || "")
    }), {
      expirationTtl: 90 * 24 * 60 * 60
      // 90 days
    });
    console.log(`[email-in] Stored: ${from} \u2192 ${to} "${parsed.subject}" (${key})`);
    await message.forward(env.FORWARD_TO || "thinkerstars@gmail.com");
  } catch (err) {
    console.error("[email-in] Processing failed:", err);
    try {
      await message.forward(env.FORWARD_TO || "thinkerstars@gmail.com");
    } catch (fwdErr) {
      console.error("[email-in] Forward also failed:", fwdErr);
      message.setReject("Processing error");
    }
  }
}
__name(emailHandler, "emailHandler");
async function handleInboxList(request, env) {
  const url = new URL(request.url);
  const account = url.searchParams.get("account") || "info";
  const limit = Math.min(parseInt(url.searchParams.get("limit") || "20"), 50);
  const origin = request.headers.get("Origin") || "";
  const wantPreview = url.searchParams.get("preview") === "true";
  const prefix = `inbox:${account}:`;
  const list = await env.SUBMISSIONS.list({ prefix, limit: 1e3 });
  const sortedKeys = list.keys.slice().sort((a, b) => (b.name || "").localeCompare(a.name || ""));
  const emails = [];
  if (wantPreview) {
    const previewCount = Math.min(limit, 10);
    for (const item of sortedKeys.slice(0, previewCount)) {
      const data = await env.SUBMISSIONS.get(item.name, "json");
      if (data) {
        emails.push({
          id: data.id,
          key: item.name,
          from: data.from,
          to: data.to,
          subject: data.subject,
          date: data.date,
          preview: (data.body || "").slice(0, 200),
          isRead: data.isRead,
          isReply: data.isReply
        });
      }
    }
  } else {
    for (const item of sortedKeys.slice(0, limit)) {
      const parts = item.name.split(":");
      emails.push({
        key: item.name,
        id: parts[3] || "",
        date: parts[2] || "",
        account: parts[1] || account,
        // These fields require a get() — caller uses /api/inbox/read for full data
        from: null,
        to: null,
        subject: null,
        preview: null,
        isRead: null,
        isReply: null
      });
    }
  }
  emails.sort((a, b) => (b.date || "").localeCompare(a.date || ""));
  return new Response(JSON.stringify({
    account,
    count: emails.length,
    emails: emails.slice(0, limit)
  }), {
    headers: {
      "Content-Type": "application/json",
      "Access-Control-Allow-Origin": origin || "*",
      "Cache-Control": "public, max-age=60"
      // Cache for 60s — reduces repeated hits
    }
  });
}
__name(handleInboxList, "handleInboxList");
async function handleInboxRead(request, env) {
  const url = new URL(request.url);
  const key = url.searchParams.get("key");
  const origin = request.headers.get("Origin") || "";
  if (!key) {
    return new Response(JSON.stringify({ error: "key parameter required" }), {
      status: 400,
      headers: { "Content-Type": "application/json" }
    });
  }
  const data = await env.SUBMISSIONS.get(key, "json");
  if (!data) {
    return new Response(JSON.stringify({ error: "Email not found" }), {
      status: 404,
      headers: { "Content-Type": "application/json" }
    });
  }
  if (!data.isRead) {
    data.isRead = true;
    await env.SUBMISSIONS.put(key, JSON.stringify(data), {
      expirationTtl: 90 * 24 * 60 * 60
    });
  }
  return new Response(JSON.stringify(data), {
    headers: {
      "Content-Type": "application/json",
      "Access-Control-Allow-Origin": origin || "*",
      "Cache-Control": "public, max-age=300"
      // Cache 5min — email content doesn't change
    }
  });
}
__name(handleInboxRead, "handleInboxRead");
async function streamToText(readableStream) {
  const reader = readableStream.getReader();
  const decoder = new TextDecoder();
  let result = "";
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    result += decoder.decode(value, { stream: true });
  }
  return result;
}
__name(streamToText, "streamToText");
function parseEmail(raw, fallbackFrom, fallbackTo) {
  const headers = {};
  let body = "";
  let bodyHtml = null;
  const headerEnd = raw.indexOf("\r\n\r\n");
  const headerSection = headerEnd > 0 ? raw.slice(0, headerEnd) : raw.slice(0, 2e3);
  const bodySection = headerEnd > 0 ? raw.slice(headerEnd + 4) : "";
  const headerLines = headerSection.replace(/\r\n\s+/g, " ").split("\r\n");
  for (const line of headerLines) {
    const colonIdx = line.indexOf(":");
    if (colonIdx > 0) {
      const name = line.slice(0, colonIdx).trim().toLowerCase();
      const value = line.slice(colonIdx + 1).trim();
      headers[name] = value;
    }
  }
  const contentType = headers["content-type"] || "";
  const boundaryMatch = contentType.match(/boundary="?([^";\s]+)"?/);
  if (boundaryMatch) {
    const boundary = boundaryMatch[1];
    const parts = bodySection.split("--" + boundary);
    for (const part of parts) {
      const partHeaderEnd = part.indexOf("\r\n\r\n");
      if (partHeaderEnd < 0) continue;
      const partHeaders = part.slice(0, partHeaderEnd).toLowerCase();
      let partBody = part.slice(partHeaderEnd + 4).replace(/--$/, "").trim();
      if (partHeaders.includes("base64")) {
        partBody = decodeBase64Utf8(partBody.replace(/\s/g, ""));
      } else if (partHeaders.includes("quoted-printable")) {
        partBody = decodeQuotedPrintable(partBody);
      }
      if (partHeaders.includes("text/plain") && !body) {
        body = partBody;
      } else if (partHeaders.includes("text/html") && !bodyHtml) {
        bodyHtml = partBody;
      }
    }
  }
  if (!body && bodySection) {
    let decoded = bodySection;
    const transferEncoding = (headers["content-transfer-encoding"] || "").toLowerCase();
    if (transferEncoding.includes("base64")) {
      decoded = decodeBase64Utf8(decoded.replace(/\s/g, ""));
    } else if (transferEncoding.includes("quoted-printable")) {
      decoded = decodeQuotedPrintable(decoded);
    }
    if (contentType.includes("text/html")) {
      bodyHtml = decoded;
      body = decoded.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
    } else {
      body = decoded;
    }
  }
  return {
    from: headers["from"] || fallbackFrom,
    to: headers["to"] || fallbackTo,
    subject: decodeHeader(headers["subject"] || ""),
    date: headers["date"] || (/* @__PURE__ */ new Date()).toISOString(),
    body,
    bodyHtml,
    headers: {
      messageId: headers["message-id"],
      inReplyTo: headers["in-reply-to"],
      references: headers["references"]
    }
  };
}
__name(parseEmail, "parseEmail");
function decodeQuotedPrintable(str) {
  const cleaned = str.replace(/=\r?\n/g, "");
  const bytes = [];
  for (let i = 0; i < cleaned.length; i++) {
    if (cleaned[i] === "=" && i + 2 < cleaned.length && /[0-9A-Fa-f]{2}/.test(cleaned.slice(i + 1, i + 3))) {
      bytes.push(parseInt(cleaned.slice(i + 1, i + 3), 16));
      i += 2;
    } else {
      bytes.push(cleaned.charCodeAt(i));
    }
  }
  return new TextDecoder("utf-8", { fatal: false }).decode(new Uint8Array(bytes));
}
__name(decodeQuotedPrintable, "decodeQuotedPrintable");
function decodeBase64Utf8(b64) {
  const binaryStr = atob(b64);
  const bytes = new Uint8Array(binaryStr.length);
  for (let i = 0; i < binaryStr.length; i++) {
    bytes[i] = binaryStr.charCodeAt(i);
  }
  return new TextDecoder("utf-8", { fatal: false }).decode(bytes);
}
__name(decodeBase64Utf8, "decodeBase64Utf8");
function decodeHeader(str) {
  return str.replace(/=\?([^?]+)\?([BQ])\?([^?]+)\?=/gi, (_, charset, encoding, value) => {
    if (encoding.toUpperCase() === "B") {
      return decodeBase64Utf8(value);
    }
    return decodeQuotedPrintable(value.replace(/_/g, " "));
  });
}
__name(decodeHeader, "decodeHeader");

// src/index.js
var index_default = {
  // Handle incoming emails via Cloudflare Email Routing
  async email(message, env, ctx) {
    await emailHandler(message, env);
  },
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    const path = url.pathname;
    if (request.method === "OPTIONS") {
      return handleCORS(env);
    }
    try {
      if (path === "/api/health" && request.method === "GET") {
        const chatPrimaryProvider = String(env.AI_CHAT_PRIMARY_PROVIDER || "gemini").toLowerCase();
        const geminiEnabled = !!env.GEMINI_API_KEY && env.GEMINI_ENABLED !== "false";
        const workersEnabled = !!env.AI;
        const groqEnabled = !!env.GROQ_API_KEY && env.GROQ_ENABLED !== "false";
        return jsonResponse({
          status: "ok",
          timestamp: (/* @__PURE__ */ new Date()).toISOString(),
          version: "3.2.0",
          ai: geminiEnabled || workersEnabled || groqEnabled,
          ai_status: "configured_not_probed",
          ai_provider: chatPrimaryProvider === "workers-ai" && workersEnabled ? env.WORKERS_AI_MODEL || "workers-ai" : geminiEnabled ? "gemini-2.0-flash" : workersEnabled ? env.WORKERS_AI_MODEL || "workers-ai" : "none",
          chat_primary_provider: chatPrimaryProvider,
          providers: {
            gemini: { configured: !!env.GEMINI_API_KEY, enabled: geminiEnabled, live_verified: false },
            workers_ai: { configured: workersEnabled, enabled: workersEnabled, live_verified: false },
            groq: {
              configured: !!env.GROQ_API_KEY,
              enabled: groqEnabled,
              model: env.GROQ_MODEL || "meta-llama/llama-4-scout-17b-16e-instruct",
              live_verified: false
            }
          }
        });
      }
      if (path === "/api/contact" && request.method === "POST") {
        return await handleContact(request, env, ctx);
      }
      if (path === "/api/intake" && request.method === "POST") {
        return await handleIntake(request, env, ctx);
      }
      if (path === "/api/chat" && request.method === "POST") {
        return jsonResponse({ error: "Chat has been retired" }, 410);
      }
      if (path === "/api/chat/escalate" && request.method === "POST") {
        return jsonResponse({ error: "Chat has been retired" }, 410);
      }
      if (path === "/api/email/send" && request.method === "POST") {
        return await handleSendEmail(request, env);
      }
      if (path === "/api/email/audit" && request.method === "GET") {
        return await handleEmailAudit(request, env);
      }
      if (path === "/api/email/unsubscribe" && (request.method === "GET" || request.method === "POST")) {
        return await handleUnsubscribe(request, env);
      }
      if (path === "/api/inbox" && request.method === "GET") {
        return await handleInboxList(request, env);
      }
      if (path === "/api/inbox/read" && request.method === "GET") {
        return await handleInboxRead(request, env);
      }
      if (path === "/api/submissions" && request.method === "GET") {
        return await handleListSubmissions(request, env);
      }
      if (path === "/api/resend/logs" && request.method === "GET") {
        return await handleResendLogs(request, env);
      }
      if (path === "/api/resend/status" && request.method === "GET") {
        return await handleResendStatus(request, env);
      }
      if (path === "/api/ai/complete" && request.method === "POST") {
        return await handleAIComplete(request, env);
      }
      return jsonResponse({ error: "Not found" }, 404);
    } catch (err) {
      console.error("Worker error:", err);
      return jsonResponse({ error: "Internal server error" }, 500);
    }
  }
};
async function handleContact(request, env, ctx) {
  const origin = request.headers.get("Origin") || "";
  if (env.ENVIRONMENT === "production" && !isAllowedOrigin(origin, env)) {
    return jsonResponse({ success: false, message: "Forbidden" }, 403);
  }
  let data;
  try {
    data = await request.json();
  } catch {
    return jsonResponse({ success: false, message: "Invalid JSON" }, 400);
  }
  const { name, email, message } = data;
  if (!name || !email || !message) {
    return jsonResponse({ success: false, message: "Name, email, and message are required" }, 400);
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return jsonResponse({ success: false, message: "Invalid email address" }, 400);
  }
  if (data.botcheck) {
    return jsonResponse({ success: true, message: "Message sent successfully" });
  }
  const submission = {
    id: crypto.randomUUID(),
    timestamp: (/* @__PURE__ */ new Date()).toISOString(),
    name: sanitize(name),
    email: sanitize(email),
    company: sanitize(data.company || ""),
    service: sanitize(data.service || ""),
    message: sanitize(message),
    source: "website-contact",
    ip: request.headers.get("CF-Connecting-IP") || "unknown",
    country: request.headers.get("CF-IPCountry") || "unknown",
    userAgent: request.headers.get("User-Agent") || "unknown"
  };
  await storeSubmission(env, submission);
  return jsonResponse({ success: true, message: "Message sent successfully" }, 200, origin);
}
__name(handleContact, "handleContact");
async function handleIntake(request, env, ctx) {
  const origin = request.headers.get("Origin") || "";
  if (env.ENVIRONMENT === "production" && !isAllowedOrigin(origin, env)) {
    return jsonResponse({ success: false, message: "Forbidden" }, 403);
  }
  let data;
  try {
    data = await request.json();
  } catch {
    return jsonResponse({ success: false, message: "Invalid JSON" }, 400);
  }
  const { name, email, message } = data;
  if (!name || !email || !message) {
    return jsonResponse({ success: false, message: "Name, email, and message are required" }, 400);
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return jsonResponse({ success: false, message: "Invalid email address" }, 400);
  }
  if (data.botcheck) {
    return jsonResponse({ success: true, message: "Thank you for your inquiry" });
  }
  const submission = {
    id: crypto.randomUUID(),
    timestamp: (/* @__PURE__ */ new Date()).toISOString(),
    name: sanitize(name),
    email: sanitize(email),
    company: sanitize(data.company || ""),
    service: sanitize(data.service || ""),
    message: sanitize(message),
    // Intake-specific fields
    employees: sanitize(data.employees || ""),
    budget: sanitize(data.budget || ""),
    timeline: sanitize(data.timeline || ""),
    current_provider: sanitize(data.current_provider || ""),
    pain_points: sanitize(data.pain_points || ""),
    location: sanitize(data.location || ""),
    desired_outcome: sanitize(data.desired_outcome || ""),
    success_definition: sanitize(data.success_definition || ""),
    evidence_required: sanitize(data.evidence_required || ""),
    preferred_language: sanitize(data.preferred_language || ""),
    source: "website-intake",
    ip: request.headers.get("CF-Connecting-IP") || "unknown",
    country: request.headers.get("CF-IPCountry") || "unknown",
    userAgent: request.headers.get("User-Agent") || "unknown"
  };
  await storeSubmission(env, submission);
  return jsonResponse({ success: true, message: "Thank you for your inquiry. We will be in touch shortly." }, 200, origin);
}
__name(handleIntake, "handleIntake");
async function handleListSubmissions(request, env) {
  const url = new URL(request.url);
  const key = readBearerToken(request);
  if (!key || key !== env.ADMIN_KEY) {
    return jsonResponse({ error: "Unauthorized" }, 401);
  }
  const requestedType = url.searchParams.get("type");
  const prefixes = requestedType === "intake" ? ["intake:"] : requestedType === "contact" ? ["contact:"] : ["intake:", "contact:"];
  const submissions = [];
  for (const prefix of prefixes) {
    const list = await env.SUBMISSIONS.list({ prefix, limit: 100 });
    for (const item of list.keys) {
      const data = await env.SUBMISSIONS.get(item.name, "json");
      if (data) submissions.push(data);
    }
  }
  submissions.sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));
  return jsonResponse({ count: submissions.length, submissions });
}
__name(handleListSubmissions, "handleListSubmissions");
async function handleResendLogs(request, env) {
  const url = new URL(request.url);
  const key = url.searchParams.get("key");
  if (!key || key !== env.ADMIN_KEY) {
    return jsonResponse({ error: "Unauthorized" }, 401);
  }
  const list = await env.SUBMISSIONS.list({ prefix: "resend-log:", limit: 50 });
  const logs = [];
  for (const item of list.keys) {
    const data = await env.SUBMISSIONS.get(item.name, "json");
    if (data) logs.push(data);
  }
  logs.sort((a, b) => new Date(b.timestamp || 0) - new Date(a.timestamp || 0));
  return jsonResponse({ count: logs.length, logs });
}
__name(handleResendLogs, "handleResendLogs");
async function handleResendStatus(request, env) {
  const url = new URL(request.url);
  const key = url.searchParams.get("key");
  if (!key || key !== env.ADMIN_KEY) {
    return jsonResponse({ error: "Unauthorized" }, 401);
  }
  return jsonResponse({
    hasResendKey: !!env.RESEND_API_KEY,
    resendFrom: env.RESEND_FROM || null,
    forwardTo: env.FORWARD_TO || null
  });
}
__name(handleResendStatus, "handleResendStatus");
async function storeSubmission(env, submission) {
  try {
    const prefix = submission.source === "website-intake" ? "intake" : "contact";
    const key = `${prefix}:${submission.timestamp}:${submission.id}`;
    await env.SUBMISSIONS.put(key, JSON.stringify(submission), {
      expirationTtl: 90 * 24 * 60 * 60
    });
    console.log(`Stored ${prefix} submission ${submission.id}`);
  } catch (err) {
    console.error("KV store error:", err);
  }
}
__name(storeSubmission, "storeSubmission");
async function handleAIComplete(request, env) {
  const authHeader = request.headers.get("Authorization") || "";
  const token = authHeader.replace("Bearer ", "");
  if (!env.AGENT_API_KEY || token !== env.AGENT_API_KEY) {
    return jsonResponse({ error: "Unauthorized" }, 401);
  }
  if (!env.AI) {
    return jsonResponse({ error: "Workers AI not available" }, 503);
  }
  let body;
  try {
    body = await request.json();
  } catch {
    return jsonResponse({ error: "Invalid JSON" }, 400);
  }
  const { messages, model, max_tokens } = body;
  if (!messages || !messages.length) {
    return jsonResponse({ error: "Missing messages" }, 400);
  }
  const allowedModels = [
    "@cf/meta/llama-3.3-70b-instruct-fp8-fast",
    "@cf/meta/llama-3.1-8b-instruct",
    "@cf/mistral/mistral-7b-instruct-v0.2",
    "@cf/qwen/qwen1.5-14b-chat-awq"
  ];
  const selectedModel = allowedModels.includes(model) ? model : allowedModels[0];
  try {
    const result = await env.AI.run(selectedModel, {
      messages,
      max_tokens: Math.min(max_tokens || 500, 2e3),
      temperature: 0.7
    });
    return jsonResponse({
      reply: result.response || result.result || "",
      model: selectedModel,
      provider: "cloudflare-workers-ai"
    });
  } catch (err) {
    console.error("Workers AI error:", err);
    return jsonResponse({ error: "AI generation failed: " + err.message }, 500);
  }
}
__name(handleAIComplete, "handleAIComplete");
function jsonResponse(data, status = 200, origin = "") {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "Content-Type": "application/json",
      "Access-Control-Allow-Origin": origin || "*",
      "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type, Accept"
    }
  });
}
__name(jsonResponse, "jsonResponse");
function isAllowedOrigin(origin, env) {
  if (!origin) return false;
  try {
    const host = new URL(origin).hostname.toLowerCase();
    return host === "thinkersgk.com" || host === "www.thinkersgk.com" || env.ENVIRONMENT !== "production" && (host === "localhost" || host === "127.0.0.1");
  } catch {
    return false;
  }
}
__name(isAllowedOrigin, "isAllowedOrigin");
function readBearerToken(request) {
  const match = (request.headers.get("authorization") || "").match(/^Bearer\s+(.+)$/i);
  return match ? match[1].trim() : "";
}
__name(readBearerToken, "readBearerToken");
function handleCORS(env) {
  return new Response(null, {
    status: 204,
    headers: {
      "Access-Control-Allow-Origin": env.ALLOWED_ORIGIN || "*",
      "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type, Accept",
      "Access-Control-Max-Age": "86400"
    }
  });
}
__name(handleCORS, "handleCORS");
function sanitize(str) {
  return String(str).trim().slice(0, 2e3);
}
__name(sanitize, "sanitize");
export {
  index_default as default
};
//# sourceMappingURL=index.js.map
