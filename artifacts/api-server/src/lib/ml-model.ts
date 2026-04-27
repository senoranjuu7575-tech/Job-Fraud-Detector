import { NaiveBayesClassifier, type ModelMetrics } from "./ml-classifier";
import { DATASET } from "./ml-dataset";

let classifier: NaiveBayesClassifier | null = null;
let metrics: ModelMetrics | null = null;

function shuffleSeeded<T>(arr: T[], seed: number): T[] {
  const out = [...arr];
  let s = seed;
  for (let i = out.length - 1; i > 0; i--) {
    s = (s * 9301 + 49297) % 233280;
    const j = Math.floor((s / 233280) * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

export function getClassifier(): NaiveBayesClassifier {
  if (classifier && metrics) return classifier;

  // Stratified-ish 80/20 split with deterministic shuffle for reproducibility.
  const fake = shuffleSeeded(
    DATASET.filter((d) => d.label === "fake"),
    42,
  );
  const safe = shuffleSeeded(
    DATASET.filter((d) => d.label === "safe"),
    42,
  );

  const fakeSplit = Math.floor(fake.length * 0.8);
  const safeSplit = Math.floor(safe.length * 0.8);

  const train = [...fake.slice(0, fakeSplit), ...safe.slice(0, safeSplit)];
  const test = [...fake.slice(fakeSplit), ...safe.slice(safeSplit)];

  const c = new NaiveBayesClassifier();
  c.train(train);
  metrics = c.evaluate(test);
  classifier = c;
  return classifier;
}

export function getModelMetrics(): ModelMetrics {
  getClassifier();
  return metrics!;
}
