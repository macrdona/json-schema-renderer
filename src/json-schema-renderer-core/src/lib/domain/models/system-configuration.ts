import { LogLevel } from '../constants';

export interface SystemConfiguration {
  logLevel: LogLevel;
  languageCode: string;
  enableFormDataValidation: boolean;
  enableFormDataCleanup: boolean;
}
