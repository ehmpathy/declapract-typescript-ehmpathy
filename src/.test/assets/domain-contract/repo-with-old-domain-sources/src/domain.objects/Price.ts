import { DomainValueObject } from 'domain-objects';

export interface Price {
  amount: number;
  currency: string;
}
export class Price extends DomainValueObject<Price> implements Price {}
