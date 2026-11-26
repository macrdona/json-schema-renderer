export interface ElementChangeStateEntry {
  readonly bindingId: number;
  readonly change: string;
}

export interface ElementChangeState {
  readonly instanceId: string;
  readonly elementId: string;
  readonly entries: readonly ElementChangeStateEntry[];
}
