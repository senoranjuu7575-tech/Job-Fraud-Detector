import { Router, type IRouter } from "express";
import {
  AnalyzeJobBody,
  AnalyzeJobResponse,
  AnalyzeBatchBody,
  AnalyzeBatchResponse,
  AnalyzeUrlBody,
  AnalyzeUrlResponse,
} from "@workspace/api-zod";
import { requireAuth } from "../lib/auth";
import { analyzeJobText } from "../lib/analyzer";

const router: IRouter = Router();

router.post("/analyze", requireAuth, async (req, res): Promise<void> => {
  const parsed = AnalyzeJobBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const result = analyzeJobText(parsed.data.text);
  res.json(AnalyzeJobResponse.parse(result));
});

router.post("/analyze/batch", requireAuth, async (req, res): Promise<void> => {
  const parsed = AnalyzeBatchBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const items = parsed.data.items.map((item) => {
    const result = analyzeJobText(item.text);
    return {
      label: item.label,
      verdict: result.verdict,
      confidence: result.confidence,
      riskLevel: result.riskLevel,
      topReason:
        result.verdict === "fake" && result.reasons.length > 0
          ? result.reasons[0]
          : undefined,
    };
  });
  const fakeCount = items.filter((i) => i.verdict === "fake").length;
  res.json(
    AnalyzeBatchResponse.parse({
      total: items.length,
      fakeCount,
      safeCount: items.length - fakeCount,
      items,
    }),
  );
});

router.post("/analyze/url", requireAuth, async (req, res): Promise<void> => {
  const parsed = AnalyzeUrlBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  let parsedUrl: URL;
  try {
    parsedUrl = new URL(parsed.data.url);
  } catch {
    res.status(400).json({ error: "Invalid URL" });
    return;
  }
  if (parsedUrl.protocol !== "http:" && parsedUrl.protocol !== "https:") {
    res.status(400).json({ error: "Only http(s) URLs are supported" });
    return;
  }
  // Block private/loopback hosts to prevent SSRF
  const host = parsedUrl.hostname.toLowerCase();
  if (
    host === "localhost" ||
    host === "0.0.0.0" ||
    host.endsWith(".local") ||
    host.startsWith("127.") ||
    host.startsWith("10.") ||
    host.startsWith("192.168.") ||
    /^169\.254\./.test(host) ||
    /^172\.(1[6-9]|2\d|3[01])\./.test(host)
  ) {
    res.status(400).json({ error: "Cannot fetch private or loopback URLs" });
    return;
  }

  let html: string;
  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 8000);
    const resp = await fetch(parsedUrl.toString(), {
      signal: controller.signal,
      redirect: "follow",
      headers: {
        "User-Agent": "JobGuardAI/1.0 (+https://jobguard.ai)",
        Accept: "text/html,application/xhtml+xml",
      },
    });
    clearTimeout(timeout);
    if (!resp.ok) {
      res.status(400).json({ error: `Fetch failed with status ${resp.status}` });
      return;
    }
    const contentType = resp.headers.get("content-type") ?? "";
    if (!contentType.includes("text/html") && !contentType.includes("text/plain")) {
      res.status(400).json({ error: "URL did not return text content" });
      return;
    }
    html = await resp.text();
  } catch (err) {
    req.log?.warn({ err, url: parsedUrl.toString() }, "URL fetch failed");
    res.status(400).json({ error: "Failed to fetch the URL" });
    return;
  }

  const extractedText = extractTextFromHtml(html).slice(0, 5000);
  if (extractedText.trim().length < 50) {
    res
      .status(400)
      .json({ error: "Could not extract enough text from the page" });
    return;
  }
  const result = analyzeJobText(extractedText);
  res.json(
    AnalyzeUrlResponse.parse({
      sourceUrl: parsedUrl.toString(),
      extractedText,
      result,
    }),
  );
});

function extractTextFromHtml(html: string): string {
  return html
    .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, " ")
    .replace(/<style\b[^<]*(?:(?!<\/style>)<[^<]*)*<\/style>/gi, " ")
    .replace(/<noscript\b[^<]*(?:(?!<\/noscript>)<[^<]*)*<\/noscript>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/\s+/g, " ")
    .trim();
}

export default router;
