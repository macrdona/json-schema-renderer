export const ConditionOperator = {
  Eq: 'eq',
  Ne: 'ne',
  Gt: 'gt',
  Gte: 'gte',
  Lt: 'lt',
  Lte: 'lte',
  Rgx: 'rgx',
  In: 'in',
  Nin: 'nin',
} as const;

export type ConditionOperator = (typeof ConditionOperator)[keyof typeof ConditionOperator];
