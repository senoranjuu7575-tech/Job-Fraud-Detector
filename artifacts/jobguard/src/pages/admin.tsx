import { useGetMe, useGetAdminOverview, useListAdminUsers, useDeleteAdminUser, useUpdateAdminUserRole, useGetAdminModelMetrics, getListAdminUsersQueryKey, getGetAdminOverviewQueryKey, getGetMeQueryKey, getGetAdminModelMetricsQueryKey } from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { CountUp } from "@/components/ui/count-up";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ShieldAlert, Users, Activity, ShieldCheck, Trash2, Lock, ShieldPlus, ShieldMinus, Brain, Target, Crosshair, Gauge } from "lucide-react";
import { motion } from "framer-motion";
import { LineChart, Line, XAxis, YAxis, CartesianGrid, ResponsiveContainer, Tooltip as RechartsTooltip, BarChart, Bar } from "recharts";
import { toast } from "sonner";
import { useQueryClient } from "@tanstack/react-query";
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
import { Link } from "wouter";
import { cn } from "@/lib/utils";

const COLORS = {
  safe: "hsl(160 84% 39%)",
  fake: "hsl(0 84% 60%)",
  primary: "hsl(262 83% 58%)"
};

export default function Admin() {
  const { data: me, isLoading: meLoading } = useGetMe();
  const queryClient = useQueryClient();

  const isAdmin = me?.role === "admin";

  const { data: overview, isLoading: overviewLoading } = useGetAdminOverview({
    query: { enabled: isAdmin, queryKey: getGetAdminOverviewQueryKey() },
  });
  const { data: users, isLoading: usersLoading } = useListAdminUsers({
    query: { enabled: isAdmin, queryKey: getListAdminUsersQueryKey() },
  });
  const { data: modelMetrics } = useGetAdminModelMetrics({
    query: { enabled: isAdmin, queryKey: getGetAdminModelMetricsQueryKey() },
  });
  const deleteUserMutation = useDeleteAdminUser();
  const updateRoleMutation = useUpdateAdminUserRole();

  const isLoading = meLoading || overviewLoading || usersLoading;

  if (me && me.role !== "admin") {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] text-center max-w-md mx-auto">
        <div className="w-20 h-20 bg-destructive/10 text-destructive rounded-full flex items-center justify-center mb-6">
          <Lock className="w-10 h-10" />
        </div>
        <h1 className="text-3xl font-bold tracking-tight mb-2">Access Denied</h1>
        <p className="text-muted-foreground mb-8">
          You do not have administrative privileges to view this page. This area is restricted to system administrators.
        </p>
        <Link href="/dashboard">
          <Button size="lg">Return to Dashboard</Button>
        </Link>
      </div>
    );
  }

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
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <Skeleton className="h-[300px] rounded-xl" />
          <Skeleton className="h-[300px] rounded-xl" />
        </div>
        <Skeleton className="h-[400px] rounded-xl" />
      </div>
    );
  }

  const handleDeleteUser = (id: number) => {
    deleteUserMutation.mutate({ id }, {
      onSuccess: () => {
        toast.success("User deleted successfully");
        queryClient.invalidateQueries({ queryKey: getListAdminUsersQueryKey() });
        queryClient.invalidateQueries({ queryKey: getGetAdminOverviewQueryKey() });
      },
      onError: () => {
        toast.error("Failed to delete user");
      }
    });
  };

  const handleToggleRole = (id: number, currentRole: string) => {
    const next = currentRole === "admin" ? "user" : "admin";
    updateRoleMutation.mutate({ id, data: { role: next } }, {
      onSuccess: () => {
        toast.success(next === "admin" ? "User promoted to admin" : "Admin demoted to user");
        queryClient.invalidateQueries({ queryKey: getListAdminUsersQueryKey() });
        queryClient.invalidateQueries({ queryKey: getGetAdminOverviewQueryKey() });
        queryClient.invalidateQueries({ queryKey: getGetMeQueryKey() });
      },
      onError: () => {
        toast.error("Failed to update user role");
      }
    });
  };

  return (
    <div className="space-y-8 pb-8">
      <motion.div initial={{ opacity: 0, y: -20 }} animate={{ opacity: 1, y: 0 }}>
        <h1 className="text-3xl font-bold tracking-tight text-primary">Admin Console</h1>
        <p className="text-muted-foreground mt-1">System-wide statistics and user management.</p>
      </motion.div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {[
          { title: "Total Users", val: overview?.totalUsers, icon: Users, color: "text-foreground" },
          { title: "Total Analyses", val: overview?.totalAnalyses, icon: Activity, color: "text-primary" },
          { title: "Fake Detected", val: overview?.fakeCount, icon: ShieldAlert, color: "text-destructive" },
          { title: "Real Jobs", val: overview?.safeCount, icon: ShieldCheck, color: "text-safe" },
        ].map((stat, i) => (
          <motion.div key={i} initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: 0.1 * i }}>
            <Card className="glass-panel border-0 h-full">
              <CardHeader className="p-4 pb-2">
                <div className="flex justify-between items-center">
                  <CardTitle className="text-xs font-medium text-muted-foreground uppercase tracking-wider">{stat.title}</CardTitle>
                  <stat.icon className={`w-4 h-4 ${stat.color}`} />
                </div>
              </CardHeader>
              <CardContent className="p-4 pt-0">
                <div className={`text-2xl font-bold ${stat.color}`}>
                  <CountUp end={stat.val || 0} />
                </div>
              </CardContent>
            </Card>
          </motion.div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.4 }}>
          <Card className="glass-panel border-0 h-full">
            <CardHeader>
              <CardTitle>System Activity</CardTitle>
              <CardDescription>System-wide detection trends over time.</CardDescription>
            </CardHeader>
            <CardContent className="h-[280px]">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={overview?.trend || []} margin={{ top: 5, right: 20, left: -20, bottom: 0 }}>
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

        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.5 }}>
          <Card className="glass-panel border-0 h-full">
            <CardHeader>
              <CardTitle>Global Top Fraud Keywords</CardTitle>
              <CardDescription>Most frequent suspicious terms across all users.</CardDescription>
            </CardHeader>
            <CardContent className="h-[280px]">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={overview?.topKeywords || []} layout="vertical" margin={{ top: 0, right: 0, left: 40, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" horizontal={false} />
                  <XAxis type="number" stroke="hsl(var(--muted-foreground))" fontSize={12} tickLine={false} axisLine={false} />
                  <YAxis dataKey="keyword" type="category" stroke="hsl(var(--foreground))" fontSize={12} tickLine={false} axisLine={false} width={100} />
                  <RechartsTooltip 
                    cursor={{ fill: 'hsl(var(--muted)/0.5)' }}
                    contentStyle={{ backgroundColor: 'hsl(var(--card))', border: '1px solid hsl(var(--border))', borderRadius: '8px' }}
                  />
                  <Bar dataKey="count" fill="hsl(var(--destructive))" radius={[0, 4, 4, 0]} name="Global Occurrences" />
                </BarChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
        </motion.div>
      </div>

      {modelMetrics && (
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.5 }}>
          <Card className="glass-panel border-0 overflow-hidden">
            <CardHeader>
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle className="flex items-center gap-2">
                    <Brain className="w-5 h-5 text-primary" />
                    ML Model Metrics
                  </CardTitle>
                  <CardDescription>
                    Naive Bayes classifier evaluated on a held-out test set.
                  </CardDescription>
                </div>
                <div className="flex gap-2 text-xs text-muted-foreground">
                  <Badge variant="outline" className="bg-black/20">
                    Train: {modelMetrics.trainSize}
                  </Badge>
                  <Badge variant="outline" className="bg-black/20">
                    Test: {modelMetrics.testSize}
                  </Badge>
                  <Badge variant="outline" className="bg-black/20">
                    Vocab: {modelMetrics.vocabularySize}
                  </Badge>
                </div>
              </div>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                <MetricTile icon={Gauge} label="Accuracy" value={modelMetrics.accuracy} />
                <MetricTile icon={Target} label="Precision" value={modelMetrics.precision} />
                <MetricTile icon={Crosshair} label="Recall" value={modelMetrics.recall} />
                <MetricTile icon={Activity} label="F1 Score" value={modelMetrics.f1} />
              </div>

              <div className="mt-6">
                <h4 className="text-sm font-semibold mb-3 text-muted-foreground uppercase tracking-wider">
                  Confusion Matrix
                </h4>
                <div className="grid grid-cols-3 gap-2 max-w-md">
                  <div />
                  <div className="text-xs text-center text-muted-foreground font-semibold uppercase">Predicted Fake</div>
                  <div className="text-xs text-center text-muted-foreground font-semibold uppercase">Predicted Safe</div>

                  <div className="text-xs text-right pr-2 text-muted-foreground font-semibold uppercase self-center">Actual Fake</div>
                  <div className="rounded-lg bg-safe/15 border border-safe/30 text-safe text-center p-3 font-bold text-2xl">
                    {modelMetrics.confusionMatrix.truePositive}
                  </div>
                  <div className="rounded-lg bg-destructive/15 border border-destructive/30 text-destructive text-center p-3 font-bold text-2xl">
                    {modelMetrics.confusionMatrix.falseNegative}
                  </div>

                  <div className="text-xs text-right pr-2 text-muted-foreground font-semibold uppercase self-center">Actual Safe</div>
                  <div className="rounded-lg bg-destructive/15 border border-destructive/30 text-destructive text-center p-3 font-bold text-2xl">
                    {modelMetrics.confusionMatrix.falsePositive}
                  </div>
                  <div className="rounded-lg bg-safe/15 border border-safe/30 text-safe text-center p-3 font-bold text-2xl">
                    {modelMetrics.confusionMatrix.trueNegative}
                  </div>
                </div>
                <p className="text-xs text-muted-foreground mt-3">
                  Green cells = correct predictions. Red cells = misclassifications.
                </p>
              </div>
            </CardContent>
          </Card>
        </motion.div>
      )}

      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.6 }}>
        <Card className="glass-panel border-0 overflow-hidden">
          <CardHeader>
            <CardTitle>User Management</CardTitle>
            <CardDescription>Manage all registered users in the system.</CardDescription>
          </CardHeader>
          <CardContent className="p-0">
            <Table>
              <TableHeader className="bg-black/20">
                <TableRow className="border-border/50 hover:bg-transparent">
                  <TableHead>User</TableHead>
                  <TableHead>Role</TableHead>
                  <TableHead className="text-right">Analyses</TableHead>
                  <TableHead className="text-right">Joined</TableHead>
                  <TableHead className="text-center w-[160px]">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {users?.map((user) => (
                  <TableRow key={user.id} className="border-border/50 hover:bg-white/5">
                    <TableCell>
                      <div>
                        <p className="font-medium">{user.name}</p>
                        <p className="text-xs text-muted-foreground">{user.email}</p>
                      </div>
                    </TableCell>
                    <TableCell>
                      <Badge variant={user.role === "admin" ? "default" : "secondary"} className={user.role === "admin" ? "bg-primary text-primary-foreground" : "bg-white/10"}>
                        {user.role}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right font-medium">{user.analysesCount}</TableCell>
                    <TableCell className="text-right text-sm text-muted-foreground">
                      {new Date(user.createdAt).toLocaleDateString()}
                    </TableCell>
                    <TableCell className="text-center">
                      <div className="flex items-center justify-center gap-1">
                        <Button
                          variant="ghost"
                          size="icon"
                          disabled={user.id === me?.id || updateRoleMutation.isPending}
                          onClick={() => handleToggleRole(user.id, user.role)}
                          title={user.role === "admin" ? "Demote to user" : "Promote to admin"}
                          className={cn(
                            "h-8 w-8 disabled:opacity-50",
                            user.role === "admin"
                              ? "text-amber-500 hover:text-amber-400 hover:bg-amber-500/10"
                              : "text-muted-foreground hover:text-primary hover:bg-primary/10"
                          )}
                        >
                          {user.role === "admin" ? <ShieldMinus className="h-4 w-4" /> : <ShieldPlus className="h-4 w-4" />}
                        </Button>
                        <AlertDialog>
                          <AlertDialogTrigger asChild>
                            <Button
                              variant="ghost"
                              size="icon"
                              disabled={user.id === me?.id || deleteUserMutation.isPending}
                              className="h-8 w-8 text-muted-foreground hover:text-destructive hover:bg-destructive/10 disabled:opacity-50"
                            >
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          </AlertDialogTrigger>
                          <AlertDialogContent className="glass-panel border-border">
                            <AlertDialogHeader>
                              <AlertDialogTitle>Delete User?</AlertDialogTitle>
                              <AlertDialogDescription>
                                This will permanently delete the user <span className="font-bold text-foreground">{user.email}</span> and all their analysis history. This action cannot be undone.
                              </AlertDialogDescription>
                            </AlertDialogHeader>
                            <AlertDialogFooter>
                              <AlertDialogCancel className="border-border hover:bg-white/5">Cancel</AlertDialogCancel>
                              <AlertDialogAction
                                onClick={() => handleDeleteUser(user.id)}
                                className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                              >
                                Delete User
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
          </CardContent>
        </Card>
      </motion.div>
    </div>
  );
}

function MetricTile({
  icon: Icon,
  label,
  value,
}: {
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  value: number;
}) {
  const pct = Math.round(value * 1000) / 10;
  const tone =
    value >= 0.85
      ? "text-safe"
      : value >= 0.7
        ? "text-amber-400"
        : "text-destructive";
  return (
    <div className="bg-black/20 rounded-xl border border-white/5 p-4">
      <div className="flex items-center gap-2 text-xs text-muted-foreground uppercase tracking-wider font-semibold mb-2">
        <Icon className="w-3.5 h-3.5" /> {label}
      </div>
      <div className={cn("text-3xl font-bold", tone)}>{pct.toFixed(1)}%</div>
      <div className="mt-2 h-1.5 bg-black/30 rounded-full overflow-hidden">
        <div
          className={cn(
            "h-full rounded-full",
            value >= 0.85 ? "bg-safe" : value >= 0.7 ? "bg-amber-400" : "bg-destructive",
          )}
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  );
}
