import { TranslatableType, type TranslationObject } from '@macrdona/json-schema-renderer-core';
import { LanguageCode } from '@macrdona/json-schema-renderer-kit';

const SpanishByEnglish: Readonly<Record<string, string>> = {
  'Account overview': 'Resumen de la cuenta',
  'Account ID': 'ID de cuenta',
  'Account intake': 'Alta de cuenta',
  'Account number': 'Número de cuenta',
  'Account number details': 'Detalles del número de cuenta',
  'Add a shipping address': 'Agregar una dirección de envío',
  'Add at least one line item': 'Agregue al menos un elemento',
  'Add delivery notes': 'Agregar notas de entrega',
  'Add products or services for this account.': 'Agregue productos o servicios para esta cuenta.',
  'Add row': 'Agregar fila',
  Acme: 'Acme',
  Age: 'Edad',
  'Async child. Hidden until a country is selected.':
    'Hijo asíncrono. Oculto hasta que se seleccione un país.',
  'Async checkbox group': 'Grupo de casillas asíncrono',
  'Async parent. Changing it reloads region options.':
    'Padre asíncrono. Al cambiarlo se recargan las opciones de región.',
  Async: 'Asíncrono',
  'Before you submit': 'Antes de enviar',
  Billing: 'Facturación',
  'Billing address': 'Dirección de facturación',
  California: 'California',
  Canada: 'Canadá',
  'Changing country reloads region options and clears region.':
    'Al cambiar el país se recargan las opciones de región y se limpia la región.',
  'Checkbox group loaded from an async data source.':
    'Grupo de casillas cargado desde una fuente de datos asíncrona.',
  'Choose a country': 'Elija un país',
  Closed: 'Cerrado',
  'Confirm the plan': 'Confirme el plan',
  'Confirmation code': 'Código de confirmación',
  'Contact details': 'Datos de contacto',
  'Content hides with the layout': 'El contenido se oculta con el layout',
  'Copied from preferred name when the checkbox is checked.':
    'Se copia del nombre preferido cuando la casilla está marcada.',
  Country: 'País',
  'Current line items': 'Elementos actuales',
  'Delivery notes': 'Notas de entrega',
  'Demo form': 'Formulario de demostración',
  'Demo view': 'Vista de demostración',
  Department: 'Departamento',
  'Dependent dropdowns': 'Listas dependientes',
  'Disable a control': 'Deshabilitar un control',
  'Display name': 'Nombre para mostrar',
  'Draft changes stay on this page only.':
    'Los cambios en borrador permanecen solo en esta página.',
  'Editable line items for this order.': 'Elementos editables de este pedido.',
  'Editable table columns: string, integer, decimal number, select, and boolean.':
    'Columnas de tabla editable: texto, entero, decimal, selección y booleano.',
  Email: 'Correo electrónico',
  'Email address': 'Correo electrónico',
  'Email me product updates': 'Envíame actualizaciones del producto',
  'Enabled for part time; cleared and disabled otherwise.':
    'Habilitado para tiempo parcial; se limpia y deshabilita en otro caso.',
  Employment: 'Empleo',
  'Employment and naming': 'Empleo y nombre',
  'Employment type': 'Tipo de empleo',
  Engineering: 'Ingeniería',
  Enterprise: 'Empresa',
  Enum: 'Enum',
  'Every kit layout, content, and form control is on this page.':
    'Todos los layouts, contenidos y controles de formulario del kit están en esta página.',
  'Exercises required, type, string, number, format, enum, const, array, and editable table columns (string, integer, number, select, boolean).':
    'Ejercita required, type, string, number, format, enum, const, array y columnas de tabla editable.',
  'Exercises setValue, clearValue, copyValue, disableControl, and enableControl. Prefer hidden and disabled element changes to disable a control.':
    'Ejercita setValue, clearValue, copyValue, disableControl y enableControl. Prefiera cambios de elemento hidden y disabled para deshabilitar un control.',
  'First name': 'Nombre',
  'Full name': 'Nombre completo',
  'Full time': 'Tiempo completo',
  Globex: 'Globex',
  Growth: 'Crecimiento',
  'Hide a control': 'Ocultar un control',
  'Hide a nested layout': 'Ocultar un layout anidado',
  'Hidden on its own when delivery notes are unchecked.':
    'Se oculta por sí solo cuando las notas de entrega no están marcadas.',
  'Hidden until a country is selected.': 'Oculto hasta que se seleccione un país.',
  'Hidden until a region is selected.': 'Oculto hasta que se seleccione una región.',
  'Hours per week': 'Horas por semana',
  'I accept the terms': 'Acepto los términos',
  'I have a nickname': 'Tengo un apodo',
  'I have an account number': 'Tengo un número de cuenta',
  'In progress': 'En progreso',
  Inicial: 'Inicial',
  Initech: 'Initech',
  'Integer from 18 to 65.': 'Entero de 18 a 65.',
  'International phone': 'Teléfono internacional',
  Item: 'Artículo',
  'Job title': 'Cargo',
  'Kit validators': 'Validadores del kit',
  'Last name': 'Apellido',
  'Line items': 'Elementos',
  'Performance form 1': 'Formulario de rendimiento 1',
  'Performance form 2': 'Formulario de rendimiento 2',
  'A long nested form that exercises every kit form control and validator, used to measure render time and memory.':
    'Un formulario anidado largo que ejercita cada control de formulario y validador del kit, usado para medir el tiempo de renderizado y la memoria.',
  'Loaded from enum and enumNames.': 'Cargado desde enum y enumNames.',
  'Loaded once from an async data source.': 'Cargado una vez desde una fuente de datos asíncrona.',
  Locality: 'Localidad',
  'Lock account number': 'Bloquear número de cuenta',
  'Must be 18 or older.': 'Debe tener 18 años o más.',
  'Must equal CONFIRM.': 'Debe ser igual a CONFIRM.',
  'Multi child. Hidden until a country is selected.':
    'Hijo multi. Oculto hasta que se seleccione un país.',
  Multi: 'Multi',
  'Multiple of 5 between 0 and 100 (exclusive).': 'Múltiplo de 5 entre 0 y 100 (exclusivo).',
  'A nested layout that exercises every kit edit control.':
    'Un layout anidado que ejercita cada control de edición del kit.',
  'A nested layout that exercises every kit view control, content, and layout.':
    'Un layout anidado que ejercita cada control de vista, contenido y layout del kit.',
  'Use this page to inspect empty or filled read-only values.':
    'Use esta página para inspeccionar valores de solo lectura vacíos o completos.',
  'Hidden and disabled view controls': 'Controles de vista ocultos y deshabilitados',
  Nickname: 'Apodo',
  'Nickname details': 'Detalles del apodo',
  'Notification preferences shown as a field card.':
    'Preferencias de notificación mostradas como una tarjeta de campos.',
  'Notify me about': 'Avísame sobre',
  Ontario: 'Ontario',
  Open: 'Abierto',
  Organization: 'Organización',
  'Optional role': 'Cargo opcional',
  Owner: 'Titular',
  'Part time': 'Tiempo parcial',
  Personal: 'Personal',
  'Personal details': 'Datos personales',
  Phone: 'Teléfono',
  Plan: 'Plan',
  'Postal code': 'Código postal',
  'Preferred channel': 'Canal preferido',
  'Preferred name': 'Nombre preferido',
  Preferences: 'Preferencias',
  Price: 'Precio',
  'Product updates': 'Actualizaciones del producto',
  Profile: 'Perfil',
  Qty: 'Cant.',
  'Radio group using the same enum source.': 'Grupo de radio usando la misma fuente enum.',
  Region: 'Región',
  'Region and locality': 'Región y localidad',
  'Required. 3-12 lowercase letters, numbers, or underscores.':
    'Obligatorio. 3-12 letras minúsculas, números o guiones bajos.',
  'Required. At least 2 characters.': 'Obligatorio. Al menos 2 caracteres.',
  'Review your details': 'Revise sus datos',
  Sales: 'Ventas',
  Score: 'Puntuación',
  Security: 'Seguridad',
  'Select exactly two unique topics.': 'Seleccione exactamente dos temas únicos.',
  'Send a weekly digest': 'Enviar un resumen semanal',
  'Set to "ready" on init via setValue.': 'Se establece en "ready" al iniciar con setValue.',
  'Ship to country': 'País de envío',
  'Shipping address': 'Dirección de envío',
  'Shipping city': 'Ciudad de envío',
  'Shipping content hides with this layout': 'El contenido de envío se oculta con este layout',
  Starter: 'Inicial',
  Status: 'Estado',
  'Street address': 'Dirección',
  Supplier: 'Proveedor',
  Support: 'Soporte',
  Taxable: 'Gravable',
  Topics: 'Temas',
  'United Kingdom': 'Reino Unido',
  'United States': 'Estados Unidos',
  'US phone': 'Teléfono de EE. UU.',
  Username: 'Usuario',
  'Use preferred name': 'Usar nombre preferido',
  'Use this page to inspect empty or filled values.':
    'Use esta página para inspeccionar valores vacíos o completos.',
  Website: 'Sitio web',
  'We only use it to send receipts.': 'Solo lo usamos para enviar recibos.',
  'Weekly digest': 'Resumen semanal',
};

export function localized(english: string, spanish?: string): TranslationObject {
  return {
    type: TranslatableType.TranslationObject,
    translation: {
      [LanguageCode.English]: english,
      [LanguageCode.Spanish]: spanish ?? SpanishByEnglish[english] ?? english,
    },
  };
}

export function localizedChoice(
  value: string,
  spanish?: string,
): {
  value: string;
  label: TranslationObject;
} {
  return { value, label: localized(value, spanish) };
}

export function localizedTableColumn(
  propertyId: string,
  english: string,
  spanish?: string,
): { propertyId: string; label: TranslationObject } {
  return { propertyId, label: localized(english, spanish) };
}
