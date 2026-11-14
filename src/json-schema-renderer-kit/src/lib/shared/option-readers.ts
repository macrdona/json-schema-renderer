export type ElementOptions = Record<string, unknown> | undefined;

export function readString(options: ElementOptions, key: string, fallback: string): string {
  const value = options?.[key];
  return typeof value === 'string' ? value : fallback;
}

export function readOptionalString(options: ElementOptions, key: string): string | undefined {
  const value = options?.[key];
  return typeof value === 'string' && value.length > 0 ? value : undefined;
}

export function readInteger(options: ElementOptions, key: string, fallback: number): number {
  const value = options?.[key];
  return typeof value === 'number' && Number.isInteger(value) ? value : fallback;
}

export function readEnum<T extends string>(
  options: ElementOptions,
  key: string,
  allowed: readonly T[],
  fallback: T,
): T {
  const value = options?.[key];
  return allowed.find((candidate) => candidate === value) ?? fallback;
}

export function readStringArray(
  options: ElementOptions,
  key: string,
  fallback: readonly string[],
): readonly string[] {
  const value = options?.[key];
  if (Array.isArray(value) && value.every((item): item is string => typeof item === 'string')) {
    return value;
  }

  return fallback;
}
