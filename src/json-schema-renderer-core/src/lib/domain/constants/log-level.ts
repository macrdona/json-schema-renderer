export const LogLevel = {
  Error: 'Error',
  Warn: 'Warn',
  Debug: 'Debug',
  Trace: 'Trace',
} as const;

export type LogLevel = (typeof LogLevel)[keyof typeof LogLevel];
