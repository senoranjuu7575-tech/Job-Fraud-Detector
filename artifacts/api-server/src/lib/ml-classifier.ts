const STOPWORDS = new Set([
  "a","an","the","and","or","but","if","then","else","when","at","by","for","in","of","on","to","with","is","are","was","were","be","been","being","have","has","had","do","does","did","will","would","should","could","may","might","must","shall","can","this","that","these","those","i","you","he","she","it","we","they","me","him","her","us","them","my","your","his","its","our","their","what","which","who","whom","as","from","up","down","out","over","under","again","further","once","here","there","all","any","both","each","few","more","most","other","some","such","no","nor","not","only","own","same","so","than","too","very","just","also","get","got","via","per","new","one","two","three"
]);

export type Token = string;

export function tokenize(text: string): Token[] {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .split(/\s+/)
    .filter((t) => t.length >= 2 && !STOPWORDS.has(t));
}

export type ClassLabel = "fake" | "safe";

export type TokenContribution = {
  token: string;
  contribution: number;
};

export type Prediction = {
  label: ClassLabel;
  probability: number;
  scores: { fake: number; safe: number };
  topTokens: TokenContribution[];
};

export type ConfusionMatrix = {
  truePositive: number;
  trueNegative: number;
  falsePositive: number;
  falseNegative: number;
};

export type ModelMetrics = {
  accuracy: number;
  precision: number;
  recall: number;
  f1: number;
  confusionMatrix: ConfusionMatrix;
  trainSize: number;
  testSize: number;
  vocabularySize: number;
};

export class NaiveBayesClassifier {
  private classCounts: Map<ClassLabel, number> = new Map();
  private wordCounts: Map<ClassLabel, Map<string, number>> = new Map();
  private classTotalWords: Map<ClassLabel, number> = new Map();
  private vocabulary: Set<string> = new Set();
  private totalDocs = 0;
  private trained = false;

  train(docs: { text: string; label: ClassLabel }[]): void {
    this.classCounts = new Map([
      ["fake", 0],
      ["safe", 0],
    ]);
    this.wordCounts = new Map([
      ["fake", new Map()],
      ["safe", new Map()],
    ]);
    this.classTotalWords = new Map([
      ["fake", 0],
      ["safe", 0],
    ]);
    this.vocabulary = new Set();
    this.totalDocs = 0;

    for (const doc of docs) {
      this.totalDocs++;
      this.classCounts.set(doc.label, (this.classCounts.get(doc.label) ?? 0) + 1);
      const tokens = tokenize(doc.text);
      const classWordMap = this.wordCounts.get(doc.label)!;
      for (const tok of tokens) {
        this.vocabulary.add(tok);
        classWordMap.set(tok, (classWordMap.get(tok) ?? 0) + 1);
        this.classTotalWords.set(
          doc.label,
          (this.classTotalWords.get(doc.label) ?? 0) + 1,
        );
      }
    }
    this.trained = true;
  }

  isTrained(): boolean {
    return this.trained;
  }

  vocabularySize(): number {
    return this.vocabulary.size;
  }

  // Returns log P(token | class) with Laplace smoothing
  private logProbToken(token: string, label: ClassLabel): number {
    const count = this.wordCounts.get(label)?.get(token) ?? 0;
    const totalWords = this.classTotalWords.get(label) ?? 0;
    return Math.log((count + 1) / (totalWords + this.vocabulary.size));
  }

  private logPrior(label: ClassLabel): number {
    const c = this.classCounts.get(label) ?? 0;
    return Math.log((c + 1) / (this.totalDocs + 2));
  }

  predict(text: string): Prediction {
    if (!this.trained) {
      throw new Error("Classifier not trained yet");
    }
    const tokens = tokenize(text);

    let logFake = this.logPrior("fake");
    let logSafe = this.logPrior("safe");

    // Per-token contribution to log-odds (fake - safe)
    const tokenContrib = new Map<string, number>();
    for (const tok of tokens) {
      const lpFake = this.logProbToken(tok, "fake");
      const lpSafe = this.logProbToken(tok, "safe");
      logFake += lpFake;
      logSafe += lpSafe;
      const contribution = lpFake - lpSafe;
      tokenContrib.set(tok, (tokenContrib.get(tok) ?? 0) + contribution);
    }

    // Log-sum-exp trick to compute normalized probability
    const maxLog = Math.max(logFake, logSafe);
    const expFake = Math.exp(logFake - maxLog);
    const expSafe = Math.exp(logSafe - maxLog);
    const probFake = expFake / (expFake + expSafe);
    const probSafe = 1 - probFake;

    const label: ClassLabel = probFake >= 0.5 ? "fake" : "safe";
    const probability = label === "fake" ? probFake : probSafe;

    // Top tokens that contributed most toward the predicted class
    const sorted = Array.from(tokenContrib.entries())
      .map(([token, contribution]) => ({ token, contribution }))
      .filter((c) => (label === "fake" ? c.contribution > 0 : c.contribution < 0))
      .sort((a, b) =>
        label === "fake"
          ? b.contribution - a.contribution
          : a.contribution - b.contribution,
      )
      .slice(0, 8);

    return {
      label,
      probability,
      scores: { fake: probFake, safe: probSafe },
      topTokens: sorted,
    };
  }

  evaluate(testSet: { text: string; label: ClassLabel }[]): ModelMetrics {
    let tp = 0,
      tn = 0,
      fp = 0,
      fn = 0;
    for (const doc of testSet) {
      const pred = this.predict(doc.text);
      if (pred.label === "fake" && doc.label === "fake") tp++;
      else if (pred.label === "safe" && doc.label === "safe") tn++;
      else if (pred.label === "fake" && doc.label === "safe") fp++;
      else if (pred.label === "safe" && doc.label === "fake") fn++;
    }
    const total = tp + tn + fp + fn;
    const accuracy = total === 0 ? 0 : (tp + tn) / total;
    const precision = tp + fp === 0 ? 0 : tp / (tp + fp);
    const recall = tp + fn === 0 ? 0 : tp / (tp + fn);
    const f1 =
      precision + recall === 0
        ? 0
        : (2 * precision * recall) / (precision + recall);
    return {
      accuracy,
      precision,
      recall,
      f1,
      confusionMatrix: {
        truePositive: tp,
        trueNegative: tn,
        falsePositive: fp,
        falseNegative: fn,
      },
      trainSize: this.totalDocs,
      testSize: testSet.length,
      vocabularySize: this.vocabulary.size,
    };
  }
}
