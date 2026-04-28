import { useAnalyzeJob, useSaveHistory, getListHistoryQueryKey, getGetDashboardQueryKey, getGetInsightsQueryKey } from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { ShieldAlert, ShieldCheck, AlertTriangle, Info, RefreshCw, Save, Brain, Sparkles, FileDown, Cpu } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { toast } from "sonner";
import { useQueryClient } from "@tanstack/react-query";
import { exportAnalysisToPdf } from "@/lib/pdf-export";
import { cn } from "@/lib/utils";
import { VerdictStamp } from "@/components/verdict-stamp";
import {
  useAnalyzeState,
  setAnalyzeText,
  setAnalyzeResult,
  markAnalyzeSaved,
  clearAnalyzeState,
} from "@/lib/analyze-state";

export default function Analyze() {
  const { text, result: data, saved } = useAnalyzeState();
  const queryClient = useQueryClient();
  const analyzeMutation = useAnalyzeJob();
  const saveMutation = useSaveHistory();

  const handleAnalyze = () => {
    if (!text.trim()) {
      toast.error("Please enter a job description");
      return;
    }
    analyzeMutation.mutate(
      { data: { text } },
      {
        onSuccess: (res) => setAnalyzeResult(res),
        onError: () => toast.error("Analysis failed. Please try again."),
      },
    );
  };

  const handleSave = () => {
    if (!data || !text) return;
    saveMutation.mutate({
      data: {
        text,
        verdict: data.verdict,
        confidence: data.confidence,
        riskLevel: data.riskLevel,
        reasons: data.reasons,
        keywords: data.keywords,
        explanation: data.explanation,
      }
    }, {
      onSuccess: () => {
        toast.success("Analysis saved to history");
        markAnalyzeSaved();
        queryClient.invalidateQueries({ queryKey: getListHistoryQueryKey() });
        queryClient.invalidateQueries({ queryKey: getGetDashboardQueryKey() });
        queryClient.invalidateQueries({ queryKey: getGetInsightsQueryKey() });
      },
      onError: () => toast.error("Failed to save analysis"),
    });
  };

  const handleClear = () => {
    clearAnalyzeState();
    analyzeMutation.reset();
    saveMutation.reset();
  };

  const handleDownloadPdf = () => {
    if (!data || !text) return;
    try {
      exportAnalysisToPdf({ result: data, originalText: text });
      toast.success("PDF report downloaded");
    } catch {
      toast.error("Failed to generate PDF");
    }
  };

  const renderHighlightedText = () => {
    if (!data || !text) return null;

    type Match = { start: number; end: number; kind: "rule" | "ml" };
    const matches: Match[] = [];
    const lowerText = text.toLowerCase();

    const ruleKeywords = [...data.keywords]
      .sort((a, b) => b.keyword.length - a.keyword.length);
    for (const { keyword } of ruleKeywords) {
      const lk = keyword.toLowerCase();
      let idx = lowerText.indexOf(lk);
      while (idx !== -1) {
        const overlap = matches.some(
          (m) =>
            (idx >= m.start && idx < m.end) ||
            (idx + keyword.length > m.start && idx + keyword.length <= m.end),
        );
        if (!overlap) matches.push({ start: idx, end: idx + keyword.length, kind: "rule" });
        idx = lowerText.indexOf(lk, idx + 1);
      }
    }

    const mlTokens = data.ml.topTokens
      .filter((t) => t.contribution > 0)
      .map((t) => t.token.toLowerCase());
    for (const tok of mlTokens) {
      const re = new RegExp(`\\b${tok.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\b`, "gi");
      let m;
      while ((m = re.exec(lowerText)) !== null) {
        const s = m.index;
        const e = s + m[0].length;
        const overlap = matches.some(
          (mm) => (s >= mm.start && s < mm.end) || (e > mm.start && e <= mm.end),
        );
        if (!overlap) matches.push({ start: s, end: e, kind: "ml" });
      }
    }

    matches.sort((a, b) => a.start - b.start);
    if (matches.length === 0)
      return <p className="whitespace-pre-wrap text-sm">{text}</p>;

    const parts: React.ReactNode[] = [];
    let cursor = 0;
    matches.forEach((m, i) => {
      if (m.start > cursor) parts.push(<span key={`t-${i}`}>{text.substring(cursor, m.start)}</span>);
      parts.push(
        <span
          key={`m-${i}`}
          className={cn(
            "px-1 rounded-sm font-medium",
            m.kind === "rule"
              ? "bg-destructive/25 text-destructive ring-1 ring-destructive/40"
              : "bg-amber-500/20 text-amber-300 ring-1 ring-amber-500/40",
          )}
          title={m.kind === "rule" ? "Rule-based signal" : "ML-detected signal"}
        >
          {text.substring(m.start, m.end)}
        </span>,
      );
      cursor = m.end;
    });
    if (cursor < text.length) parts.push(<span key="end">{text.substring(cursor)}</span>);

    return <p className="whitespace-pre-wrap text-sm leading-relaxed">{parts}</p>;
  };

  return (
    <div className="space-y-6 pb-8 max-w-5xl mx-auto">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Analyze Job Posting</h1>
        <p className="text-muted-foreground mt-1">Dual-engine detection: rule-based + ML classifier with explainability.</p>
      </div>

      <Card className="glass-panel border-0">
        <CardContent className="pt-6">
          <div className="relative">
            <Textarea
              placeholder="Paste the full job description here..."
              className="min-h-[250px] resize-y bg-black/20 border-white/10 focus-visible:ring-primary text-base"
              value={text}
              onChange={(e) => setAnalyzeText(e.target.value.substring(0, 5000))}
              disabled={analyzeMutation.isPending || !!data}
            />
            <div className="absolute bottom-3 right-3 text-xs text-muted-foreground bg-background/80 px-2 py-1 rounded backdrop-blur-sm">
              {text.length} / 5000
            </div>
          </div>

          {!data && (
            <div className="mt-4 flex justify-end">
              <Button
                onClick={handleAnalyze}
                disabled={analyzeMutation.isPending || !text.trim()}
                className="w-full sm:w-auto shadow-lg shadow-primary/20"
                size="lg"
              >
                {analyzeMutation.isPending ? (
                  <><RefreshCw className="mr-2 h-4 w-4 animate-spin" /> Analyzing...</>
                ) : (
                  <><ShieldCheck className="mr-2 h-4 w-4" /> ANALYZE NOW</>
                )}
              </Button>
            </div>
          )}
        </CardContent>
      </Card>

      <AnimatePresence>
        {data && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95 }}
            className="space-y-6"
          >
            <Card className="glass-panel border-0 overflow-hidden relative">
              <div className={`absolute top-0 left-0 w-1 h-full ${data.verdict === 'fake' ? 'bg-destructive' : 'bg-safe'}`} />

              {/* Official seal / stamp overlay */}
              <div className="absolute right-4 sm:right-8 top-1/2 -translate-y-1/2 z-10 hidden md:block">
                <VerdictStamp verdict={data.verdict} size={150} />
              </div>

              <CardHeader className="pb-4 md:pr-[180px]">
                <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                  <div className="flex items-center gap-3">
                    {data.verdict === 'fake' ? (
                      <div className="w-12 h-12 rounded-full bg-destructive/20 flex items-center justify-center text-destructive">
                        <ShieldAlert className="w-6 h-6" />
                      </div>
                    ) : (
                      <div className="w-12 h-12 rounded-full bg-safe/20 flex items-center justify-center text-safe">
                        <ShieldCheck className="w-6 h-6" />
                      </div>
                    )}
                    <div>
                      <CardTitle className="text-2xl uppercase tracking-wider">
                        <span className={data.verdict === 'fake' ? 'text-destructive' : 'text-safe'}>
                          {data.verdict} POSTING
                        </span>
                      </CardTitle>
                      <div className="flex items-center gap-2 mt-1">
                        <Badge variant="outline" className="bg-black/20">
                          Risk: {data.riskLevel.toUpperCase()}
                        </Badge>
                        <Badge variant="outline" className="bg-black/20">
                          Combined: Rule + ML
                        </Badge>
                      </div>
                    </div>
                  </div>

                  <div className="text-right bg-black/20 px-4 py-2 rounded-xl border border-white/5">
                    <div className="text-xs text-muted-foreground uppercase tracking-wider font-semibold">Confidence</div>
                    <div className={`text-3xl font-bold ${data.verdict === 'fake' ? 'text-destructive' : 'text-safe'}`}>
                      {data.confidence}%
                    </div>
                  </div>
                </div>

                {/* Mobile-only stamp (centered) */}
                <div className="flex md:hidden justify-center pt-4">
                  <VerdictStamp verdict={data.verdict} size={130} />
                </div>
              </CardHeader>
            </Card>

            {/* Side-by-side detectors */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <Card className="glass-panel border-0">
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm font-semibold flex items-center gap-2 text-muted-foreground uppercase tracking-wider">
                    <Cpu className="w-4 h-4" /> Rule-Based Engine
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="flex items-baseline gap-2">
                    <span className={cn("text-2xl font-bold", data.ruleBased.verdict === 'fake' ? 'text-destructive' : 'text-safe')}>
                      {data.ruleBased.verdict.toUpperCase()}
                    </span>
                    <span className="text-muted-foreground text-sm">@ {data.ruleBased.confidence}%</span>
                  </div>
                  <p className="text-xs text-muted-foreground mt-2">Flags pattern keywords like fees, WhatsApp, urgency, and crypto.</p>
                  <div className="mt-3 h-1.5 bg-black/30 rounded-full overflow-hidden">
                    <div
                      className={cn("h-full transition-all", data.ruleBased.verdict === 'fake' ? 'bg-destructive' : 'bg-safe')}
                      style={{ width: `${data.ruleBased.confidence}%` }}
                    />
                  </div>
                </CardContent>
              </Card>

              <Card className="glass-panel border-0">
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm font-semibold flex items-center gap-2 text-muted-foreground uppercase tracking-wider">
                    <Brain className="w-4 h-4" /> ML Classifier (Naive Bayes)
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="flex items-baseline gap-2">
                    <span className={cn("text-2xl font-bold", data.ml.verdict === 'fake' ? 'text-destructive' : 'text-safe')}>
                      {data.ml.verdict.toUpperCase()}
                    </span>
                    <span className="text-muted-foreground text-sm">@ {data.ml.confidence}%</span>
                  </div>
                  <p className="text-xs text-muted-foreground mt-2">Probabilistic prediction trained on labelled job postings.</p>
                  <div className="mt-3 h-1.5 bg-black/30 rounded-full overflow-hidden">
                    <div
                      className={cn("h-full transition-all", data.ml.verdict === 'fake' ? 'bg-destructive' : 'bg-safe')}
                      style={{ width: `${data.ml.confidence}%` }}
                    />
                  </div>
                </CardContent>
              </Card>
            </div>

            <Card className="glass-panel border-0">
              <CardContent className="space-y-6 pt-6">
                <div className="bg-black/20 p-4 rounded-xl border border-white/5">
                  <h3 className="font-semibold flex items-center gap-2 mb-2">
                    <Info className="w-4 h-4 text-primary" />
                    Explanation
                  </h3>
                  <p className="text-sm text-foreground/90 leading-relaxed">{data.explanation}</p>
                </div>

                {data.verdict === 'fake' && data.reasons.length > 0 && (
                  <div>
                    <h3 className="font-semibold flex items-center gap-2 mb-3 text-destructive">
                      <AlertTriangle className="w-4 h-4" />
                      Suspicious Signals
                    </h3>
                    <ul className="space-y-2">
                      {data.reasons.map((reason, i) => (
                        <li key={i} className="flex items-start gap-2 text-sm text-foreground/80">
                          <div className="min-w-1.5 min-h-1.5 mt-1.5 rounded-full bg-destructive" />
                          <span>{reason}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {data.ml.topTokens.length > 0 && (
                  <div>
                    <h3 className="font-semibold flex items-center gap-2 mb-3">
                      <Sparkles className="w-4 h-4 text-amber-400" />
                      ML — Most Influential Words
                    </h3>
                    <div className="flex flex-wrap gap-2">
                      {data.ml.topTokens.slice(0, 8).map((t) => (
                        <Badge
                          key={t.token}
                          variant="outline"
                          className={cn(
                            "bg-black/20 font-mono",
                            t.contribution > 0
                              ? "border-amber-500/40 text-amber-300"
                              : "border-safe/40 text-safe",
                          )}
                        >
                          {t.token}
                          <span className="ml-1 text-xs opacity-70">
                            {t.contribution > 0 ? "+" : ""}{t.contribution.toFixed(2)}
                          </span>
                        </Badge>
                      ))}
                    </div>
                  </div>
                )}

                <div>
                  <h3 className="font-semibold mb-3 flex items-center gap-3">
                    Original Text — Highlighted Signals
                    <span className="flex items-center gap-1 text-xs text-muted-foreground font-normal">
                      <span className="inline-block w-2 h-2 rounded-sm bg-destructive/60" />Rule
                      <span className="inline-block w-2 h-2 rounded-sm bg-amber-400/60 ml-2" />ML
                    </span>
                  </h3>
                  <div className="p-4 rounded-xl bg-black/40 border border-white/5 max-h-[300px] overflow-y-auto font-mono text-sm">
                    {renderHighlightedText()}
                  </div>
                </div>

                <div className="flex flex-wrap justify-end gap-3 pt-4 border-t border-border/50">
                  <Button variant="ghost" onClick={handleClear} disabled={saveMutation.isPending}>
                    Clear & Start New
                  </Button>
                  <Button variant="outline" onClick={handleDownloadPdf}>
                    <FileDown className="w-4 h-4 mr-2" /> Download PDF
                  </Button>
                  <Button
                    onClick={handleSave}
                    disabled={saveMutation.isPending || saved}
                    className="shadow-lg shadow-primary/20"
                  >
                    {saved ? (
                      <><ShieldCheck className="w-4 h-4 mr-2" /> Saved to History</>
                    ) : saveMutation.isPending ? (
                      <><RefreshCw className="w-4 h-4 mr-2 animate-spin" /> Saving...</>
                    ) : (
                      <><Save className="w-4 h-4 mr-2" /> Save Result</>
                    )}
                  </Button>
                </div>
              </CardContent>
            </Card>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
