import { isPresent } from 'simple-type-guards';

export const isPriceSet = (input: { amount: number | null }): boolean =>
  isPresent(input.amount);
