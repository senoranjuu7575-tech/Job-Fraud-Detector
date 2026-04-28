import { Link } from "wouter";
import { motion } from "framer-motion";
import {
  ShieldCheck,
  ArrowRight,
  LockKeyhole,
  Brain,
  ScanLine,
  Globe,
  FileDown,
  Sparkles,
  History,
  Cpu,
  AlertTriangle,
  Eye,
  Lock,
  Zap,
} from "lucide-react";
import { Button } from "@/components/ui/button";

const features = [
  {
    icon: Cpu,
    title: "Rule-Based Engine",
    body: "Transparent fraud-pattern matching — fees, WhatsApp contact, urgent hiring, unrealistic salary, and dozens more red flags.",
  },
  {
    icon: Brain,
    title: "ML Classifier",
    body: "A Naive Bayes model trained on labeled job postings runs alongside the rules and gives a second opinion.",
  },
  {
    icon: Sparkles,
    title: "Explainable AI",
    body: "Every verdict shows you exactly which words triggered it — highlighted right inside the original text.",
  },
  {
    icon: ScanLine,
    title: "Image OCR",
    body: "Drop a screenshot from LinkedIn, WhatsApp, or email. JobGuard reads the text on-device and scans it instantly.",
  },
  {
    icon: Globe,
    title: "URL Scanning",
    body: "Paste any public job-posting URL. We fetch the page, extract the text, and run the full analysis for you.",
  },
  {
    icon: FileDown,
    title: "PDF Reports",
    body: "Download a polished, shareable report of any analysis — perfect for forwarding to friends or HR.",
  },
];

const steps = [
  {
    n: "01",
    icon: Eye,
    title: "Paste, upload, or link",
    body: "Drop a job description, a screenshot, or paste a URL. JobGuard works with whatever you have.",
  },
  {
    n: "02",
    icon: Zap,
    title: "Dual-engine analysis",
    body: "Rules and ML run in parallel and combine their verdicts — you see both side-by-side.",
  },
  {
    n: "03",
    icon: AlertTriangle,
    title: "See the red flags",
    body: "Suspicious phrases are highlighted directly in the text, with a plain-English explanation underneath.",
  },
  {
    n: "04",
    icon: History,
    title: "Save & track",
    body: "Every scan goes to your history with charts, insights, and a downloadable PDF report.",
  },
];

const stats = [
  { value: "2", label: "Detection engines running in parallel" },
  { value: "100+", label: "Curated training postings" },
  { value: "50+", label: "Fraud signal patterns" },
  { value: "0", label: "Of your data ever sold" },
];

export default function Landing() {
  return (
    <div className="min-h-[100dvh] bg-background text-foreground relative overflow-hidden flex flex-col">
      {/* Background Effects */}
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-primary/10 via-background to-background pointer-events-none" />
      <div className="absolute top-1/4 left-1/4 w-[500px] h-[500px] bg-primary/20 rounded-full blur-[120px] pointer-events-none" />
      <div className="absolute bottom-1/4 right-1/4 w-[400px] h-[400px] bg-destructive/10 rounded-full blur-[100px] pointer-events-none" />

      {/* Nav */}
      <nav className="relative z-10 flex items-center justify-between p-6 max-w-7xl mx-auto w-full">
        <div className="flex items-center gap-2">
          <div className="w-10 h-10 rounded-xl bg-primary/20 border border-primary/50 flex items-center justify-center text-primary shadow-lg shadow-primary/20">
            <ShieldCheck className="w-6 h-6" />
          </div>
          <span className="font-bold text-xl tracking-tight">JobGuard AI</span>
        </div>
        <div className="hidden md:flex items-center gap-8 text-sm font-medium text-muted-foreground">
          <a href="#features" className="hover:text-foreground transition-colors">Features</a>
          <a href="#how-it-works" className="hover:text-foreground transition-colors">How it works</a>
          <a href="#why-jobguard" className="hover:text-foreground transition-colors">Why us</a>
        </div>
        <div className="flex items-center gap-4">
          <Link href="/sign-in" className="text-sm font-medium text-muted-foreground hover:text-foreground transition-colors">
            Sign In
          </Link>
          <Link href="/sign-up">
            <Button className="bg-primary hover:bg-primary/90 text-primary-foreground font-semibold shadow-lg shadow-primary/20">
              Get Started
            </Button>
          </Link>
        </div>
      </nav>

      {/* Hero */}
      <main className="relative z-10 flex flex-col items-center justify-center px-6 max-w-7xl mx-auto w-full text-center pt-12 pb-20">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-primary/10 border border-primary/20 text-primary text-sm font-medium mb-8"
        >
          <LockKeyhole className="w-4 h-4" />
          Secure your job search today
        </motion.div>

        <motion.h1
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.1 }}
          className="text-5xl md:text-7xl font-extrabold tracking-tight max-w-4xl leading-[1.1]"
        >
          Stop fake job postings before they reach you.
        </motion.h1>

        <motion.p
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.2 }}
          className="mt-6 text-xl text-muted-foreground max-w-2xl leading-relaxed"
        >
          JobGuard uses a rule-based engine and an ML classifier — together — to spot fraud signals, explain every verdict, and protect you from scams and identity theft.
        </motion.p>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.3 }}
          className="mt-10 flex flex-col sm:flex-row items-center gap-4"
        >
          <Link href="/sign-up">
            <Button size="lg" className="h-14 px-8 text-lg bg-primary hover:bg-primary/90 text-primary-foreground shadow-xl shadow-primary/20 rounded-xl group">
              Start Scanning Free
              <ArrowRight className="ml-2 w-5 h-5 group-hover:translate-x-1 transition-transform" />
            </Button>
          </Link>
          <a href="#how-it-works">
            <Button size="lg" variant="outline" className="h-14 px-8 text-lg border-white/15 bg-white/5 hover:bg-white/10 rounded-xl">
              See how it works
            </Button>
          </a>
        </motion.div>

        {/* Stats strip */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.4 }}
          className="mt-20 grid grid-cols-2 md:grid-cols-4 gap-px bg-white/5 rounded-2xl border border-white/5 overflow-hidden w-full max-w-4xl"
        >
          {stats.map((s) => (
            <div key={s.label} className="bg-background/60 backdrop-blur-sm px-6 py-6 text-center">
              <div className="text-3xl md:text-4xl font-extrabold text-primary">{s.value}</div>
              <div className="mt-1 text-xs text-muted-foreground uppercase tracking-wider">{s.label}</div>
            </div>
          ))}
        </motion.div>
      </main>

      {/* Features */}
      <section id="features" className="relative z-10 px-6 py-24 max-w-7xl mx-auto w-full">
        <div className="text-center max-w-2xl mx-auto mb-14">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-primary/10 border border-primary/20 text-primary text-xs font-semibold uppercase tracking-wider mb-4">
            Features
          </div>
          <h2 className="text-3xl md:text-5xl font-extrabold tracking-tight">
            Everything you need to spot a scam
          </h2>
          <p className="mt-4 text-muted-foreground text-lg">
            Six tools, one mission: don&apos;t let a fake posting waste your time — or steal your data.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {features.map((f, i) => (
            <motion.div
              key={f.title}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: "-50px" }}
              transition={{ duration: 0.4, delay: i * 0.05 }}
              className="group relative p-6 rounded-2xl border border-white/5 bg-white/[0.02] hover:bg-white/[0.04] hover:border-primary/30 transition-all overflow-hidden"
            >
              <div className="absolute -top-12 -right-12 w-32 h-32 rounded-full bg-primary/5 blur-2xl opacity-0 group-hover:opacity-100 transition-opacity" />
              <div className="relative">
                <div className="w-12 h-12 rounded-xl bg-primary/15 border border-primary/30 flex items-center justify-center text-primary mb-4">
                  <f.icon className="w-5 h-5" />
                </div>
                <h3 className="text-lg font-bold mb-2">{f.title}</h3>
                <p className="text-sm text-muted-foreground leading-relaxed">{f.body}</p>
              </div>
            </motion.div>
          ))}
        </div>
      </section>

      {/* How it works */}
      <section id="how-it-works" className="relative z-10 px-6 py-24 max-w-7xl mx-auto w-full">
        <div className="text-center max-w-2xl mx-auto mb-14">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-primary/10 border border-primary/20 text-primary text-xs font-semibold uppercase tracking-wider mb-4">
            How it works
          </div>
          <h2 className="text-3xl md:text-5xl font-extrabold tracking-tight">
            Four steps. Under ten seconds.
          </h2>
          <p className="mt-4 text-muted-foreground text-lg">
            From paste to verdict — explained, highlighted, saved.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
          {steps.map((s, i) => (
            <motion.div
              key={s.n}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: "-50px" }}
              transition={{ duration: 0.4, delay: i * 0.07 }}
              className="relative p-6 rounded-2xl bg-white/[0.02] border border-white/5"
            >
              <div className="text-5xl font-black text-primary/20 mb-2 leading-none">{s.n}</div>
              <div className="w-10 h-10 rounded-lg bg-primary/15 border border-primary/30 text-primary flex items-center justify-center mb-3">
                <s.icon className="w-5 h-5" />
              </div>
              <h3 className="font-bold text-lg mb-2">{s.title}</h3>
              <p className="text-sm text-muted-foreground leading-relaxed">{s.body}</p>
            </motion.div>
          ))}
        </div>
      </section>

      {/* Why JobGuard */}
      <section id="why-jobguard" className="relative z-10 px-6 py-24 max-w-7xl mx-auto w-full">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-primary/10 border border-primary/20 text-primary text-xs font-semibold uppercase tracking-wider mb-4">
              Why JobGuard
            </div>
            <h2 className="text-3xl md:text-5xl font-extrabold tracking-tight mb-6">
              Built for job seekers, not scammers.
            </h2>
            <p className="text-muted-foreground text-lg leading-relaxed mb-8">
              Job-scam losses hit record highs every year. Fake recruiters now copy real companies, demand fees up front, or harvest your ID for fraud. JobGuard gives you a second opinion in seconds — so you can apply with confidence.
            </p>
            <ul className="space-y-4">
              <ValueRow icon={Lock} title="Private by design" body="Image OCR runs in your browser. We only store the analyses you choose to save." />
              <ValueRow icon={Eye} title="Always explainable" body="Never a black box — see the exact words and patterns behind every verdict." />
              <ValueRow icon={Brain} title="Two opinions, one answer" body="Rules catch known scams. ML catches the new ones. You get both, side-by-side." />
            </ul>
          </div>

          {/* Mock verdict card */}
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            whileInView={{ opacity: 1, scale: 1 }}
            viewport={{ once: true }}
            transition={{ duration: 0.5 }}
            className="relative"
          >
            <div className="relative rounded-2xl border border-white/10 bg-gradient-to-br from-white/[0.04] to-transparent p-6 shadow-2xl shadow-primary/10">
              <div className="absolute top-0 left-0 w-1 h-full bg-destructive rounded-l-2xl" />
              <div className="flex items-center gap-3 mb-4">
                <div className="w-12 h-12 rounded-full bg-destructive/20 flex items-center justify-center text-destructive">
                  <ShieldAlertIcon />
                </div>
                <div>
                  <div className="text-2xl font-bold uppercase tracking-wider text-destructive">Fake Posting</div>
                  <div className="text-xs text-muted-foreground uppercase tracking-wider">Risk: HIGH</div>
                </div>
                <div className="ml-auto text-right">
                  <div className="text-xs text-muted-foreground uppercase">Confidence</div>
                  <div className="text-3xl font-black text-destructive">94%</div>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2 mb-4">
                <div className="bg-black/30 rounded-lg p-3 border border-white/5">
                  <div className="text-[10px] uppercase tracking-wider text-muted-foreground font-semibold">Rules</div>
                  <div className="text-destructive font-bold">FAKE @ 91%</div>
                </div>
                <div className="bg-black/30 rounded-lg p-3 border border-white/5">
                  <div className="text-[10px] uppercase tracking-wider text-muted-foreground font-semibold">ML</div>
                  <div className="text-destructive font-bold">FAKE @ 88%</div>
                </div>
              </div>

              <div className="bg-black/40 rounded-lg p-3 border border-white/5 font-mono text-xs leading-relaxed">
                Earn <span className="bg-destructive/30 text-destructive px-1 rounded">$5,000/week</span> from home! Contact us on{" "}
                <span className="bg-destructive/30 text-destructive px-1 rounded">WhatsApp</span> immediately. Small{" "}
                <span className="bg-destructive/30 text-destructive px-1 rounded">registration fee</span> required.
              </div>
            </div>
          </motion.div>
        </div>
      </section>

      {/* Final CTA */}
      <section className="relative z-10 px-6 pb-20 max-w-7xl mx-auto w-full">
        <div className="relative overflow-hidden rounded-3xl border border-primary/20 bg-gradient-to-br from-primary/15 via-primary/5 to-transparent p-10 md:p-16 text-center">
          <div className="absolute -top-24 -right-24 w-72 h-72 bg-primary/30 rounded-full blur-3xl" />
          <div className="relative">
            <h2 className="text-3xl md:text-5xl font-extrabold tracking-tight max-w-2xl mx-auto">
              Apply confidently. Skip the scams.
            </h2>
            <p className="mt-4 text-lg text-muted-foreground max-w-xl mx-auto">
              Free to use. Sign up and scan your first posting in under a minute.
            </p>
            <div className="mt-8 flex flex-col sm:flex-row gap-3 justify-center">
              <Link href="/sign-up">
                <Button size="lg" className="h-14 px-8 text-lg bg-primary hover:bg-primary/90 shadow-xl shadow-primary/30 rounded-xl group">
                  Create your free account
                  <ArrowRight className="ml-2 w-5 h-5 group-hover:translate-x-1 transition-transform" />
                </Button>
              </Link>
              <Link href="/sign-in">
                <Button size="lg" variant="outline" className="h-14 px-8 text-lg border-white/15 bg-white/5 hover:bg-white/10 rounded-xl">
                  Sign in
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="relative z-10 py-8 text-center text-sm text-muted-foreground border-t border-border/50 bg-background/50 backdrop-blur-md">
        <p>© {new Date().getFullYear()} JobGuard AI. All rights reserved.</p>
      </footer>
    </div>
  );
}

function ValueRow({
  icon: Icon,
  title,
  body,
}: {
  icon: React.ComponentType<{ className?: string }>;
  title: string;
  body: string;
}) {
  return (
    <li className="flex items-start gap-4">
      <div className="w-10 h-10 rounded-lg bg-primary/15 border border-primary/30 text-primary flex items-center justify-center flex-shrink-0">
        <Icon className="w-5 h-5" />
      </div>
      <div>
        <div className="font-semibold">{title}</div>
        <div className="text-sm text-muted-foreground leading-relaxed">{body}</div>
      </div>
    </li>
  );
}

function ShieldAlertIcon() {
  return (
    <svg viewBox="0 0 24 24" className="w-6 h-6" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
      <path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z" />
      <path d="M12 8v4" />
      <path d="M12 16h.01" />
    </svg>
  );
}
