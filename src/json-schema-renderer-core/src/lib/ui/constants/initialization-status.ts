export const InitializationStatus = {
  Started: 'Started',
  Completed: 'Completed',
  Error: 'Error',
} as const;

export type InitializationStatus = (typeof InitializationStatus)[keyof typeof InitializationStatus];
