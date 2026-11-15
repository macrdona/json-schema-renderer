export interface ElementChangeEvent {
  controlId: string;
  watchedField: string | null;
  conditionMet: boolean;
  change: string;
  payload?: Record<string, unknown>;
  correlationId: string;
  bindingId: number;
}
