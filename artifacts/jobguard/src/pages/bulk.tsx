import { useRef, useState } from "react";
import Papa from "papaparse";
import { useAnalyzeBatch, useAnalyzeUrl } from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Upload, Globe, RefreshCw, ShieldAlert, ShieldCheck, FileSpreadsheet, FileText } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

type CsvRow = { label?: string; text: string };

export default function Bulk() {
  const [csvRows, setCsvRows] = useState<CsvRow[] | null>(null);
  const [csvFileName, setCsvFileName] = useState<string>("");
  const [url, setUrl] = useState("");
  const fileRef = useRef<HTMLInputElement>(null);
  const batchMutation = useAnalyzeBatch();
  const urlMutation = useAnalyzeUrl();

  const handleFile = (file: File) => {
    setCsvFileName(file.name);
    Papa.parse<Record<string, string>>(file, {
      header: true,
      skipEmptyLines: true,
      complete: (res) => {
        const rows = res.data
          .map((r) => {
            const text =
              r.text ?? r.description ?? r.job_description ?? r.posting ?? r.body ?? "";
            const label = r.label ?? r.title ?? r.company ?? r.role ?? undefined;
            return { label, text: String(text).trim() };
          })
          .filter((r) => r.text.length > 0)
          .slice(0, 50);
        if (rows.length === 0) {
          toast.error('No usable rows found. CSV must have a "text" column.');
          return;
        }
        setCsvRows(rows);
        toast.success(`Loaded ${rows.length} rows from ${file.name}`);
      },
      error: () => toast.error("Failed to parse CSV"),
    });
  };

  const handleAnalyzeBatch = () => {
    if (!csvRows || csvRows.length === 0) return;
    batchMutation.mutate({ data: { items: csvRows } });
  };

  const handleAnalyzeUrl = () => {
    if (!url.trim()) {
      toast.error("Enter a URL");
      return;
    }
    urlMutation.mutate({ data: { url: url.trim() } }, {
      onError: (err) => {
        const msg = (err as { response?: { data?: { error?: string } } })
          ?.response?.data?.error;
        toast.error(msg ?? "Failed to fetch the URL");
      },
    });
  };

  const handleClearCsv = () => {
    setCsvRows(null);
    setCsvFileName("");
    batchMutation.reset();
    if (fileRef.current) fileRef.current.value = "";
  };

  return (
    <div className="space-y-6 pb-8 max-w-6xl mx-auto">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Bulk &amp; URL Analyzer</h1>
        <p className="text-muted-foreground mt-1">
          Upload a CSV of postings or paste a job URL — JobGuard will scan them all in one pass.
        </p>
      </div>

      <Tabs defaultValue="csv" className="w-full">
        <TabsList className="bg-black/30 border border-white/5">
          <TabsTrigger value="csv" className="data-[state=active]:bg-primary/20 data-[state=active]:text-primary">
            <FileSpreadsheet className="w-4 h-4 mr-2" />CSV Upload
          </TabsTrigger>
          <TabsTrigger value="url" className="data-[state=active]:bg-primary/20 data-[state=active]:text-primary">
            <Globe className="w-4 h-4 mr-2" />URL Scan
          </TabsTrigger>
        </TabsList>

        <TabsContent value="csv" className="mt-4">
          <Card className="glass-panel border-0">
            <CardHeader>
              <CardTitle className="text-lg">Upload CSV</CardTitle>
              <p className="text-xs text-muted-foreground">
                Up to 50 rows. CSV needs a <code className="bg-black/40 px-1 rounded">text</code> column. Optional <code className="bg-black/40 px-1 rounded">label</code> / <code className="bg-black/40 px-1 rounded">title</code> column for naming.
              </p>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex flex-col sm:flex-row gap-3 items-start sm:items-center">
                <input
                  ref={fileRef}
                  type="file"
                  accept=".csv,text/csv"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) handleFile(file);
                  }}
                  className="hidden"
                />
                <Button
                  variant="outline"
                  onClick={() => fileRef.current?.click()}
                  className="border-white/10"
                >
                  <Upload className="w-4 h-4 mr-2" />
                  {csvFileName ? "Replace File" : "Choose CSV File"}
                </Button>
                {csvFileName && (
                  <span className="text-sm text-muted-foreground flex items-center gap-2">
                    <FileText className="w-4 h-4" />
                    {csvFileName} — {csvRows?.length ?? 0} rows
                  </span>
                )}
                {csvRows && (
                  <div className="ml-auto flex gap-2">
                    <Button variant="ghost" onClick={handleClearCsv}>Clear</Button>
                    <Button
                      onClick={handleAnalyzeBatch}
                      disabled={batchMutation.isPending}
                      className="shadow-lg shadow-primary/20"
                    >
                      {batchMutation.isPending ? (
                        <><RefreshCw className="w-4 h-4 mr-2 animate-spin" /> Analyzing...</>
                      ) : (
                        <><ShieldCheck className="w-4 h-4 mr-2" /> Analyze {csvRows.length} Rows</>
                      )}
                    </Button>
                  </div>
                )}
              </div>

              <AnimatePresence>
                {batchMutation.data && (
                  <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="space-y-4">
                    <div className="grid grid-cols-3 gap-3">
                      <SummaryCard label="Total" value={batchMutation.data.total} tint="primary" />
                      <SummaryCard label="Fake" value={batchMutation.data.fakeCount} tint="destructive" />
                      <SummaryCard label="Safe" value={batchMutation.data.safeCount} tint="safe" />
                    </div>

                    <div className="rounded-xl border border-white/5 bg-black/20 overflow-hidden">
                      <Table>
                        <TableHeader>
                          <TableRow className="border-white/5 hover:bg-transparent">
                            <TableHead>#</TableHead>
                            <TableHead>Label</TableHead>
                            <TableHead>Verdict</TableHead>
                            <TableHead className="text-right">Confidence</TableHead>
                            <TableHead>Risk</TableHead>
                            <TableHead>Top Reason</TableHead>
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {batchMutation.data.items.map((item, i) => (
                            <TableRow key={i} className="border-white/5">
                              <TableCell className="text-muted-foreground">{i + 1}</TableCell>
                              <TableCell className="max-w-[200px] truncate" title={item.label}>
                                {item.label ?? <span className="text-muted-foreground">—</span>}
                              </TableCell>
                              <TableCell>
                                <Badge
                                  variant="outline"
                                  className={cn(
                                    "uppercase font-semibold",
                                    item.verdict === "fake"
                                      ? "border-destructive/40 text-destructive bg-destructive/10"
                                      : "border-safe/40 text-safe bg-safe/10",
                                  )}
                                >
                                  {item.verdict === "fake" ? <ShieldAlert className="w-3 h-3 mr-1" /> : <ShieldCheck className="w-3 h-3 mr-1" />}
                                  {item.verdict}
                                </Badge>
                              </TableCell>
                              <TableCell className="text-right font-mono">{item.confidence}%</TableCell>
                              <TableCell>
                                <Badge variant="outline" className="bg-black/20 capitalize">
                                  {item.riskLevel}
                                </Badge>
                              </TableCell>
                              <TableCell className="text-sm text-muted-foreground max-w-[300px] truncate" title={item.topReason ?? ""}>
                                {item.topReason ?? "—"}
                              </TableCell>
                            </TableRow>
                          ))}
                        </TableBody>
                      </Table>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="url" className="mt-4">
          <Card className="glass-panel border-0">
            <CardHeader>
              <CardTitle className="text-lg">Scan a Job URL</CardTitle>
              <p className="text-xs text-muted-foreground">
                Paste any public job posting URL — JobGuard will fetch the page text and analyze it.
              </p>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex flex-col sm:flex-row gap-3">
                <Input
                  placeholder="https://example.com/jobs/12345"
                  value={url}
                  onChange={(e) => setUrl(e.target.value)}
                  className="bg-black/20 border-white/10"
                />
                <Button onClick={handleAnalyzeUrl} disabled={urlMutation.isPending}>
                  {urlMutation.isPending ? (
                    <><RefreshCw className="w-4 h-4 mr-2 animate-spin" /> Fetching...</>
                  ) : (
                    <><Globe className="w-4 h-4 mr-2" /> Scan URL</>
                  )}
                </Button>
              </div>

              <AnimatePresence>
                {urlMutation.data && (
                  <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="space-y-4">
                    <div className="flex items-center gap-3">
                      <Badge
                        variant="outline"
                        className={cn(
                          "uppercase font-semibold text-base px-3 py-1",
                          urlMutation.data.result.verdict === "fake"
                            ? "border-destructive/40 text-destructive bg-destructive/10"
                            : "border-safe/40 text-safe bg-safe/10",
                        )}
                      >
                        {urlMutation.data.result.verdict === "fake" ? <ShieldAlert className="w-4 h-4 mr-2" /> : <ShieldCheck className="w-4 h-4 mr-2" />}
                        {urlMutation.data.result.verdict} • {urlMutation.data.result.confidence}%
                      </Badge>
                      <Badge variant="outline" className="bg-black/20 capitalize">
                        Risk: {urlMutation.data.result.riskLevel}
                      </Badge>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                      <div className="bg-black/20 p-4 rounded-xl border border-white/5">
                        <div className="text-xs uppercase tracking-wider text-muted-foreground font-semibold mb-1">Rule-based</div>
                        <div className="font-bold text-lg">{urlMutation.data.result.ruleBased.verdict.toUpperCase()} @ {urlMutation.data.result.ruleBased.confidence}%</div>
                      </div>
                      <div className="bg-black/20 p-4 rounded-xl border border-white/5">
                        <div className="text-xs uppercase tracking-wider text-muted-foreground font-semibold mb-1">ML Model</div>
                        <div className="font-bold text-lg">{urlMutation.data.result.ml.verdict.toUpperCase()} @ {urlMutation.data.result.ml.confidence}%</div>
                      </div>
                    </div>
                    <div className="bg-black/20 p-4 rounded-xl border border-white/5">
                      <div className="text-xs uppercase tracking-wider text-muted-foreground font-semibold mb-2">Explanation</div>
                      <p className="text-sm">{urlMutation.data.result.explanation}</p>
                    </div>
                    <details className="bg-black/20 p-4 rounded-xl border border-white/5">
                      <summary className="text-xs uppercase tracking-wider text-muted-foreground font-semibold cursor-pointer">
                        Extracted Page Text ({urlMutation.data.extractedText.length} chars)
                      </summary>
                      <p className="mt-3 text-sm whitespace-pre-wrap font-mono max-h-[300px] overflow-y-auto">
                        {urlMutation.data.extractedText}
                      </p>
                    </details>
                  </motion.div>
                )}
              </AnimatePresence>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}

function SummaryCard({ label, value, tint }: { label: string; value: number; tint: "primary" | "destructive" | "safe" }) {
  const cls =
    tint === "primary" ? "text-primary" : tint === "destructive" ? "text-destructive" : "text-safe";
  return (
    <div className="bg-black/20 border border-white/5 rounded-xl p-4">
      <div className="text-xs uppercase tracking-wider text-muted-foreground font-semibold">{label}</div>
      <div className={cn("text-3xl font-bold mt-1", cls)}>{value}</div>
    </div>
  );
}
