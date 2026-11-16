import { InjectionToken, NO_ERRORS_SCHEMA, Provider } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import {
  CUSTOM_CONTENTS_TOKENS,
  CUSTOM_FORM_CONTROLS_TOKENS,
  CUSTOM_LAYOUTS_TOKENS,
  CUSTOM_VALIDATORS_TOKENS,
  CUSTOM_VIEW_CONTROLS_TOKENS,
  type CustomFormControlToken,
} from '@macrdona/json-schema-renderer-core';
import { Banner, BulletList, Headings, Paragraph, StatusIcon } from './contents';
import {
  Checkbox,
  CheckboxGroup,
  Dropdown,
  EditableTable,
  RadioGroup,
  TextInput,
} from './form-controls';
import { ColumnLayout, RowLayout } from './layouts';
import { provideJsonSchemaRendererKit } from './provide-json-schema-renderer-kit';
import { KIT_VALIDATORS, ValidationErrorType } from './validators';
import { ReadOnlyCard, ReadOnlyTable } from './view-controls';

interface MultiProvider {
  provide: InjectionToken<unknown>;
  useValue: unknown;
  multi: boolean;
}

describe('provideJsonSchemaRendererKit', () => {
  const validatorCount = Object.values(ValidationErrorType).length;

  const providersFor = (providers: Provider[], token: unknown): MultiProvider[] =>
    (providers as MultiProvider[]).filter((provider) => provider.provide === token);

  it('should return a provider for every kit registration', () => {
    const providers = provideJsonSchemaRendererKit();

    expect(providers.length).toBe(2 + 5 + 6 + 2 + validatorCount);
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

  it('should register the kit form controls against the form controls token', () => {
    const providers = provideJsonSchemaRendererKit();

    const controls = providersFor(providers, CUSTOM_FORM_CONTROLS_TOKENS);

    expect(controls.map((provider) => provider.useValue)).toEqual([
      TextInput,
      Checkbox,
      RadioGroup,
      CheckboxGroup,
      Dropdown,
      EditableTable,
    ]);
  });

  it('should register the kit layouts against the layouts token', () => {
    const providers = provideJsonSchemaRendererKit();

    const layouts = providersFor(providers, CUSTOM_LAYOUTS_TOKENS);

    expect(layouts.map((provider) => provider.useValue)).toEqual([ColumnLayout, RowLayout]);
  });

  it('should register the kit contents against the contents token', () => {
    const providers = provideJsonSchemaRendererKit();

    const contents = providersFor(providers, CUSTOM_CONTENTS_TOKENS);

    expect(contents.map((provider) => provider.useValue)).toEqual([
      Headings,
      Paragraph,
      BulletList,
      Banner,
      StatusIcon,
    ]);
  });

  it('should register the kit view controls against the view controls token', () => {
    const providers = provideJsonSchemaRendererKit();

    const viewControls = providersFor(providers, CUSTOM_VIEW_CONTROLS_TOKENS);

    expect(viewControls.map((provider) => provider.useValue)).toEqual([
      ReadOnlyTable,
      ReadOnlyCard,
    ]);
  });

  it('should return new provider arrays on every call', () => {
    const first = provideJsonSchemaRendererKit();

    const second = provideJsonSchemaRendererKit();

    expect(first).not.toBe(second);
    expect(first).toEqual(second);
  });

  it('should resolve the registered values through the injector', () => {
    TestBed.configureTestingModule({
      schemas: [NO_ERRORS_SCHEMA],
      providers: provideJsonSchemaRendererKit(),
    });

    const validators = TestBed.inject(CUSTOM_VALIDATORS_TOKENS) as unknown as unknown[];
    const controls = TestBed.inject(
      CUSTOM_FORM_CONTROLS_TOKENS,
    ) as unknown as CustomFormControlToken[];

    expect(validators.length).toBe(validatorCount);
    expect(controls.map((control) => control.controlSelector)).toEqual([
      TextInput.controlSelector,
      Checkbox.controlSelector,
      RadioGroup.controlSelector,
      CheckboxGroup.controlSelector,
      Dropdown.controlSelector,
      EditableTable.controlSelector,
    ]);
  });
});
