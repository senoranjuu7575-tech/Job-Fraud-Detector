import { useMemo } from "react";
import { Link, useLocation, useRoute } from "wouter";
import { useListHistory, useDeleteHistoryItem, getListHistoryQueryKey, getGetDashboardQueryKey, getGetInsightsQueryKey } from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { ArrowLeft, ShieldAlert, ShieldCheck, AlertTriangle, Info, Trash2, FileDown, Calendar, Hash } from "lucide-react";
import { motion } from "framer-motion";
import { toast } from "sonner";
import { useQueryClient } from "@tanstack/react-query";
import { exportHistoryItemToPdf } from "@/lib/pdf-export";
import { cn } from "@/lib/utils";
import { VerdictStamp } from "@/components/verdict-stamp";

export default function HistoryDetail() {
  const [, params] = useRoute<{ id: string }>("/history/:id");
  const [, setLocation] = useLocation();
  const id = Number(params?.id);
  const { data: history, isLoading } = useListHistory();
  const deleteMutation = useDeleteHistoryItem();
  const queryClient = useQueryClient();

  const item = useMemo(
    () => history?.find((h) => h.id === id),
    [history, id],
  );

  const handleDelete = () => {
    if (!item) return;
    deleteMutation.mutate({ id: item.id }, {
      onSuccess: () => {
        toast.success("Deleted from history");
        queryClient.invalidateQueries({ queryKey: getListHistoryQueryKey() });
        queryClient.invalidateQueries({ queryKey: getGetDashboardQueryKey() });
        queryClient.invalidateQueries({ queryKey: getGetInsightsQueryKey() });
        setLocation("/history");
      },
      onError: () => toast.error("Failed to delete"),
    });
  };

  const handlePdf = () => {
    if (!item) return;
    try {
      exportHistoryItemToPdf(item);
      toast.success("PDF report downloaded");
    } catch {
      toast.error("Failed to generate PDF");
    }
  };

  const renderHighlightedText = () => {
    if (!item) return null;
    const text = item.text;
    type Match = { start: number; end: number };
    const matches: Match[] = [];
    const lowerText = text.toLowerCase();

    const sortedKeywords = [...item.keywords].sort(
      (a, b) => b.keyword.length - a.keyword.length,
    );
    for (const { keyword } of sortedKeywords) {
      const lk = keyword.toLowerCase();
      let idx = lowerText.indexOf(lk);
      while (idx !== -1) {
        const overlap = matches.some(
          (m) =>
            (idx >= m.start && idx < m.end) ||
            (idx + keyword.length > m.start && idx + keyword.length <= m.end),
        );
        if (!overlap) matches.push({ start: idx, end: idx + keyword.length });
        idx = lowerText.indexOf(lk, idx + 1);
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
          className="px-1 rounded-sm font-medium bg-destructive/25 text-destructive ring-1 ring-destructive/40"
        >
          {text.substring(m.start, m.end)}
        </span>,
      );
      cursor = m.end;
    });
    if (cursor < text.length) parts.push(<span key="end">{text.substring(cursor)}</span>);
    return <p className="whitespace-pre-wrap text-sm leading-relaxed">{parts}</p>;
  };

  if (isLoading) {
    return (
      <div className="space-y-6 max-w-5xl mx-auto">
        <Skeleton className="h-10 w-1/3" />
        <Skeleton className="h-[400px] rounded-2xl" />
      </div>
    );
  }

  if (!item) {
    return (
      <div className="space-y-6 max-w-5xl mx-auto pb-8">
        <Link href="/history">
          <Button variant="ghost" size="sm">
            <ArrowLeft className="w-4 h-4 mr-2" /> Back to History
          </Button>
        </Link>
        <Card className="glass-panel border-0 p-12 text-center">
          <h2 className="text-2xl font-bold mb-2">Not found</h2>
          <p className="text-muted-foreground">This analysis isn&apos;t in your history (or has been deleted).</p>
        </Card>
      </div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className="space-y-6 max-w-5xl mx-auto pb-8"
    >
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <Link href="/history">
          <Button variant="ghost" size="sm">
            <ArrowLeft className="w-4 h-4 mr-2" /> Back to History
          </Button>
        </Link>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" onClick={handlePdf}>
            <FileDown className="w-4 h-4 mr-2" /> Download PDF
          </Button>
          <AlertDialog>
            <AlertDialogTrigger asChild>
              <Button
                variant="outline"
                size="sm"
                className="text-destructive border-destructive/30 hover:bg-destructive/10 hover:text-destructive"
              >
                <Trash2 className="w-4 h-4 mr-2" /> Delete
              </Button>
            </AlertDialogTrigger>
            <AlertDialogContent className="glass-panel border-border">
              <AlertDialogHeader>
                <AlertDialogTitle>Delete this analysis?</AlertDialogTitle>
                <AlertDialogDescription>
                  This permanently removes the saved analysis from your history.
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel className="border-border hover:bg-white/5">Cancel</AlertDialogCancel>
                <AlertDialogAction
                  onClick={handleDelete}
                  className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                >
                  Delete
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        </div>
      </div>

      <Card className="glass-panel border-0 overflow-hidden relative">
        <div className={`absolute top-0 left-0 w-1 h-full ${item.verdict === "fake" ? "bg-destructive" : "bg-safe"}`} />

        {/* Official seal / stamp overlay */}
        <div className="absolute right-4 sm:right-8 top-1/2 -translate-y-1/2 z-10 hidden md:block">
          <VerdictStamp verdict={item.verdict} size={150} />
        </div>

        <CardHeader className="pb-4 md:pr-[180px]">
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
            <div className="flex items-center gap-3">
              {item.verdict === "fake" ? (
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
                  <span className={item.verdict === "fake" ? "text-destructive" : "text-safe"}>
                    {item.verdict} POSTING
                  </span>
                </CardTitle>
                <div className="flex items-center gap-2 mt-1 flex-wrap">
                  <Badge variant="outline" className="bg-black/20">
                    Risk: {item.riskLevel.toUpperCase()}
                  </Badge>
                  <Badge variant="outline" className="bg-black/20 gap-1">
                    <Hash className="w-3 h-3" /> {item.id}
                  </Badge>
                  <Badge variant="outline" className="bg-black/20 gap-1">
                    <Calendar className="w-3 h-3" /> {new Date(item.createdAt).toLocaleString()}
                  </Badge>
                </div>
              </div>
            </div>

            <div className="text-right bg-black/20 px-4 py-2 rounded-xl border border-white/5">
              <div className="text-xs text-muted-foreground uppercase tracking-wider font-semibold">Confidence</div>
              <div className={`text-3xl font-bold ${item.verdict === "fake" ? "text-destructive" : "text-safe"}`}>
                {item.confidence}%
              </div>
            </div>
          </div>

          {/* Mobile-only stamp */}
          <div className="flex md:hidden justify-center pt-4">
            <VerdictStamp verdict={item.verdict} size={130} />
          </div>
        </CardHeader>
      </Card>

      <Card className="glass-panel border-0">
        <CardContent className="space-y-6 pt-6">
          <div className="bg-black/20 p-4 rounded-xl border border-white/5">
            <h3 className="font-semibold flex items-center gap-2 mb-2">
              <Info className="w-4 h-4 text-primary" />
              Explanation
            </h3>
            <p className="text-sm text-foreground/90 leading-relaxed">{item.explanation}</p>
          </div>

          {item.verdict === "fake" && item.reasons.length > 0 && (
            <div>
              <h3 className="font-semibold flex items-center gap-2 mb-3 text-destructive">
                <AlertTriangle className="w-4 h-4" />
                Suspicious Signals
              </h3>
              <ul className="space-y-2">
                {item.reasons.map((reason, i) => (
                  <li key={i} className="flex items-start gap-2 text-sm text-foreground/80">
                    <div className="min-w-1.5 min-h-1.5 mt-1.5 rounded-full bg-destructive" />
                    <span>{reason}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {item.keywords.length > 0 && (
            <div>
              <h3 className="font-semibold mb-3">Detected Keywords</h3>
              <div className="flex flex-wrap gap-2">
                {item.keywords.map((k) => (
                  <Badge
                    key={k.keyword}
                    variant="outline"
                    className={cn(
                      "bg-black/20",
                      k.weight > 0
                        ? "border-destructive/40 text-destructive"
                        : "border-safe/40 text-safe",
                    )}
                  >
                    {k.keyword}
                    <span className="ml-1 text-xs opacity-70">
                      {k.weight > 0 ? "+" : ""}{k.weight}
                    </span>
                  </Badge>
                ))}
              </div>
            </div>
          )}

          <div>
            <h3 className="font-semibold mb-3">Original Text — Highlighted Keywords</h3>
            <div className="p-4 rounded-xl bg-black/40 border border-white/5 max-h-[400px] overflow-y-auto font-mono text-sm">
              {renderHighlightedText()}
            </div>
          </div>
        </CardContent>
      </Card>
    </motion.div>
  );
}
