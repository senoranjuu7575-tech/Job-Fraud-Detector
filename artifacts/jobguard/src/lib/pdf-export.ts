import { jsPDF } from "jspdf";
import type { AnalysisResult, HistoryItem } from "@workspace/api-client-react";

export function exportAnalysisToPdf(args: {
  result: AnalysisResult;
  originalText: string;
}): void {
  const { result, originalText } = args;
  const doc = new jsPDF({ unit: "pt", format: "a4" });
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 48;
  const contentWidth = pageWidth - margin * 2;
  let y = margin;

  const ensureSpace = (needed: number) => {
    if (y + needed > pageHeight - margin) {
      doc.addPage();
      y = margin;
    }
  };

  // Title
  doc.setFont("helvetica", "bold");
  doc.setFontSize(22);
  doc.setTextColor(94, 92, 230);
  doc.text("JobGuard AI - Analysis Report", margin, y);
  y += 10;
  doc.setDrawColor(94, 92, 230);
  doc.setLineWidth(1.5);
  doc.line(margin, y, margin + contentWidth, y);
  y += 24;

  // Meta line
  doc.setFont("helvetica", "normal");
  doc.setFontSize(10);
  doc.setTextColor(120, 120, 130);
  doc.text(`Generated: ${new Date().toLocaleString()}`, margin, y);
  y += 28;

  // Verdict box
  const verdictColor: [number, number, number] =
    result.verdict === "fake" ? [220, 50, 50] : [40, 170, 110];
  doc.setFillColor(...verdictColor);
  doc.roundedRect(margin, y, contentWidth, 70, 6, 6, "F");
  doc.setTextColor(255, 255, 255);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(20);
  doc.text(`${result.verdict.toUpperCase()} POSTING`, margin + 16, y + 32);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(11);
  doc.text(
    `Final confidence: ${result.confidence}%   |   Risk: ${result.riskLevel.toUpperCase()}`,
    margin + 16,
    y + 54,
  );
  y += 90;

  // Side-by-side rule vs ML
  doc.setTextColor(40, 40, 50);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(13);
  doc.text("Detector Breakdown", margin, y);
  y += 18;
  doc.setFont("helvetica", "normal");
  doc.setFontSize(10);

  const halfWidth = (contentWidth - 12) / 2;
  doc.setFillColor(245, 245, 250);
  doc.roundedRect(margin, y, halfWidth, 56, 4, 4, "F");
  doc.roundedRect(margin + halfWidth + 12, y, halfWidth, 56, 4, 4, "F");
  doc.setFont("helvetica", "bold");
  doc.text("Rule-Based", margin + 10, y + 18);
  doc.text("ML (Naive Bayes)", margin + halfWidth + 22, y + 18);
  doc.setFont("helvetica", "normal");
  doc.text(
    `Verdict: ${result.ruleBased.verdict.toUpperCase()}   Confidence: ${result.ruleBased.confidence}%`,
    margin + 10,
    y + 38,
  );
  doc.text(
    `Verdict: ${result.ml.verdict.toUpperCase()}   Confidence: ${result.ml.confidence}%`,
    margin + halfWidth + 22,
    y + 38,
  );
  y += 76;

  // Explanation
  ensureSpace(60);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(13);
  doc.text("Explanation", margin, y);
  y += 16;
  doc.setFont("helvetica", "normal");
  doc.setFontSize(10);
  const explLines = doc.splitTextToSize(result.explanation, contentWidth);
  ensureSpace(explLines.length * 14);
  doc.text(explLines, margin, y);
  y += explLines.length * 14 + 16;

  // Reasons
  if (result.reasons.length > 0) {
    ensureSpace(40);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(13);
    doc.text(
      result.verdict === "fake" ? "Suspicious Signals" : "Positive Signals",
      margin,
      y,
    );
    y += 16;
    doc.setFont("helvetica", "normal");
    doc.setFontSize(10);
    for (const reason of result.reasons) {
      const lines = doc.splitTextToSize(`• ${reason}`, contentWidth);
      ensureSpace(lines.length * 14 + 4);
      doc.text(lines, margin, y);
      y += lines.length * 14 + 4;
    }
    y += 10;
  }

  // ML top tokens
  if (result.ml.topTokens.length > 0) {
    ensureSpace(40);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(13);
    doc.text("ML — Most Influential Words", margin, y);
    y += 16;
    doc.setFont("helvetica", "normal");
    doc.setFontSize(10);
    const tokenStr = result.ml.topTokens
      .slice(0, 8)
      .map((t) => `${t.token} (${t.contribution > 0 ? "+" : ""}${t.contribution.toFixed(2)})`)
      .join(",  ");
    const lines = doc.splitTextToSize(tokenStr, contentWidth);
    ensureSpace(lines.length * 14);
    doc.text(lines, margin, y);
    y += lines.length * 14 + 16;
  }

  // Original Text
  ensureSpace(40);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(13);
  doc.text("Original Job Description", margin, y);
  y += 16;
  doc.setFont("helvetica", "normal");
  doc.setFontSize(10);
  const textLines = doc.splitTextToSize(originalText, contentWidth);
  for (const line of textLines) {
    ensureSpace(14);
    doc.text(line, margin, y);
    y += 14;
  }

  // Footer on every page
  const pageCount = doc.getNumberOfPages();
  for (let i = 1; i <= pageCount; i++) {
    doc.setPage(i);
    doc.setFont("helvetica", "italic");
    doc.setFontSize(8);
    doc.setTextColor(150, 150, 160);
    doc.text(
      `JobGuard AI Report  •  Page ${i} of ${pageCount}`,
      pageWidth / 2,
      pageHeight - 20,
      { align: "center" },
    );
  }

  doc.save(`jobguard-report-${Date.now()}.pdf`);
}

export function exportHistoryItemToPdf(item: HistoryItem): void {
  const doc = new jsPDF({ unit: "pt", format: "a4" });
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 48;
  const contentWidth = pageWidth - margin * 2;
  let y = margin;

  const ensureSpace = (needed: number) => {
    if (y + needed > pageHeight - margin) {
      doc.addPage();
      y = margin;
    }
  };

  // Title
  doc.setFont("helvetica", "bold");
  doc.setFontSize(22);
  doc.setTextColor(94, 92, 230);
  doc.text("JobGuard AI - History Report", margin, y);
  y += 10;
  doc.setDrawColor(94, 92, 230);
  doc.setLineWidth(1.5);
  doc.line(margin, y, margin + contentWidth, y);
  y += 24;

  doc.setFont("helvetica", "normal");
  doc.setFontSize(10);
  doc.setTextColor(120, 120, 130);
  doc.text(
    `Analysis #${item.id}  •  Saved: ${new Date(item.createdAt).toLocaleString()}`,
    margin,
    y,
  );
  y += 28;

  // Verdict box
  const verdictColor: [number, number, number] =
    item.verdict === "fake" ? [220, 50, 50] : [40, 170, 110];
  doc.setFillColor(...verdictColor);
  doc.roundedRect(margin, y, contentWidth, 70, 6, 6, "F");
  doc.setTextColor(255, 255, 255);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(20);
  doc.text(`${item.verdict.toUpperCase()} POSTING`, margin + 16, y + 32);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(11);
  doc.text(
    `Confidence: ${item.confidence}%   |   Risk: ${item.riskLevel.toUpperCase()}`,
    margin + 16,
    y + 54,
  );
  y += 90;

  // Explanation
  ensureSpace(60);
  doc.setTextColor(40, 40, 50);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(13);
  doc.text("Explanation", margin, y);
  y += 16;
  doc.setFont("helvetica", "normal");
  doc.setFontSize(10);
  const explLines = doc.splitTextToSize(item.explanation, contentWidth);
  ensureSpace(explLines.length * 14);
  doc.text(explLines, margin, y);
  y += explLines.length * 14 + 16;

  // Reasons
  if (item.reasons.length > 0) {
    ensureSpace(40);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(13);
    doc.text(item.verdict === "fake" ? "Suspicious Signals" : "Positive Signals", margin, y);
    y += 16;
    doc.setFont("helvetica", "normal");
    doc.setFontSize(10);
    for (const reason of item.reasons) {
      const lines = doc.splitTextToSize(`• ${reason}`, contentWidth);
      ensureSpace(lines.length * 14 + 4);
      doc.text(lines, margin, y);
      y += lines.length * 14 + 4;
    }
    y += 10;
  }

  // Keywords
  if (item.keywords.length > 0) {
    ensureSpace(40);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(13);
    doc.text("Detected Keywords", margin, y);
    y += 16;
    doc.setFont("helvetica", "normal");
    doc.setFontSize(10);
    const kwStr = item.keywords
      .map((k) => `${k.keyword} (${k.weight > 0 ? "+" : ""}${k.weight})`)
      .join(",  ");
    const lines = doc.splitTextToSize(kwStr, contentWidth);
    ensureSpace(lines.length * 14);
    doc.text(lines, margin, y);
    y += lines.length * 14 + 16;
  }

  // Original Text
  ensureSpace(40);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(13);
  doc.text("Original Job Description", margin, y);
  y += 16;
  doc.setFont("helvetica", "normal");
  doc.setFontSize(10);
  const textLines = doc.splitTextToSize(item.text, contentWidth);
  for (const line of textLines) {
    ensureSpace(14);
    doc.text(line, margin, y);
    y += 14;
  }

  const pageCount = doc.getNumberOfPages();
  for (let i = 1; i <= pageCount; i++) {
    doc.setPage(i);
    doc.setFont("helvetica", "italic");
    doc.setFontSize(8);
    doc.setTextColor(150, 150, 160);
    doc.text(
      `JobGuard AI History Report  •  Page ${i} of ${pageCount}`,
      pageWidth / 2,
      pageHeight - 20,
      { align: "center" },
    );
  }

  doc.save(`jobguard-history-${item.id}.pdf`);
}
