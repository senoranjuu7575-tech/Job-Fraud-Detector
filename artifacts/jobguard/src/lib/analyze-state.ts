import { useSyncExternalStore } from "react";
import type { AnalysisResult } from "@workspace/api-client-react";

type AnalyzeState = {
  text: string;
  result: AnalysisResult | null;
  saved: boolean;
};

let state: AnalyzeState = { text: "", result: null, saved: false };
const listeners = new Set<() => void>();

const emit = () => listeners.forEach((l) => l());

export function setAnalyzeText(text: string): void {
  state = { ...state, text };
  emit();
}

export function setAnalyzeResult(result: AnalysisResult | null): void {
  state = { ...state, result, saved: false };
  emit();
}

export function markAnalyzeSaved(): void {
  state = { ...state, saved: true };
  emit();
}

export function clearAnalyzeState(): void {
  state = { text: "", result: null, saved: false };
  emit();
}

export function useAnalyzeState(): AnalyzeState {
  return useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    () => state,
    () => state,
  );
}
