import { Provider } from '@angular/core';
import {
  CUSTOM_CONTENTS_TOKENS,
  CUSTOM_FORM_CONTROLS_TOKENS,
  CUSTOM_LAYOUTS_TOKENS,
  CUSTOM_VIEW_CONTROLS_TOKENS,
  type CustomContentToken,
  type CustomFormControlToken,
  type CustomLayoutToken,
  type CustomViewControlToken,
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
import { ReadOnlyCard, ReadOnlyTable } from './view-controls';

const DEMO_LAYOUTS: readonly CustomLayoutToken[] = [ColumnLayout, RowLayout];

const DEMO_CONTENTS: readonly CustomContentToken[] = [
  Headings,
  Paragraph,
  BulletList,
  Banner,
  StatusIcon,
];

const DEMO_FORM_CONTROLS: readonly CustomFormControlToken[] = [
  TextInput,
  Checkbox,
  RadioGroup,
  CheckboxGroup,
  Dropdown,
  EditableTable,
];

const DEMO_VIEW_CONTROLS: readonly CustomViewControlToken[] = [ReadOnlyTable, ReadOnlyCard];

/**
 * Registers the demo layouts, content, form controls, and view controls used by the end-to-end
 * application. Spread the result into the application providers alongside the kit validators.
 *
 * @returns the element providers
 */
export function provideDemoElements(): Provider[] {
  return [
    ...DEMO_LAYOUTS.map((component) => ({
      provide: CUSTOM_LAYOUTS_TOKENS,
      useValue: component,
      multi: true,
    })),
    ...DEMO_CONTENTS.map((component) => ({
      provide: CUSTOM_CONTENTS_TOKENS,
      useValue: component,
      multi: true,
    })),
    ...DEMO_FORM_CONTROLS.map((component) => ({
      provide: CUSTOM_FORM_CONTROLS_TOKENS,
      useValue: component,
      multi: true,
    })),
    ...DEMO_VIEW_CONTROLS.map((component) => ({
      provide: CUSTOM_VIEW_CONTROLS_TOKENS,
      useValue: component,
      multi: true,
    })),
  ];
}
