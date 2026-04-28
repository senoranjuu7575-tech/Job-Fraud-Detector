import { useMemo, useState } from "react";
import { useListHistory, useDeleteHistoryItem, getListHistoryQueryKey, getGetDashboardQueryKey, getGetInsightsQueryKey } from "@workspace/api-client-react";
import { Card, CardContent } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Trash2, Search, Eye, X, FilterX } from "lucide-react";
import { motion } from "framer-motion";
import { Link } from "wouter";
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
import { toast } from "sonner";
import { useQueryClient } from "@tanstack/react-query";

type VerdictFilter = "all" | "fake" | "safe";
type RiskFilter = "all" | "low" | "medium" | "high";

export default function HistoryPage() {
  const { data: history, isLoading } = useListHistory();
  const deleteMutation = useDeleteHistoryItem();
  const queryClient = useQueryClient();

  const [search, setSearch] = useState("");
  const [verdictFilter, setVerdictFilter] = useState<VerdictFilter>("all");
  const [riskFilter, setRiskFilter] = useState<RiskFilter>("all");

  const handleDelete = (id: number) => {
    deleteMutation.mutate({ id }, {
      onSuccess: () => {
        toast.success("History item deleted");
        queryClient.invalidateQueries({ queryKey: getListHistoryQueryKey() });
        queryClient.invalidateQueries({ queryKey: getGetDashboardQueryKey() });
        queryClient.invalidateQueries({ queryKey: getGetInsightsQueryKey() });
      },
      onError: () => {
        toast.error("Failed to delete history item");
      }
    });
  };

  const resetFilters = () => {
    setSearch("");
    setVerdictFilter("all");
    setRiskFilter("all");
  };

  const filtered = useMemo(() => {
    if (!history) return [];
    const q = search.trim().toLowerCase();
    return history.filter((item) => {
      if (verdictFilter !== "all" && item.verdict !== verdictFilter) return false;
      if (riskFilter !== "all" && item.riskLevel !== riskFilter) return false;
      if (q && !item.text.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [history, search, verdictFilter, riskFilter]);

  const filtersActive =
    search.trim() !== "" || verdictFilter !== "all" || riskFilter !== "all";

  if (isLoading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-10 w-1/4" />
        <Skeleton className="h-[400px] rounded-xl" />
      </div>
    );
  }

  const hasNoData = !history || history.length === 0;

  return (
    <div className="space-y-6 pb-8">
      <motion.div initial={{ opacity: 0, y: -20 }} animate={{ opacity: 1, y: 0 }}>
        <h1 className="text-3xl font-bold tracking-tight">Analysis History</h1>
        <p className="text-muted-foreground mt-1">Review your past job posting evaluations.</p>
      </motion.div>

      {hasNoData ? (
        <motion.div 
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          className="glass-panel p-12 rounded-2xl flex flex-col items-center justify-center text-center max-w-2xl mx-auto"
        >
          <div className="w-16 h-16 rounded-full bg-primary/20 text-primary flex items-center justify-center mb-6">
            <Search className="w-8 h-8" />
          </div>
          <h2 className="text-2xl font-bold mb-2">History is empty</h2>
          <p className="text-muted-foreground mb-8 max-w-md">
            You haven't saved any analyses yet. Results you save from the analyzer will appear here.
          </p>
          <Link href="/analyze">
            <Button size="lg" className="shadow-xl shadow-primary/20">Analyze a job posting</Button>
          </Link>
        </motion.div>
      ) : (
        <>
          {/* Search + Filters */}
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.05 }}
          >
            <Card className="glass-panel border-0">
              <CardContent className="p-4 flex flex-col md:flex-row gap-3 items-stretch md:items-center">
                <div className="relative flex-1 min-w-0">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                  <Input
                    placeholder="Search by keyword in posting text..."
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    className="pl-9 pr-9 bg-black/20 border-white/10 focus-visible:ring-primary"
                  />
                  {search && (
                    <button
                      onClick={() => setSearch("")}
                      className="absolute right-2 top-1/2 -translate-y-1/2 p-1 rounded-md hover:bg-white/10 text-muted-foreground hover:text-foreground transition"
                      aria-label="Clear search"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>

                <div className="flex gap-3 flex-wrap md:flex-nowrap">
                  <Select value={verdictFilter} onValueChange={(v) => setVerdictFilter(v as VerdictFilter)}>
                    <SelectTrigger className="w-full md:w-[140px] bg-black/20 border-white/10">
                      <SelectValue placeholder="Verdict" />
                    </SelectTrigger>
                    <SelectContent className="glass-panel border-border">
                      <SelectItem value="all">All verdicts</SelectItem>
                      <SelectItem value="fake">Fake only</SelectItem>
                      <SelectItem value="safe">Safe only</SelectItem>
                    </SelectContent>
                  </Select>

                  <Select value={riskFilter} onValueChange={(v) => setRiskFilter(v as RiskFilter)}>
                    <SelectTrigger className="w-full md:w-[140px] bg-black/20 border-white/10">
                      <SelectValue placeholder="Risk" />
                    </SelectTrigger>
                    <SelectContent className="glass-panel border-border">
                      <SelectItem value="all">All risks</SelectItem>
                      <SelectItem value="high">High</SelectItem>
                      <SelectItem value="medium">Medium</SelectItem>
                      <SelectItem value="low">Low</SelectItem>
                    </SelectContent>
                  </Select>

                  {filtersActive && (
                    <Button
                      variant="outline"
                      onClick={resetFilters}
                      className="border-white/10 bg-black/20 hover:bg-white/5"
                      title="Reset filters"
                    >
                      <FilterX className="w-4 h-4 mr-2" />
                      Reset
                    </Button>
                  )}
                </div>
              </CardContent>
            </Card>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="text-sm text-muted-foreground flex items-center justify-between"
          >
            <span>
              Showing <span className="font-semibold text-foreground">{filtered.length}</span> of{" "}
              <span className="font-semibold text-foreground">{history.length}</span> analyses
            </span>
          </motion.div>

          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15 }}>
            <Card className="glass-panel border-0 overflow-hidden">
              <CardContent className="p-0">
                {filtered.length === 0 ? (
                  <div className="p-12 text-center">
                    <div className="w-12 h-12 rounded-full bg-white/5 text-muted-foreground flex items-center justify-center mx-auto mb-4">
                      <Search className="w-5 h-5" />
                    </div>
                    <p className="font-semibold mb-1">No matches found</p>
                    <p className="text-sm text-muted-foreground mb-5">
                      Try a different search term or reset the filters.
                    </p>
                    <Button variant="outline" size="sm" onClick={resetFilters} className="border-white/10 bg-black/20 hover:bg-white/5">
                      <FilterX className="w-4 h-4 mr-2" /> Reset filters
                    </Button>
                  </div>
                ) : (
                  <Table>
                    <TableHeader className="bg-black/20">
                      <TableRow className="border-border/50 hover:bg-transparent">
                        <TableHead className="w-[60px]">ID</TableHead>
                        <TableHead>Job Description Excerpt</TableHead>
                        <TableHead className="w-[100px] text-center">Verdict</TableHead>
                        <TableHead className="w-[90px] text-center">Risk</TableHead>
                        <TableHead className="w-[100px] text-right">Confidence</TableHead>
                        <TableHead className="w-[150px] text-right">Date</TableHead>
                        <TableHead className="w-[100px] text-center">Actions</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {filtered.map((item) => (
                        <TableRow key={item.id} className="border-border/50 hover:bg-white/5 transition-colors group">
                          <TableCell className="font-mono text-xs text-muted-foreground">{item.id}</TableCell>
                          <TableCell>
                            <Link href={`/history/${item.id}`}>
                              <div className="truncate max-w-[300px] sm:max-w-[400px] md:max-w-[500px] cursor-pointer group-hover:text-primary transition-colors">
                                {highlightSearch(item.text.substring(0, 80), search)}
                                {item.text.length > 80 ? "..." : ""}
                              </div>
                            </Link>
                          </TableCell>
                          <TableCell className="text-center">
                            <Badge variant={item.verdict === "fake" ? "destructive" : "default"} className={item.verdict === "safe" ? "bg-safe text-safe-foreground" : ""}>
                              {item.verdict.toUpperCase()}
                            </Badge>
                          </TableCell>
                          <TableCell className="text-center">
                            <Badge
                              variant="outline"
                              className={
                                item.riskLevel === "high"
                                  ? "border-destructive/50 text-destructive bg-destructive/10"
                                  : item.riskLevel === "medium"
                                  ? "border-amber-500/50 text-amber-300 bg-amber-500/10"
                                  : "border-safe/50 text-safe bg-safe/10"
                              }
                            >
                              {item.riskLevel.toUpperCase()}
                            </Badge>
                          </TableCell>
                          <TableCell className="text-right font-semibold">{item.confidence}%</TableCell>
                          <TableCell className="text-right text-muted-foreground text-sm">
                            {new Date(item.createdAt).toLocaleDateString()}
                          </TableCell>
                          <TableCell className="text-center">
                            <div className="flex items-center justify-center gap-1">
                              <Link href={`/history/${item.id}`}>
                                <Button variant="ghost" size="icon" className="h-8 w-8 text-muted-foreground hover:text-primary hover:bg-primary/10" title="View details">
                                  <Eye className="h-4 w-4" />
                                </Button>
                              </Link>
                              <AlertDialog>
                                <AlertDialogTrigger asChild>
                                  <Button variant="ghost" size="icon" className="h-8 w-8 text-muted-foreground hover:text-destructive hover:bg-destructive/10">
                                    <Trash2 className="h-4 w-4" />
                                  </Button>
                                </AlertDialogTrigger>
                                <AlertDialogContent className="glass-panel border-border">
                                  <AlertDialogHeader>
                                    <AlertDialogTitle>Delete History Item?</AlertDialogTitle>
                                    <AlertDialogDescription>
                                      This will permanently remove this analysis from your history. This action cannot be undone.
                                    </AlertDialogDescription>
                                  </AlertDialogHeader>
                                  <AlertDialogFooter>
                                    <AlertDialogCancel className="border-border hover:bg-white/5">Cancel</AlertDialogCancel>
                                    <AlertDialogAction
                                      onClick={() => handleDelete(item.id)}
                                      className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                                    >
                                      Delete
                                    </AlertDialogAction>
                                  </AlertDialogFooter>
                                </AlertDialogContent>
                              </AlertDialog>
                            </div>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                )}
              </CardContent>
            </Card>
          </motion.div>
        </>
      )}
    </div>
  );
}

function highlightSearch(text: string, query: string): React.ReactNode {
  const q = query.trim();
  if (!q) return text;
  const lower = text.toLowerCase();
  const lq = q.toLowerCase();
  const parts: React.ReactNode[] = [];
  let i = 0;
  let idx = lower.indexOf(lq);
  while (idx !== -1) {
    if (idx > i) parts.push(<span key={`t${i}`}>{text.substring(i, idx)}</span>);
    parts.push(
      <mark key={`m${idx}`} className="bg-primary/30 text-primary-foreground rounded-sm px-0.5">
        {text.substring(idx, idx + q.length)}
      </mark>,
    );
    i = idx + q.length;
    idx = lower.indexOf(lq, i);
  }
  if (i < text.length) parts.push(<span key={`t-end`}>{text.substring(i)}</span>);
  return <>{parts}</>;
}
