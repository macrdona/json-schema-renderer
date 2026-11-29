import { computed, signal, type WritableSignal } from '@angular/core';
import { LogLevel, type SystemConfiguration } from '@macrdona/json-schema-renderer-core';
import { LanguageCode } from '@macrdona/json-schema-renderer-kit';
import { DemoDataMode, type DemoDataModeValue } from '../constants';

export function recreateHost(
  isReady: WritableSignal<boolean>,
  showHost: WritableSignal<boolean>,
): void {
  isReady.set(false);
  showHost.set(false);
  setTimeout(() => showHost.set(true));
}

export function createDemoHostState(options?: {
  enableFormDataValidation?: boolean;
  dataMode?: DemoDataModeValue;
}): {
  dataMode: WritableSignal<DemoDataModeValue>;
  languageCode: WritableSignal<LanguageCode>;
  isReady: WritableSignal<boolean>;
  showHost: WritableSignal<boolean>;
  systemConfiguration: ReturnType<typeof computed<Partial<SystemConfiguration>>>;
  setDataMode: (mode: DemoDataModeValue) => void;
  setLanguage: (languageCode: LanguageCode) => void;
  onReady: () => void;
} {
  const dataMode = signal<DemoDataModeValue>(options?.dataMode ?? DemoDataMode.Empty);
  const languageCode = signal<LanguageCode>(LanguageCode.English);
  const isReady = signal(false);
  const showHost = signal(true);
  const enableFormDataValidation = options?.enableFormDataValidation === true;

  const systemConfiguration = computed<Partial<SystemConfiguration>>(() => ({
    languageCode: languageCode(),
    logLevel: LogLevel.Debug,
    ...(enableFormDataValidation ? { enableFormDataValidation: true } : {}),
  }));

  const reload = (): void => {
    recreateHost(isReady, showHost);
  };

  return {
    dataMode,
    languageCode,
    isReady,
    showHost,
    systemConfiguration,
    setDataMode: (mode: DemoDataModeValue): void => {
      if (dataMode() === mode) {
        return;
      }

      dataMode.set(mode);
      reload();
    },
    setLanguage: (nextLanguage: LanguageCode): void => {
      if (languageCode() === nextLanguage) {
        return;
      }

      languageCode.set(nextLanguage);
      reload();
    },
    onReady: (): void => {
      isReady.set(true);
    },
  };
}
