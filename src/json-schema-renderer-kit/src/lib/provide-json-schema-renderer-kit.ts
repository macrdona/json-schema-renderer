import { Provider } from '@angular/core';
import {
  CUSTOM_CONTENTS_TOKENS,
  CUSTOM_FORM_CONTROLS_TOKENS,
  CUSTOM_LAYOUTS_TOKENS,
  CUSTOM_VALIDATORS_TOKENS,
  CUSTOM_VIEW_CONTROLS_TOKENS,
  CustomContentToken,
  CustomFormControlToken,
  CustomLayoutToken,
  CustomViewControlToken,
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
import { KIT_VALIDATORS } from './validators';
import { ReadOnlyCard, ReadOnlyTable } from './view-controls';

const KIT_LAYOUTS: readonly CustomLayoutToken[] = [ColumnLayout, RowLayout];

const KIT_CONTENTS: readonly CustomContentToken[] = [
  Headings,
  Paragraph,
  BulletList,
  Banner,
  StatusIcon,
];

const KIT_FORM_CONTROLS: readonly CustomFormControlToken[] = [
  TextInput,
  Checkbox,
  RadioGroup,
  CheckboxGroup,
  Dropdown,
  EditableTable,
];

const KIT_VIEW_CONTROLS: readonly CustomViewControlToken[] = [ReadOnlyTable, ReadOnlyCard];

/**
 * Registers every kit layout, content, form control, view control and validator
 * against the core registry tokens. Spread the result into the application providers.
 */
export function provideJsonSchemaRendererKit(): Provider[] {
  return [
    ...KIT_LAYOUTS.map((component) => ({
      provide: CUSTOM_LAYOUTS_TOKENS,
      useValue: component,
      multi: true,
    })),
    ...KIT_CONTENTS.map((component) => ({
      provide: CUSTOM_CONTENTS_TOKENS,
      useValue: component,
      multi: true,
    })),
    ...KIT_FORM_CONTROLS.map((component) => ({
      provide: CUSTOM_FORM_CONTROLS_TOKENS,
      useValue: component,
      multi: true,
    })),
    ...KIT_VIEW_CONTROLS.map((component) => ({
      provide: CUSTOM_VIEW_CONTROLS_TOKENS,
      useValue: component,
      multi: true,
    })),
    ...KIT_VALIDATORS.map((validator) => ({
      provide: CUSTOM_VALIDATORS_TOKENS,
      useValue: validator,
      multi: true,
    })),
  ];
}
