import { useState } from "react";
import { useAnalyzeJob, useSaveHistory, getListHistoryQueryKey, getGetDashboardQueryKey, getGetInsightsQueryKey } from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { ShieldAlert, ShieldCheck, AlertTriangle, Info, RefreshCw, Save } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { toast } from "sonner";
import { useQueryClient } from "@tanstack/react-query";

export default function Analyze() {
  const [text, setText] = useState("");
  const queryClient = useQueryClient();
  const analyzeMutation = useAnalyzeJob();
  const saveMutation = useSaveHistory();

  const handleAnalyze = () => {
    if (!text.trim()) {
      toast.error("Please enter a job description");
      return;
    }
    analyzeMutation.mutate({ data: { text } });
  };

  const handleSave = () => {
    if (!analyzeMutation.data || !text) return;
    
    saveMutation.mutate({
      data: {
        text,
        verdict: analyzeMutation.data.verdict,
        confidence: analyzeMutation.data.confidence,
        riskLevel: analyzeMutation.data.riskLevel,
        reasons: analyzeMutation.data.reasons,
        keywords: analyzeMutation.data.keywords,
        explanation: analyzeMutation.data.explanation,
      }
    }, {
      onSuccess: () => {
        toast.success("Analysis saved to history");
        queryClient.invalidateQueries({ queryKey: getListHistoryQueryKey() });
        queryClient.invalidateQueries({ queryKey: getGetDashboardQueryKey() });
        queryClient.invalidateQueries({ queryKey: getGetInsightsQueryKey() });
      },
      onError: () => {
        toast.error("Failed to save analysis");
      }
    });
  };

  const handleClear = () => {
    setText("");
    analyzeMutation.reset();
    saveMutation.reset();
  };

  const renderHighlightedText = () => {
    if (!analyzeMutation.data?.keywords || !text) return null;
    
    let highlighted = text;
    const keywords = analyzeMutation.data.keywords;
    
    // Sort by length descending to replace longer phrases first
    const sortedKeywords = [...keywords].sort((a, b) => b.keyword.length - a.keyword.length);
    
    // This is a naive highlighting implementation. In a real app, you'd want to use a safer
    // tokenization approach to avoid partial word matches or HTML injection if rendering dangerously.
    // For React, building an array of text/components is better.
    
    const parts: React.ReactNode[] = [];
    let currentIndex = 0;
    
    // Convert text to lowercase for case-insensitive matching
    const lowerText = text.toLowerCase();
    
    // Find all matches
    const matches: { start: number; end: number; keyword: string }[] = [];
    
    sortedKeywords.forEach(({ keyword }) => {
      const lowerKeyword = keyword.toLowerCase();
      let index = lowerText.indexOf(lowerKeyword);
      while (index !== -1) {
        // Check if overlapping
        const isOverlapping = matches.some(m => 
          (index >= m.start && index < m.end) || 
          (index + keyword.length > m.start && index + keyword.length <= m.end)
        );
        
        if (!isOverlapping) {
          matches.push({ start: index, end: index + keyword.length, keyword });
        }
        index = lowerText.indexOf(lowerKeyword, index + 1);
      }
    });
    
    matches.sort((a, b) => a.start - b.start);
    
    if (matches.length === 0) return <p className="whitespace-pre-wrap text-sm">{text}</p>;

    matches.forEach(match => {
      if (match.start > currentIndex) {
        parts.push(<span key={`text-${currentIndex}`}>{text.substring(currentIndex, match.start)}</span>);
      }
      parts.push(
        <span key={`match-${match.start}`} className="bg-destructive/20 text-destructive px-1 rounded-sm font-medium">
          {text.substring(match.start, match.end)}
        </span>
      );
      currentIndex = match.end;
    });
    
    if (currentIndex < text.length) {
      parts.push(<span key={`text-end`}>{text.substring(currentIndex)}</span>);
    }
    
    return <p className="whitespace-pre-wrap text-sm leading-relaxed">{parts}</p>;
  };

  return (
    <div className="space-y-6 pb-8 max-w-5xl mx-auto">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Analyze Job Posting</h1>
        <p className="text-muted-foreground mt-1">Paste a job description below to detect potential fraud.</p>
      </div>

      <Card className="glass-panel border-0">
        <CardContent className="pt-6">
          <div className="relative">
            <Textarea
              placeholder="Paste the full job description here..."
              className="min-h-[250px] resize-y bg-black/20 border-white/10 focus-visible:ring-primary text-base"
              value={text}
              onChange={(e) => setText(e.target.value.substring(0, 2000))}
              disabled={analyzeMutation.isPending || !!analyzeMutation.data}
            />
            <div className="absolute bottom-3 right-3 text-xs text-muted-foreground bg-background/80 px-2 py-1 rounded backdrop-blur-sm">
              {text.length} / 2000
            </div>
          </div>
          
          {!analyzeMutation.data && (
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
        {analyzeMutation.data && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95 }}
          >
            <Card className="glass-panel border-0 overflow-hidden relative">
              <div className={`absolute top-0 left-0 w-1 h-full ${analyzeMutation.data.verdict === 'fake' ? 'bg-destructive' : 'bg-safe'}`} />
              
              <CardHeader className="pb-4">
                <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                  <div className="flex items-center gap-3">
                    {analyzeMutation.data.verdict === 'fake' ? (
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
                        <span className={analyzeMutation.data.verdict === 'fake' ? 'text-destructive' : 'text-safe'}>
                          {analyzeMutation.data.verdict} POSTING
                        </span>
                      </CardTitle>
                      <div className="flex items-center gap-2 mt-1">
                        <Badge variant="outline" className="bg-black/20">
                          Risk: {analyzeMutation.data.riskLevel.toUpperCase()}
                        </Badge>
                      </div>
                    </div>
                  </div>
                  
                  <div className="text-right bg-black/20 px-4 py-2 rounded-xl border border-white/5">
                    <div className="text-xs text-muted-foreground uppercase tracking-wider font-semibold">Confidence</div>
                    <div className={`text-3xl font-bold ${analyzeMutation.data.verdict === 'fake' ? 'text-destructive' : 'text-safe'}`}>
                      {analyzeMutation.data.confidence}%
                    </div>
                  </div>
                </div>
              </CardHeader>
              
              <CardContent className="space-y-6">
                <div className="bg-black/20 p-4 rounded-xl border border-white/5">
                  <h3 className="font-semibold flex items-center gap-2 mb-2">
                    <Info className="w-4 h-4 text-primary" />
                    Explanation
                  </h3>
                  <p className="text-sm text-foreground/90 leading-relaxed">
                    {analyzeMutation.data.explanation}
                  </p>
                </div>

                {analyzeMutation.data.verdict === 'fake' && analyzeMutation.data.reasons.length > 0 && (
                  <div>
                    <h3 className="font-semibold flex items-center gap-2 mb-3 text-destructive">
                      <AlertTriangle className="w-4 h-4" />
                      Why is it Fake?
                    </h3>
                    <ul className="space-y-2">
                      {analyzeMutation.data.reasons.map((reason, i) => (
                        <li key={i} className="flex items-start gap-2 text-sm text-foreground/80">
                          <div className="min-w-1.5 min-h-1.5 mt-1.5 rounded-full bg-destructive" />
                          <span>{reason}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                <div>
                  <h3 className="font-semibold mb-3">Original Text with Suspicious Signals</h3>
                  <div className="p-4 rounded-xl bg-black/40 border border-white/5 max-h-[300px] overflow-y-auto font-mono text-sm">
                    {renderHighlightedText()}
                  </div>
                </div>

                <div className="flex justify-end gap-3 pt-4 border-t border-border/50">
                  <Button variant="ghost" onClick={handleClear} disabled={saveMutation.isPending}>
                    Clear
                  </Button>
                  <Button 
                    onClick={handleSave} 
                    disabled={saveMutation.isPending || saveMutation.isSuccess}
                    className="shadow-lg shadow-primary/20"
                  >
                    {saveMutation.isSuccess ? (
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
