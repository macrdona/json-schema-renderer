import { InjectionToken, NO_ERRORS_SCHEMA, Provider } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { CUSTOM_VALIDATORS_TOKENS } from '@macrdona/json-schema-renderer-core';
import { provideJsonSchemaRendererKit } from './provide-json-schema-renderer-kit';
import { KIT_VALIDATORS, ValidationErrorType } from './validators';

interface MultiProvider {
  provide: InjectionToken<unknown>;
  useValue: unknown;
  multi: boolean;
}

describe('provideJsonSchemaRendererKit', () => {
  const validatorCount = Object.values(ValidationErrorType).length;

  const providersFor = (providers: Provider[], token: unknown): MultiProvider[] =>
    (providers as MultiProvider[]).filter((provider) => provider.provide === token);

  it('should return a provider for every kit validator', () => {
    const providers = provideJsonSchemaRendererKit();

    expect(providers.length).toBe(validatorCount);
  });

  it('should register every provider as a multi provider', () => {
    const providers = provideJsonSchemaRendererKit() as MultiProvider[];

    expect(providers.every((provider) => provider.multi)).toBe(true);
  });

  it('should register every kit validator against the validators token', () => {
    const providers = provideJsonSchemaRendererKit();

    const validators = providersFor(providers, CUSTOM_VALIDATORS_TOKENS);

    expect(validators.length).toBe(validatorCount);
    expect(validators.map((provider) => provider.useValue)).toEqual([...KIT_VALIDATORS]);
  });

  it('should return new provider arrays on every call', () => {
    const first = provideJsonSchemaRendererKit();

    const second = provideJsonSchemaRendererKit();

    expect(first).not.toBe(second);
    expect(first).toEqual(second);
  });

  it('should resolve the registered validators through the injector', () => {
    TestBed.configureTestingModule({
      schemas: [NO_ERRORS_SCHEMA],
      providers: provideJsonSchemaRendererKit(),
    });

    const validators = TestBed.inject(CUSTOM_VALIDATORS_TOKENS) as unknown as unknown[];

    expect(validators).toEqual([...KIT_VALIDATORS]);
  });
});
