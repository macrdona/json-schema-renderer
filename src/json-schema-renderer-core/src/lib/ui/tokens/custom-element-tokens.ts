import { InjectionToken, Type } from '@angular/core';
import { AbstractCustomContent } from '../components/abstract/abstract-custom-content';
import { AbstractCustomFormControl } from '../components/abstract/abstract-custom-form-control';
import { AbstractCustomLayout } from '../components/abstract/abstract-custom-layout';
import { AbstractCustomViewControl } from '../components/abstract/abstract-custom-view-control';

export type CustomLayoutToken = Type<AbstractCustomLayout> & {
  readonly layoutSelector: string;
};

export type CustomContentToken = Type<AbstractCustomContent> & {
  readonly contentSelector: string;
};

export type CustomFormControlToken = Type<AbstractCustomFormControl> & {
  readonly controlSelector: string;
};

export type CustomViewControlToken = Type<AbstractCustomViewControl> & {
  readonly controlSelector: string;
};

export const CUSTOM_LAYOUTS_TOKENS = new InjectionToken<CustomLayoutToken>('CUSTOM_LAYOUTS_TOKENS');

export const CUSTOM_CONTENTS_TOKENS = new InjectionToken<CustomContentToken>(
  'CUSTOM_CONTENTS_TOKENS',
);

export const CUSTOM_FORM_CONTROLS_TOKENS = new InjectionToken<CustomFormControlToken>(
  'CUSTOM_FORM_CONTROLS_TOKENS',
);

export const CUSTOM_VIEW_CONTROLS_TOKENS = new InjectionToken<CustomViewControlToken>(
  'CUSTOM_VIEW_CONTROLS_TOKENS',
);
