export const TextInputType = {
  Text: 'text',
  Number: 'number',
  Email: 'email',
  Tel: 'tel',
  Url: 'url',
} as const;

export type TextInputType = (typeof TextInputType)[keyof typeof TextInputType];

export const TEXT_INPUT_TYPES = Object.values(TextInputType);
