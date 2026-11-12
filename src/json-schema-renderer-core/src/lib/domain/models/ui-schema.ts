export const ElementType = {
  Layout: 'layout',
  Control: 'control',
  Content: 'content',
} as const;

export type ElementType = (typeof ElementType)[keyof typeof ElementType];

export interface LayoutElement {
  elementType: typeof ElementType.Layout;
  layoutSelector: string;
  elements: UiSchema[];
  options?: Record<string, unknown>;
}

export interface ControlElement {
  elementType: typeof ElementType.Control;
  controlId: string;
  controlSelector: string;
  options?: Record<string, unknown>;
}

export interface ContentElement {
  elementType: typeof ElementType.Content;
  contentSelector: string;
  options?: Record<string, unknown>;
}

export type UiSchema = LayoutElement | ControlElement | ContentElement;
