import { LogLevel, SystemConfiguration } from '@macrdona/json-schema-renderer-core';

export const demoSystemConfiguration: Partial<SystemConfiguration> = {
  languageCode: 'en',
  logLevel: LogLevel.Warn,
};

export const demoValidationSystemConfiguration: Partial<SystemConfiguration> = {
  languageCode: 'en',
  logLevel: LogLevel.Warn,
  enableFormDataValidation: true,
};
