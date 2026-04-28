import { useRef, useState } from "react";
import Tesseract from "tesseract.js";
import { useAnalyzeJob, useAnalyzeUrl, useSaveHistory, getListHistoryQueryKey, getGetDashboardQueryKey, getGetInsightsQueryKey } from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Progress } from "@/components/ui/progress";
import { Image as ImageIcon, Globe, RefreshCw, ShieldAlert, ShieldCheck, Upload, Save, ScanLine } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { toast } from "sonner";
import { useQueryClient } from "@tanstack/react-query";
import { cn } from "@/lib/utils";

export default function Bulk() {
  const [url, setUrl] = useState("");
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [imageFileName, setImageFileName] = useState<string>("");
  const [ocrProgress, setOcrProgress] = useState(0);
  const [ocrText, setOcrText] = useState<string>("");
  const [ocrRunning, setOcrRunning] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const queryClient = useQueryClient();

  const analyzeMutation = useAnalyzeJob();
  const urlMutation = useAnalyzeUrl();
  const saveMutation = useSaveHistory();

  const handleImageFile = async (file: File) => {
    if (!file.type.startsWith("image/")) {
      toast.error("Please select an image file (PNG, JPG, etc.)");
      return;
    }
    setImageFileName(file.name);
    setImagePreview(URL.createObjectURL(file));
    setOcrText("");
    setOcrProgress(0);
    analyzeMutation.reset();
    setOcrRunning(true);

    try {
      const result = await Tesseract.recognize(file, "eng", {
        logger: (m) => {
          if (m.status === "recognizing text") {
            setOcrProgress(Math.round(m.progress * 100));
          }
        },
      });
      const text = result.data.text.trim();
      if (text.length < 20) {
        toast.error("Could not extract enough text from this image. Try a clearer screenshot.");
        setOcrRunning(false);
        return;
      }
      setOcrText(text);
      toast.success(`Extracted ${text.length} characters from image`);
      analyzeMutation.mutate({ data: { text } });
    } catch {
      toast.error("Failed to read text from the image");
    } finally {
      setOcrRunning(false);
    }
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

  const handleClearImage = () => {
    setImagePreview(null);
    setImageFileName("");
    setOcrText("");
    setOcrProgress(0);
    analyzeMutation.reset();
    saveMutation.reset();
    if (fileRef.current) fileRef.current.value = "";
  };

  const handleSaveImageResult = () => {
    if (!analyzeMutation.data || !ocrText) return;
    saveMutation.mutate({
      data: {
        text: ocrText,
        verdict: analyzeMutation.data.verdict,
        confidence: analyzeMutation.data.confidence,
        riskLevel: analyzeMutation.data.riskLevel,
        reasons: analyzeMutation.data.reasons,
        keywords: analyzeMutation.data.keywords,
        explanation: analyzeMutation.data.explanation,
      }
    }, {
      onSuccess: () => {
        toast.success("Saved to history");
        queryClient.invalidateQueries({ queryKey: getListHistoryQueryKey() });
        queryClient.invalidateQueries({ queryKey: getGetDashboardQueryKey() });
        queryClient.invalidateQueries({ queryKey: getGetInsightsQueryKey() });
      },
      onError: () => toast.error("Failed to save"),
    });
  };

  const imgResult = analyzeMutation.data;

  return (
    <div className="space-y-6 pb-8 max-w-6xl mx-auto">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Image &amp; URL Analyzer</h1>
        <p className="text-muted-foreground mt-1">
          Upload a screenshot of a job posting or paste a URL — JobGuard will extract the text and scan it.
        </p>
      </div>

      <Tabs defaultValue="image" className="w-full">
        <TabsList className="bg-black/30 border border-white/5">
          <TabsTrigger value="image" className="data-[state=active]:bg-primary/20 data-[state=active]:text-primary">
            <ImageIcon className="w-4 h-4 mr-2" />Image (OCR)
          </TabsTrigger>
          <TabsTrigger value="url" className="data-[state=active]:bg-primary/20 data-[state=active]:text-primary">
            <Globe className="w-4 h-4 mr-2" />URL Scan
          </TabsTrigger>
        </TabsList>

        <TabsContent value="image" className="mt-4">
          <Card className="glass-panel border-0">
            <CardHeader>
              <CardTitle className="text-lg">Scan a Job Posting Image</CardTitle>
              <p className="text-xs text-muted-foreground">
                Drop in a screenshot from LinkedIn, WhatsApp, email, or anywhere. We&apos;ll OCR the image in your browser, then run the full dual-engine analysis.
              </p>
            </CardHeader>
            <CardContent className="space-y-4">
              <input
                ref={fileRef}
                type="file"
                accept="image/*"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) void handleImageFile(file);
                }}
                className="hidden"
              />

              {!imagePreview && (
                <button
                  onClick={() => fileRef.current?.click()}
                  className="w-full flex flex-col items-center justify-center gap-3 py-12 rounded-xl border-2 border-dashed border-white/10 bg-black/10 hover:bg-black/20 hover:border-primary/40 transition-colors"
                >
                  <Upload className="w-10 h-10 text-muted-foreground" />
                  <div className="text-sm text-muted-foreground">
                    Click to upload an image
                  </div>
                  <div className="text-xs text-muted-foreground/70">
                    PNG, JPG, WebP — processed locally in your browser
                  </div>
                </button>
              )}

              {imagePreview && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <div className="text-xs uppercase tracking-wider text-muted-foreground font-semibold">
                      Preview — {imageFileName}
                    </div>
                    <div className="bg-black/40 rounded-xl border border-white/5 overflow-hidden">
                      <img
                        src={imagePreview}
                        alt="Job posting"
                        className="w-full max-h-[400px] object-contain"
                      />
                    </div>
                    <div className="flex gap-2">
                      <Button variant="ghost" onClick={handleClearImage} size="sm">Remove</Button>
                      <Button variant="outline" size="sm" onClick={() => fileRef.current?.click()}>
                        <Upload className="w-4 h-4 mr-2" />Replace
                      </Button>
                    </div>
                  </div>

                  <div className="space-y-2">
                    <div className="text-xs uppercase tracking-wider text-muted-foreground font-semibold flex items-center gap-2">
                      <ScanLine className="w-3.5 h-3.5" />
                      Extracted Text
                    </div>
                    {ocrRunning && (
                      <div className="space-y-2 p-4 rounded-xl bg-black/20 border border-white/5">
                        <div className="flex items-center gap-2 text-sm">
                          <RefreshCw className="w-4 h-4 animate-spin text-primary" />
                          Reading image text… {ocrProgress}%
                        </div>
                        <Progress value={ocrProgress} className="h-1.5" />
                      </div>
                    )}
                    {!ocrRunning && ocrText && (
                      <Textarea
                        value={ocrText}
                        onChange={(e) => setOcrText(e.target.value)}
                        className="min-h-[300px] bg-black/20 border-white/10 font-mono text-xs"
                      />
                    )}
                  </div>
                </div>
              )}

              <AnimatePresence>
                {(analyzeMutation.isPending || imgResult) && (
                  <motion.div
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="space-y-4"
                  >
                    {analyzeMutation.isPending && (
                      <div className="flex items-center gap-2 text-sm text-muted-foreground p-4 rounded-xl bg-black/20 border border-white/5">
                        <RefreshCw className="w-4 h-4 animate-spin" /> Running dual-engine analysis…
                      </div>
                    )}
                    {imgResult && (
                      <div className="space-y-3">
                        <div className="flex flex-wrap items-center gap-3">
                          <Badge
                            variant="outline"
                            className={cn(
                              "uppercase font-semibold text-base px-3 py-1",
                              imgResult.verdict === "fake"
                                ? "border-destructive/40 text-destructive bg-destructive/10"
                                : "border-safe/40 text-safe bg-safe/10",
                            )}
                          >
                            {imgResult.verdict === "fake"
                              ? <ShieldAlert className="w-4 h-4 mr-2" />
                              : <ShieldCheck className="w-4 h-4 mr-2" />}
                            {imgResult.verdict} • {imgResult.confidence}%
                          </Badge>
                          <Badge variant="outline" className="bg-black/20 capitalize">
                            Risk: {imgResult.riskLevel}
                          </Badge>
                          <div className="ml-auto">
                            <Button
                              onClick={handleSaveImageResult}
                              disabled={saveMutation.isPending || saveMutation.isSuccess}
                              size="sm"
                            >
                              {saveMutation.isSuccess
                                ? <><ShieldCheck className="w-4 h-4 mr-2" /> Saved</>
                                : <><Save className="w-4 h-4 mr-2" /> Save to History</>}
                            </Button>
                          </div>
                        </div>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                          <div className="bg-black/20 p-4 rounded-xl border border-white/5">
                            <div className="text-xs uppercase tracking-wider text-muted-foreground font-semibold mb-1">Rule-based</div>
                            <div className="font-bold text-lg">{imgResult.ruleBased.verdict.toUpperCase()} @ {imgResult.ruleBased.confidence}%</div>
                          </div>
                          <div className="bg-black/20 p-4 rounded-xl border border-white/5">
                            <div className="text-xs uppercase tracking-wider text-muted-foreground font-semibold mb-1">ML Model</div>
                            <div className="font-bold text-lg">{imgResult.ml.verdict.toUpperCase()} @ {imgResult.ml.confidence}%</div>
                          </div>
                        </div>
                        <div className="bg-black/20 p-4 rounded-xl border border-white/5">
                          <div className="text-xs uppercase tracking-wider text-muted-foreground font-semibold mb-2">Explanation</div>
                          <p className="text-sm">{imgResult.explanation}</p>
                        </div>
                      </div>
                    )}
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
