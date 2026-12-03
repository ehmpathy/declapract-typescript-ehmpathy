import { DomainValueObject } from 'domain-objects';
import { isPresent } from 'simple-type-guards';

export class PriceTag extends DomainValueObject<PriceTag> {}

export const asPriceTagLabel = (input: { amount: number | null }): string =>
  isPresent(input.amount) ? `${input.amount}` : '';
