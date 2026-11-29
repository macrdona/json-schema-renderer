import {
  ElementType,
  FormDefinition,
  JsonSchemaType,
  type ControlElement,
  type LayoutElement,
} from '@macrdona/json-schema-renderer-core';
import { localized } from './localized';

const SectionCount = 12;
const FieldsPerSection = 6;

const fieldControl = (controlId: string, label: string): ControlElement => ({
  elementType: ElementType.Control,
  controlId,
  controlSelector: 'text-input',
  options: { label: localized(label) },
});

const properties: Record<string, { type: typeof JsonSchemaType.String; title: string }> = {};
const sections: LayoutElement[] = [];

for (let sectionIndex = 0; sectionIndex < SectionCount; sectionIndex++) {
  const sectionNumber = sectionIndex + 1;
  const rowFields: ControlElement[] = [];

  for (let fieldIndex = 0; fieldIndex < FieldsPerSection; fieldIndex++) {
    const fieldNumber = fieldIndex + 1;
    const controlId = `section${sectionNumber}Field${fieldNumber}`;
    const label = `Section ${sectionNumber} field ${fieldNumber}`;
    properties[controlId] = { type: JsonSchemaType.String, title: label };
    rowFields.push(fieldControl(controlId, label));
  }

  sections.push({
    elementType: ElementType.Layout,
    layoutSelector: 'column-layout',
    elements: [
      {
        elementType: ElementType.Content,
        contentSelector: 'headings',
        options: {
          level: 3,
          text: localized(`Section ${sectionNumber}`),
        },
      },
      {
        elementType: ElementType.Layout,
        layoutSelector: 'row-layout',
        elements: rowFields.slice(0, 3),
      },
      {
        elementType: ElementType.Layout,
        layoutSelector: 'row-layout',
        elements: rowFields.slice(3),
      },
    ],
  });
}

export const longFormDefinition: FormDefinition = {
  formDataSchema: {
    type: JsonSchemaType.Object,
    title: 'Long form',
    properties,
  },
  uiSchema: {
    elementType: ElementType.Layout,
    layoutSelector: 'column-layout',
    elements: [
      {
        elementType: ElementType.Content,
        contentSelector: 'headings',
        options: { level: 2, text: localized('Long form') },
      },
      {
        elementType: ElementType.Content,
        contentSelector: 'paragraph',
        options: {
          text: localized(
            'A long nested form used to measure render time and memory for complex layouts.',
          ),
        },
      },
      ...sections,
    ],
  },
};

export const emptyLongFormData: Record<string, unknown> | null = null;

export const filledLongFormData: Record<string, unknown> = Object.fromEntries(
  Object.keys(properties).map((controlId, index) => [controlId, `Value ${index + 1}`]),
);
