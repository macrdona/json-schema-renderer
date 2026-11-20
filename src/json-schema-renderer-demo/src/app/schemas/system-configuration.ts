import { LogLevel, SystemConfiguration } from '@macrdona/json-schema-renderer-core';

export const demoSystemConfiguration: Partial<SystemConfiguration> = {
  languageCode: 'en',
  logLevel: LogLevel.Debug,
};

export const demoValidationSystemConfiguration: Partial<SystemConfiguration> = {
  languageCode: 'en',
  logLevel: LogLevel.Debug,
  enableFormDataValidation: true,
};
