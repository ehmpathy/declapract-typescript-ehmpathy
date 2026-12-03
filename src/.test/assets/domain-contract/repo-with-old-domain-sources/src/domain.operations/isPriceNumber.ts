import { isANumber } from 'simple-type-guards';

export const isPriceNumber = (input: { amount: unknown }): boolean =>
  isANumber(input.amount);
