import {
  ElementType,
  FormDefinition,
  JsonSchemaType,
  TranslatableType,
  type TranslationObject,
} from '@macrdona/json-schema-renderer-core';
import {
  BannerVariant,
  DataSourceApi,
  LanguageCode,
  TextInputType,
  ValidationFormat,
} from '@macrdona/json-schema-renderer-kit';
import { registerAsyncSources } from './register-data-sources';

const localized = (english: string, spanish: string): TranslationObject => ({
  type: TranslatableType.TranslationObject,
  translation: {
    [LanguageCode.English]: english,
    [LanguageCode.Spanish]: spanish,
  },
});

const localizedChoice = (value: string, spanish: string) => ({
  value,
  label: localized(value, spanish),
});

const localizedTableColumn = (propertyId: string, english: string, spanish: string) => ({
  propertyId,
  label: localized(english, spanish),
});

const PlanChoice = {
  Starter: 'Starter',
  Growth: 'Growth',
  Enterprise: 'Enterprise',
} as const;

const TopicChoice = {
  Product: 'Product updates',
  Billing: 'Billing',
  Security: 'Security',
} as const;

const CountryChoice = {
  UnitedStates: 'United States',
  Canada: 'Canada',
  UnitedKingdom: 'United Kingdom',
} as const;

const StatusKindOption = {
  Success: 'success',
} as const;

const BulletListItem = {
  Review: 'Review your details',
  Confirm: 'Confirm the plan',
  AddItem: 'Add at least one line item',
} as const;

export const translationsFormDefinition: FormDefinition = {
  formDataSchema: {
    type: JsonSchemaType.Object,
    title: 'Translations',
    properties: {
      fullName: {
        type: JsonSchemaType.String,
        title: 'Full name',
        minLength: 2,
      },
      email: {
        type: JsonSchemaType.String,
        title: 'Email',
        format: ValidationFormat.Email,
      },
      age: {
        type: JsonSchemaType.Integer,
        title: 'Age',
        minimum: 18,
      },
      subscribe: { type: JsonSchemaType.Boolean, title: 'Subscribe' },
      plan: { type: JsonSchemaType.String, title: 'Plan' },
      topics: { type: JsonSchemaType.Array, items: { type: JsonSchemaType.String } },
      country: { type: JsonSchemaType.String, title: 'Country' },
      items: {
        type: JsonSchemaType.Array,
        items: {
          type: JsonSchemaType.Object,
          properties: {
            item: { type: JsonSchemaType.String, title: 'Item' },
            quantity: { type: JsonSchemaType.Integer, title: 'Qty', default: 1 },
          },
        },
      },
    },
    required: ['fullName', 'email', 'age'],
  },
  uiSchema: {
    elementType: ElementType.Layout,
    layoutSelector: 'column-layout',
    elements: [
      {
        elementType: ElementType.Content,
        contentSelector: 'headings',
        options: {
          level: 2,
          text: localized('Contact details', 'Datos de contacto'),
        },
      },
      {
        elementType: ElementType.Content,
        contentSelector: 'paragraph',
        options: {
          text: localized(
            'Switch the language to see labels, help text, and validator messages resolve from TranslationObject values.',
            'Cambie el idioma para ver cómo las etiquetas, los textos de ayuda y los mensajes de validación se resuelven desde TranslationObject.',
          ),
        },
      },
      {
        elementType: ElementType.Content,
        contentSelector: 'banner',
        options: {
          variant: BannerVariant.Info,
          title: localized('Translations demo', 'Demostración de traducciones'),
          message: localized(
            'Every kit layout, content, and form control is on this page.',
            'Todos los layouts, contenidos y controles de formulario del kit están en esta página.',
          ),
        },
      },
      {
        elementType: ElementType.Layout,
        layoutSelector: 'row-layout',
        elements: [
          {
            elementType: ElementType.Control,
            controlId: 'fullName',
            controlSelector: 'text-input',
            options: {
              label: localized('Full name', 'Nombre completo'),
              helpText: localized(
                'Required. At least 2 characters.',
                'Obligatorio. Al menos 2 caracteres.',
              ),
              placeholder: localized('Ada Lovelace', 'Ada Lovelace'),
            },
          },
          {
            elementType: ElementType.Control,
            controlId: 'email',
            controlSelector: 'text-input',
            options: {
              label: localized('Email', 'Correo electrónico'),
              type: TextInputType.Email,
              placeholder: localized('ada@example.com', 'ada@example.com'),
            },
          },
        ],
      },
      {
        elementType: ElementType.Control,
        controlId: 'age',
        controlSelector: 'text-input',
        options: {
          label: localized('Age', 'Edad'),
          type: TextInputType.Number,
          helpText: localized('Must be 18 or older.', 'Debe tener 18 años o más.'),
        },
      },
      {
        elementType: ElementType.Control,
        controlId: 'subscribe',
        controlSelector: 'checkbox',
        options: {
          label: localized('Email me product updates', 'Envíame actualizaciones del producto'),
        },
      },
      {
        elementType: ElementType.Layout,
        layoutSelector: 'row-layout',
        elements: [
          {
            elementType: ElementType.Control,
            controlId: 'plan',
            controlSelector: 'radio-group',
            options: {
              label: localized('Plan', 'Plan'),
            },
          },
          {
            elementType: ElementType.Control,
            controlId: 'topics',
            controlSelector: 'checkbox-group',
            options: {
              label: localized('Notify me about', 'Avísame sobre'),
            },
          },
        ],
      },
      {
        elementType: ElementType.Control,
        controlId: 'country',
        controlSelector: 'dropdown',
        options: {
          label: localized('Country', 'País'),
          placeholder: localized('Choose a country', 'Elija un país'),
        },
      },
      {
        elementType: ElementType.Control,
        controlId: 'items',
        controlSelector: 'editable-table',
        options: {
          caption: localized(
            'Add products or services for this account.',
            'Agregue productos o servicios para esta cuenta.',
          ),
          addRowLabel: localized('Add row', 'Agregar fila'),
          columns: [
            localizedTableColumn('item', 'Item', 'Artículo'),
            localizedTableColumn('quantity', 'Qty', 'Cant.'),
          ],
        },
      },
      {
        elementType: ElementType.Content,
        contentSelector: 'headings',
        options: {
          level: 3,
          text: localized('Before you submit', 'Antes de enviar'),
        },
      },
      {
        elementType: ElementType.Content,
        contentSelector: 'bullet-list',
        options: {
          items: [
            localized(BulletListItem.Review, 'Revise sus datos'),
            localized(BulletListItem.Confirm, 'Confirme el plan'),
            localized(BulletListItem.AddItem, 'Agregue al menos un elemento'),
          ],
        },
      },
      {
        elementType: ElementType.Content,
        contentSelector: 'status-icon',
        options: {
          kind: StatusKindOption.Success,
          message: localized(
            'Draft changes stay on this page only.',
            'Los cambios en borrador permanecen solo en esta página.',
          ),
        },
      },
    ],
  },
};

export function registerTranslationsDataSources(dataSourceApi: DataSourceApi): void {
  registerAsyncSources(dataSourceApi, {
    plan: new Map([
      [PlanChoice.Starter, localizedChoice(PlanChoice.Starter, 'Inicial').label],
      [PlanChoice.Growth, localizedChoice(PlanChoice.Growth, 'Crecimiento').label],
      [PlanChoice.Enterprise, localizedChoice(PlanChoice.Enterprise, 'Empresa').label],
    ]),
    topics: new Map([
      [
        TopicChoice.Product,
        localizedChoice(TopicChoice.Product, 'Actualizaciones del producto').label,
      ],
      [TopicChoice.Billing, localizedChoice(TopicChoice.Billing, 'Facturación').label],
      [TopicChoice.Security, localizedChoice(TopicChoice.Security, 'Seguridad').label],
    ]),
    country: new Map([
      [
        CountryChoice.UnitedStates,
        localizedChoice(CountryChoice.UnitedStates, 'Estados Unidos').label,
      ],
      [CountryChoice.Canada, localizedChoice(CountryChoice.Canada, 'Canadá').label],
      [
        CountryChoice.UnitedKingdom,
        localizedChoice(CountryChoice.UnitedKingdom, 'Reino Unido').label,
      ],
    ]),
  });
}

export const emptyTranslationsFormData: Record<string, unknown> = {};
