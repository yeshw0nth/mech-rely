export type GuardrailSeverity = 'info' | 'warning' | 'critical';

export interface GuardrailMessage {
  code: string;
  severity: GuardrailSeverity;
  title: string;
  detail: string;
  metric?: string;
}

export interface ValidationResult {
  valid: boolean;
  errors: GuardrailMessage[];
  warnings: GuardrailMessage[];
}

export interface TraceStep {
  stepNumber: number;
  label: string;
  formulaSymbolic: string;
  formulaSubstituted: string;
  resultFormatted: string;
  unit: string;
  referenceNote?: string;
}

export interface ModelModule<TInput, TOutput> {
  version: string;
  referenceId: string;
  assumptions: string[];
  validateLimits: (input: TInput) => ValidationResult;
  calculate: (input: TInput) => TOutput;
  traceSteps: (input: TInput) => TraceStep[];
}
