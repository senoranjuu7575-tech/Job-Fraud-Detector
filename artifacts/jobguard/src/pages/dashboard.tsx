import { useGetMe, useGetDashboard } from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ShieldAlert, ShieldCheck, Activity, BrainCircuit, ArrowRight, Clock } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { CountUp } from "@/components/ui/count-up";
import { Link } from "wouter";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { motion } from "framer-motion";
import { VerdictStamp } from "@/components/verdict-stamp";

function timeAgo(dateStr: string): string {
  const diff = Date.now() - new Date(dateStr).getTime();
  const secs = Math.floor(diff / 1000);
  if (secs < 60) return "just now";
  const mins = Math.floor(secs / 60);
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  if (days < 7) return `${days}d ago`;
  return new Date(dateStr).toLocaleDateString();
}

export default function Dashboard() {
  const { data: me, isLoading: meLoading } = useGetMe();
  const { data: dashboard, isLoading: dashLoading } = useGetDashboard();

  if (meLoading || dashLoading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-10 w-1/3" />
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <Skeleton className="h-32 rounded-xl" />
          <Skeleton className="h-32 rounded-xl" />
          <Skeleton className="h-32 rounded-xl" />
        </div>
        <Skeleton className="h-48 rounded-xl" />
        <Skeleton className="h-64 rounded-xl" />
      </div>
    );
  }

  const hasNoData = dashboard?.totalAnalyses === 0;

  return (
    <div className="space-y-8 pb-8">
      <motion.div
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        className="flex items-center justify-between"
      >
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Welcome back, {me?.name}</h1>
          <p className="text-muted-foreground mt-1">Here is your job search security overview.</p>
        </div>
        <Link href="/analyze">
          <Button className="shadow-lg shadow-primary/20">Analyze New Job</Button>
        </Link>
      </motion.div>

      {hasNoData ? (
        <motion.div 
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          className="glass-panel p-12 rounded-2xl flex flex-col items-center justify-center text-center max-w-2xl mx-auto"
        >
          <div className="w-16 h-16 rounded-full bg-primary/20 text-primary flex items-center justify-center mb-6">
            <ShieldCheck className="w-8 h-8" />
          </div>
          <h2 className="text-2xl font-bold mb-2">No analyses yet</h2>
          <p className="text-muted-foreground mb-8 max-w-md">
            You haven't analyzed any job postings. Paste a job description to detect fraud signals and ensure your safety.
          </p>
          <Link href="/analyze">
            <Button size="lg" className="shadow-xl shadow-primary/20">Go analyze your first job posting</Button>
          </Link>
        </motion.div>
      ) : (
        <>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}>
              <Card className="glass-panel border-0">
                <CardHeader className="flex flex-row items-center justify-between pb-2">
                  <CardTitle className="text-sm font-medium text-muted-foreground">Total Analyses</CardTitle>
                  <Activity className="h-4 w-4 text-primary" />
                </CardHeader>
                <CardContent>
                  <div className="text-3xl font-bold">
                    <CountUp end={dashboard?.totalAnalyses || 0} />
                  </div>
                </CardContent>
              </Card>
            </motion.div>

            <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }}>
              <Card className="glass-panel border-0">
                <CardHeader className="flex flex-row items-center justify-between pb-2">
                  <CardTitle className="text-sm font-medium text-muted-foreground">Fake Detected</CardTitle>
                  <ShieldAlert className="h-4 w-4 text-destructive" />
                </CardHeader>
                <CardContent>
                  <div className="text-3xl font-bold text-destructive">
                    <CountUp end={dashboard?.fakeCount || 0} />
                  </div>
                </CardContent>
              </Card>
            </motion.div>

            <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }}>
              <Card className="glass-panel border-0">
                <CardHeader className="flex flex-row items-center justify-between pb-2">
                  <CardTitle className="text-sm font-medium text-muted-foreground">Safe Jobs</CardTitle>
                  <ShieldCheck className="h-4 w-4 text-safe" />
                </CardHeader>
                <CardContent>
                  <div className="text-3xl font-bold text-safe">
                    <CountUp end={dashboard?.safeCount || 0} />
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          </div>

          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.4 }}>
            <Card className="glass-panel border-0 bg-primary/5 border-primary/20">
              <CardHeader className="pb-3">
                <CardTitle className="flex items-center gap-2 text-primary">
                  <BrainCircuit className="h-5 w-5" />
                  AI Insight
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-sm leading-relaxed">{dashboard?.aiInsight}</p>
              </CardContent>
            </Card>
          </motion.div>

          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.5 }}>
            <Card className="glass-panel border-0">
              <CardHeader className="flex flex-row items-center justify-between pb-3">
                <div>
                  <CardTitle className="flex items-center gap-2">
                    <Clock className="w-5 h-5 text-primary" />
                    Recent Activity
                  </CardTitle>
                  <p className="text-sm text-muted-foreground mt-1">
                    Your last {dashboard?.recent.length ?? 0} scanned job postings.
                  </p>
                </div>
                <Link href="/history">
                  <Button variant="ghost" size="sm" className="text-primary hover:text-primary hover:bg-primary/10">
                    View all <ArrowRight className="w-4 h-4 ml-1" />
                  </Button>
                </Link>
              </CardHeader>
              <CardContent>
                {dashboard?.recent.length === 0 ? (
                  <p className="text-center text-muted-foreground py-8 text-sm">
                    No saved scans yet — analyze a posting and save it to see it here.
                  </p>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-4">
                    {dashboard?.recent.map((item, i) => (
                      <motion.div
                        key={item.id}
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: 0.55 + i * 0.05 }}
                      >
                        <Link href={`/history/${item.id}`}>
                          <div
                            className={`group relative h-full p-4 rounded-2xl border bg-black/20 hover:bg-black/30 transition-all cursor-pointer overflow-hidden flex flex-col ${
                              item.verdict === "fake"
                                ? "border-destructive/20 hover:border-destructive/50"
                                : "border-safe/20 hover:border-safe/50"
                            }`}
                          >
                            <div
                              className={`absolute top-0 left-0 w-1 h-full ${
                                item.verdict === "fake" ? "bg-destructive" : "bg-safe"
                              }`}
                            />

                            {/* Stamp */}
                            <div className="flex justify-center py-2">
                              <VerdictStamp verdict={item.verdict} size={92} />
                            </div>

                            {/* Confidence */}
                            <div className="text-center mt-1 mb-3">
                              <div className="text-[10px] uppercase tracking-wider text-muted-foreground font-semibold">
                                Confidence
                              </div>
                              <div
                                className={`text-xl font-bold ${
                                  item.verdict === "fake" ? "text-destructive" : "text-safe"
                                }`}
                              >
                                {item.confidence}%
                              </div>
                            </div>

                            {/* Excerpt */}
                            <p className="text-xs text-foreground/70 line-clamp-2 leading-relaxed mb-3 flex-1">
                              {item.text.substring(0, 90)}
                              {item.text.length > 90 ? "..." : ""}
                            </p>

                            {/* Footer */}
                            <div className="flex items-center justify-between gap-2 pt-2 border-t border-white/5">
                              <Badge
                                variant="outline"
                                className={`text-[10px] py-0 px-1.5 h-4 ${
                                  item.riskLevel === "high"
                                    ? "border-destructive/40 text-destructive"
                                    : item.riskLevel === "medium"
                                    ? "border-amber-500/40 text-amber-300"
                                    : "border-safe/40 text-safe"
                                }`}
                              >
                                {item.riskLevel.toUpperCase()}
                              </Badge>
                              <span className="text-[10px] text-muted-foreground">
                                {timeAgo(item.createdAt)}
                              </span>
                            </div>
                          </div>
                        </Link>
                      </motion.div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </motion.div>
        </>
      )}
    </div>
  );
}
