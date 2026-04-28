import { useListHistory, useDeleteHistoryItem, getListHistoryQueryKey, getGetDashboardQueryKey, getGetInsightsQueryKey } from "@workspace/api-client-react";
import { Card, CardContent } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Trash2, Search, Eye } from "lucide-react";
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

export default function HistoryPage() {
  const { data: history, isLoading } = useListHistory();
  const deleteMutation = useDeleteHistoryItem();
  const queryClient = useQueryClient();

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
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}>
          <Card className="glass-panel border-0 overflow-hidden">
            <CardContent className="p-0">
              <Table>
                <TableHeader className="bg-black/20">
                  <TableRow className="border-border/50 hover:bg-transparent">
                    <TableHead className="w-[60px]">ID</TableHead>
                    <TableHead>Job Description Excerpt</TableHead>
                    <TableHead className="w-[100px] text-center">Verdict</TableHead>
                    <TableHead className="w-[100px] text-right">Confidence</TableHead>
                    <TableHead className="w-[150px] text-right">Date</TableHead>
                    <TableHead className="w-[80px] text-center">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {history.map((item) => (
                    <TableRow key={item.id} className="border-border/50 hover:bg-white/5 transition-colors group">
                      <TableCell className="font-mono text-xs text-muted-foreground">{item.id}</TableCell>
                      <TableCell>
                        <Link href={`/history/${item.id}`}>
                          <div className="truncate max-w-[300px] sm:max-w-[400px] md:max-w-[500px] cursor-pointer group-hover:text-primary transition-colors">
                            {item.text.substring(0, 80)}
                            {item.text.length > 80 ? "..." : ""}
                          </div>
                        </Link>
                      </TableCell>
                      <TableCell className="text-center">
                        <Badge variant={item.verdict === "fake" ? "destructive" : "default"} className={item.verdict === "safe" ? "bg-safe text-safe-foreground" : ""}>
                          {item.verdict.toUpperCase()}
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
            </CardContent>
          </Card>
        </motion.div>
      )}
    </div>
  );
}
