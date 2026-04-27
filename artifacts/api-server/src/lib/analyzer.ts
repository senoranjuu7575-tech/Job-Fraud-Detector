import { getClassifier } from "./ml-model";
import type { Prediction } from "./ml-classifier";

export type KeywordHit = { keyword: string; weight: number };

export type AnalyzerOutput = {
  verdict: "fake" | "safe";
  confidence: number;
  riskLevel: "low" | "medium" | "high";
  reasons: string[];
  keywords: KeywordHit[];
  explanation: string;
  ruleBased: { verdict: "fake" | "safe"; confidence: number };
  ml: {
    verdict: "fake" | "safe";
    confidence: number;
    scores: { fake: number; safe: number };
    topTokens: { token: string; contribution: number }[];
  };
};

type Rule = {
  pattern: RegExp;
  keyword: string;
  weight: number;
  reason: string;
};

const RULES: Rule[] = [
  {
    pattern: /\bwhats?app\b/i,
    keyword: "whatsapp",
    weight: 18,
    reason: "Asks candidates to contact via WhatsApp",
  },
  {
    pattern: /\btelegram\b/i,
    keyword: "telegram",
    weight: 16,
    reason: "Routes communication through Telegram",
  },
  {
    pattern: /\bregistration\s+fees?\b|\bjoining\s+fees?\b|\bsecurity\s+deposit\b/i,
    keyword: "registration fee",
    weight: 22,
    reason: "Demands a registration or joining fee",
  },
  {
    pattern: /\bearn\s+(?:up\s+to\s+)?(?:rs\.?|inr|\$|usd)?\s*\d{3,}\s*(?:per|\/)\s*day\b/i,
    keyword: "earn money fast",
    weight: 20,
    reason: "Promises unrealistic daily earnings",
  },
  {
    pattern: /\bearn\s+money\s+(?:fast|quick|easy)\b|\bquick\s+money\b|\bfast\s+cash\b/i,
    keyword: "earn money fast",
    weight: 18,
    reason: "Uses 'earn money fast' style language",
  },
  {
    pattern: /\bno\s+experience\s+(?:required|needed)\b|\bzero\s+experience\b/i,
    keyword: "no experience",
    weight: 12,
    reason: "Claims no experience is required for a high-paying role",
  },
  {
    pattern: /\bwork\s+from\s+home\b/i,
    keyword: "work from home",
    weight: 8,
    reason: "Generic 'work from home' framing without role detail",
  },
  {
    pattern: /\bdata\s+entry\b/i,
    keyword: "data entry",
    weight: 6,
    reason: "Vague data entry role often used in scams",
  },
  {
    pattern: /\bpart[-\s]?time\s+job\b/i,
    keyword: "part time job",
    weight: 6,
    reason: "Generic part-time job language",
  },
  {
    pattern: /\binvestment\b|\bdeposit\s+required\b|\bpay\s+upfront\b/i,
    keyword: "investment",
    weight: 22,
    reason: "Asks for upfront investment from the applicant",
  },
  {
    pattern: /\binterested\s+candidates?\b/i,
    keyword: "interested candidates",
    weight: 5,
    reason: "Generic 'interested candidates contact us' phrasing",
  },
  {
    pattern: /\bcontact\s+(?:on|via|@)?\s*\+?\d[\d\s\-]{6,}/i,
    keyword: "personal phone",
    weight: 14,
    reason: "Provides a personal phone number rather than a company channel",
  },
  {
    pattern: /\bgmail\.com\b|\byahoo\.com\b|\boutlook\.com\b|\bhotmail\.com\b/i,
    keyword: "personal email",
    weight: 10,
    reason: "Uses a personal email domain instead of a company domain",
  },
  {
    pattern: /\bguarantee(?:d)?\s+(?:job|placement|income|salary)\b/i,
    keyword: "guaranteed job",
    weight: 16,
    reason: "Guarantees employment or income — a classic scam signal",
  },
  {
    pattern: /\bclick\s+(?:here|the\s+link)\b|\bregister\s+now\b/i,
    keyword: "click here",
    weight: 8,
    reason: "Pressures the candidate to click an external link",
  },
  {
    pattern: /\burgent(?:ly)?\s+(?:hiring|required)\b/i,
    keyword: "urgent hiring",
    weight: 8,
    reason: "Uses urgency to bypass normal due diligence",
  },
  {
    pattern: /\b(?:rs\.?|inr|\$|usd)\s*\d{4,}\s*(?:-|to)\s*(?:rs\.?|inr|\$|usd)?\s*\d{4,}\s*(?:per|\/)\s*day\b/i,
    keyword: "unrealistic salary",
    weight: 18,
    reason: "Salary range per day is far above market norms",
  },
  {
    pattern: /\bbitcoin\b|\bcrypto\b|\busdt\b/i,
    keyword: "crypto payout",
    weight: 14,
    reason: "Mentions cryptocurrency as a payment channel",
  },
];

const POSITIVE_SIGNALS: { pattern: RegExp; weight: number; reason: string }[] = [
  {
    pattern: /\bbachelor'?s?\b|\bmaster'?s?\b|\bdegree\b|\bb\.tech\b|\bm\.tech\b/i,
    weight: 6,
    reason: "Mentions formal degree requirements",
  },
  {
    pattern: /\b\d+\+?\s*years?\s+(?:of\s+)?experience\b/i,
    weight: 8,
    reason: "Specifies concrete years of experience",
  },
  {
    pattern: /\b(?:javascript|python|java|typescript|sql|react|node|aws|kubernetes|docker)\b/i,
    weight: 6,
    reason: "Lists specific technical skills",
  },
  {
    pattern: /\bbenefits?\b|\bhealth\s+insurance\b|\bequity\b|\b401k\b|\bpf\b|\bprovident\s+fund\b/i,
    weight: 6,
    reason: "Describes legitimate benefits package",
  },
  {
    pattern: /\bteam\b|\bcollaborate\b|\bcross[-\s]?functional\b/i,
    weight: 3,
    reason: "Describes team and collaboration context",
  },
  {
    pattern: /\b(?:linkedin|careers\.|\.com\/careers|\.com\/jobs)\b/i,
    weight: 5,
    reason: "Routes applicants through a real careers page",
  },
];

export function analyzeJobText(rawText: string): AnalyzerOutput {
  const text = rawText.trim();
  const length = text.length;

  // Aggregate fraud signals
  const hits = new Map<string, KeywordHit>();
  const reasonsSet = new Set<string>();
  let fraudScore = 0;

  for (const rule of RULES) {
    if (rule.pattern.test(text)) {
      fraudScore += rule.weight;
      reasonsSet.add(rule.reason);
      const existing = hits.get(rule.keyword);
      if (existing) {
        existing.weight += rule.weight;
      } else {
        hits.set(rule.keyword, { keyword: rule.keyword, weight: rule.weight });
      }
    }
  }

  // Subtract positive signals (legitimacy)
  let legitimacyScore = 0;
  const positiveReasons: string[] = [];
  for (const signal of POSITIVE_SIGNALS) {
    if (signal.pattern.test(text)) {
      legitimacyScore += signal.weight;
      positiveReasons.push(signal.reason);
    }
  }

  // Length penalty: very short job posts are suspicious
  if (length < 200) {
    fraudScore += 6;
    reasonsSet.add("Job description is unusually short for a real posting");
  }

  // Excess emojis / all caps
  const upperRatio =
    text.length > 0
      ? (text.replace(/[^A-Z]/g, "").length /
          Math.max(1, text.replace(/[^A-Za-z]/g, "").length)) *
        100
      : 0;
  if (upperRatio > 35 && text.length > 80) {
    fraudScore += 6;
    reasonsSet.add("Heavy use of ALL CAPS");
  }

  const netScore = Math.max(0, fraudScore - legitimacyScore * 0.6);
  // Map net score to confidence 0-100 with a soft sigmoid-ish curve
  const confidenceRaw = Math.min(99, Math.round((netScore / 60) * 100));
  const verdict: "fake" | "safe" =
    netScore >= 22 ? "fake" : "safe";

  // Confidence is the model's certainty in the chosen verdict
  let confidence: number;
  if (verdict === "fake") {
    confidence = Math.max(55, Math.min(99, confidenceRaw + 20));
  } else {
    // For safe, confidence is higher when fraud score is low
    const inverted = Math.max(
      0,
      100 - confidenceRaw - Math.max(0, 20 - legitimacyScore * 2),
    );
    confidence = Math.max(55, Math.min(99, inverted));
  }

  let riskLevel: "low" | "medium" | "high";
  if (verdict === "fake") {
    riskLevel = netScore >= 50 ? "high" : netScore >= 30 ? "medium" : "medium";
  } else {
    riskLevel = netScore >= 14 ? "medium" : "low";
  }

  const reasons =
    verdict === "fake"
      ? Array.from(reasonsSet).slice(0, 6)
      : positiveReasons.length > 0
        ? positiveReasons.slice(0, 5)
        : [
            "No common fraud keywords detected",
            "Tone and structure resemble a legitimate posting",
          ];

  const keywords = Array.from(hits.values()).sort(
    (a, b) => b.weight - a.weight,
  );

  const ruleBased = { verdict, confidence };

  // Run ML classifier and combine
  const mlPrediction = runMlPrediction(text);

  // Combined verdict: average of rule-confidence and ML probability,
  // each cast as "probability that the post is FAKE".
  const ruleFakeProb = verdict === "fake" ? confidence / 100 : 1 - confidence / 100;
  const mlFakeProb = mlPrediction.scores.fake;
  const combinedFake = (ruleFakeProb + mlFakeProb) / 2;

  const finalVerdict: "fake" | "safe" = combinedFake >= 0.5 ? "fake" : "safe";
  const finalConfidence = Math.max(
    55,
    Math.min(99, Math.round((finalVerdict === "fake" ? combinedFake : 1 - combinedFake) * 100)),
  );
  const finalRiskLevel: "low" | "medium" | "high" =
    finalVerdict === "fake"
      ? combinedFake >= 0.8
        ? "high"
        : combinedFake >= 0.6
          ? "medium"
          : "medium"
      : combinedFake >= 0.35
        ? "medium"
        : "low";

  const explanation = buildExplanation({
    verdict: finalVerdict,
    confidence: finalConfidence,
    riskLevel: finalRiskLevel,
    reasons,
    keywords,
    netScore,
    legitimacyScore,
  });

  return {
    verdict: finalVerdict,
    confidence: finalConfidence,
    riskLevel: finalRiskLevel,
    reasons,
    keywords,
    explanation,
    ruleBased,
    ml: {
      verdict: mlPrediction.label,
      confidence: Math.round(mlPrediction.probability * 100),
      scores: mlPrediction.scores,
      topTokens: mlPrediction.topTokens,
    },
  };
}

function runMlPrediction(text: string): Prediction {
  const classifier = getClassifier();
  return classifier.predict(text);
}

function buildExplanation(args: {
  verdict: "fake" | "safe";
  confidence: number;
  riskLevel: "low" | "medium" | "high";
  reasons: string[];
  keywords: KeywordHit[];
  netScore: number;
  legitimacyScore: number;
}): string {
  const { verdict, confidence, riskLevel, reasons, keywords } = args;

  if (verdict === "fake") {
    const intro =
      riskLevel === "high"
        ? "This posting shows multiple strong signals of a recruitment scam."
        : "Several patterns in this posting match known recruitment-scam playbooks.";
    const keywordPart =
      keywords.length > 0
        ? ` JobGuard flagged terms like ${keywords
            .slice(0, 3)
            .map((k) => `"${k.keyword}"`)
            .join(", ")} which are commonly used by fraudulent posters to lure applicants and harvest money or personal data.`
        : "";
    const reasonPart =
      reasons.length > 0
        ? ` Concretely: ${reasons.slice(0, 3).join("; ")}.`
        : "";
    return `${intro}${keywordPart}${reasonPart} Confidence: ${confidence}%. Treat this opportunity with extreme caution and never share personal documents or send money.`;
  }

  const intro =
    riskLevel === "low"
      ? "This posting reads like a legitimate hiring opportunity."
      : "This posting mostly looks legitimate, but a couple of patterns deserve a closer look.";
  const reasonPart =
    reasons.length > 0
      ? ` Positive signals include: ${reasons.slice(0, 3).join("; ")}.`
      : "";
  return `${intro}${reasonPart} Confidence: ${confidence}%. As always, verify the company, the recruiter, and the role through the company's official careers page before sharing any personal information.`;
}

export function generateAiInsight(args: {
  total: number;
  fake: number;
  safe: number;
}): string {
  const { total, fake, safe } = args;
  if (total === 0) {
    return "You have not analyzed any postings yet. Start by pasting a job description into the Analyzer.";
  }
  const safePct = Math.round((safe / total) * 100);
  const fakePct = 100 - safePct;
  if (fakePct >= 60) {
    return `${fakePct}% of the postings you analyzed are flagged as fake. JobGuard is shielding you from a high-risk pipeline — keep filtering aggressively.`;
  }
  if (fakePct >= 30) {
    return `Roughly ${fakePct}% of recent postings you analyzed look fraudulent. Stay alert: scammers blend in with legitimate listings, so keep verifying every offer.`;
  }
  return `You are doing great — ${safePct}% of the jobs you analyzed look safe. Keep being careful and stay protected.`;
}

export function generateKeyInsight(args: {
  total: number;
  fake: number;
  safe: number;
}): string {
  const { total, fake, safe } = args;
  if (total === 0) {
    return "Analyze a few job postings to unlock personalized insights.";
  }
  if (safe > fake) {
    return "Great job! You have more real job analyses than fake ones. Keep being cautious and stay safe.";
  }
  if (fake > safe) {
    return "More than half of your recent analyses were flagged as fake. Consider tightening the sources where you discover roles.";
  }
  return "Your recent analyses are evenly split between safe and fake postings. Stay vigilant.";
}
