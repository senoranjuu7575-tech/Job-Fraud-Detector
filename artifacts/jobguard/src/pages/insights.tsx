import { useGetInsights } from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { CountUp } from "@/components/ui/count-up";
import { 
  PieChart, Pie, Cell, ResponsiveContainer, Tooltip as RechartsTooltip, 
  LineChart, Line, XAxis, YAxis, CartesianGrid, BarChart, Bar 
} from "recharts";
import { BrainCircuit, Activity, ShieldAlert, ShieldCheck, Target } from "lucide-react";
import { motion } from "framer-motion";
import { Link } from "wouter";
import { Button } from "@/components/ui/button";

const COLORS = {
  safe: "hsl(160 84% 39%)",
  fake: "hsl(0 84% 60%)",
  primary: "hsl(262 83% 58%)"
};

export default function Insights() {
  const { data: insights, isLoading } = useGetInsights();

  if (isLoading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-10 w-1/4" />
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <Skeleton className="h-28 rounded-xl" />
          <Skeleton className="h-28 rounded-xl" />
          <Skeleton className="h-28 rounded-xl" />
          <Skeleton className="h-28 rounded-xl" />
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <Skeleton className="h-80 rounded-xl" />
          <Skeleton className="h-80 rounded-xl md:col-span-2" />
        </div>
      </div>
    );
  }

  const hasNoData = insights?.totalAnalyses === 0;

  if (hasNoData) {
    return (
      <div className="space-y-8">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Insights Report</h1>
          <p className="text-muted-foreground mt-1">Analytics based on your scanned job postings.</p>
        </div>
        <div className="glass-panel p-12 rounded-2xl flex flex-col items-center justify-center text-center max-w-2xl mx-auto">
          <div className="w-16 h-16 rounded-full bg-primary/20 text-primary flex items-center justify-center mb-6">
            <Activity className="w-8 h-8" />
          </div>
          <h2 className="text-2xl font-bold mb-2">No data to analyze</h2>
          <p className="text-muted-foreground mb-8 max-w-md">
            Your insights report will populate once you start analyzing job postings.
          </p>
          <Link href="/analyze">
            <Button size="lg">Start Analyzing</Button>
          </Link>
        </div>
      </div>
    );
  }

  const pieData = [
    { name: "Safe", value: insights?.safeCount || 0, color: COLORS.safe },
    { name: "Fake", value: insights?.fakeCount || 0, color: COLORS.fake },
  ];

  return (
    <div className="space-y-8 pb-8">
      <motion.div initial={{ opacity: 0, y: -20 }} animate={{ opacity: 1, y: 0 }}>
        <h1 className="text-3xl font-bold tracking-tight">Insights Report</h1>
        <p className="text-muted-foreground mt-1">Analytics based on your scanned job postings.</p>
      </motion.div>

      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}>
        <Card className="glass-panel border-0 bg-primary/10 border-primary/20">
          <CardHeader className="pb-2">
            <CardTitle className="flex items-center gap-2 text-primary">
              <BrainCircuit className="h-5 w-5" />
              Key Insight
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-base font-medium">{insights?.keyInsight}</p>
          </CardContent>
        </Card>
      </motion.div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {[
          { title: "Total Analyzed", val: insights?.totalAnalyses, icon: Activity, color: "text-primary" },
          { title: "Fake Detected", val: insights?.fakeCount, icon: ShieldAlert, color: "text-destructive" },
          { title: "Safe Jobs", val: insights?.safeCount, icon: ShieldCheck, color: "text-safe" },
          { title: "Avg Confidence", val: insights?.averageConfidence, icon: Target, color: "text-foreground", suffix: "%" },
        ].map((stat, i) => (
          <motion.div key={i} initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: 0.1 * i }}>
            <Card className="glass-panel border-0 h-full">
              <CardHeader className="p-4 pb-2">
                <div className="flex justify-between items-center">
                  <CardTitle className="text-xs font-medium text-muted-foreground">{stat.title}</CardTitle>
                  <stat.icon className={`w-4 h-4 ${stat.color}`} />
                </div>
              </CardHeader>
              <CardContent className="p-4 pt-0">
                <div className={`text-2xl font-bold ${stat.color}`}>
                  <CountUp end={stat.val || 0} suffix={stat.suffix} />
                </div>
              </CardContent>
            </Card>
          </motion.div>
        ))}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <motion.div initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.4 }} className="md:col-span-1">
          <Card className="glass-panel border-0 h-full">
            <CardHeader>
              <CardTitle>Distribution</CardTitle>
            </CardHeader>
            <CardContent className="flex justify-center items-center h-[250px]">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={pieData}
                    cx="50%"
                    cy="50%"
                    innerRadius={60}
                    outerRadius={80}
                    paddingAngle={5}
                    dataKey="value"
                    stroke="none"
                  >
                    {pieData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                  <RechartsTooltip 
                    contentStyle={{ backgroundColor: 'hsl(var(--card))', border: '1px solid hsl(var(--border))', borderRadius: '8px' }}
                    itemStyle={{ color: 'hsl(var(--foreground))' }}
                  />
                </PieChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
        </motion.div>

        <motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.5 }} className="md:col-span-2">
          <Card className="glass-panel border-0 h-full">
            <CardHeader>
              <CardTitle>Detection Trend</CardTitle>
            </CardHeader>
            <CardContent className="h-[250px]">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={insights?.trend || []} margin={{ top: 5, right: 20, left: -20, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" vertical={false} />
                  <XAxis dataKey="date" stroke="hsl(var(--muted-foreground))" fontSize={12} tickLine={false} axisLine={false} />
                  <YAxis stroke="hsl(var(--muted-foreground))" fontSize={12} tickLine={false} axisLine={false} />
                  <RechartsTooltip 
                    contentStyle={{ backgroundColor: 'hsl(var(--card))', border: '1px solid hsl(var(--border))', borderRadius: '8px' }}
                  />
                  <Line type="monotone" dataKey="safe" stroke={COLORS.safe} strokeWidth={2} dot={false} activeDot={{ r: 4 }} name="Safe" />
                  <Line type="monotone" dataKey="fake" stroke={COLORS.fake} strokeWidth={2} dot={false} activeDot={{ r: 4 }} name="Fake" />
                </LineChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
        </motion.div>
      </div>

      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.6 }}>
        <Card className="glass-panel border-0">
          <CardHeader>
            <CardTitle>Top Fraud Keywords</CardTitle>
            <CardDescription>Most frequent suspicious terms found in your fake postings.</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="h-[300px]">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={insights?.topKeywords || []} layout="vertical" margin={{ top: 0, right: 0, left: 40, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" horizontal={false} />
                  <XAxis type="number" stroke="hsl(var(--muted-foreground))" fontSize={12} tickLine={false} axisLine={false} />
                  <YAxis dataKey="keyword" type="category" stroke="hsl(var(--foreground))" fontSize={12} tickLine={false} axisLine={false} width={100} />
                  <RechartsTooltip 
                    cursor={{ fill: 'hsl(var(--muted)/0.5)' }}
                    contentStyle={{ backgroundColor: 'hsl(var(--card))', border: '1px solid hsl(var(--border))', borderRadius: '8px' }}
                  />
                  <Bar dataKey="count" fill="hsl(var(--destructive))" radius={[0, 4, 4, 0]} name="Occurrences" />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>
      </motion.div>
    </div>
  );
}
