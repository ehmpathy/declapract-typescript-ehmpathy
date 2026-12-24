import type { CURRENCY } from '..';

export interface Quote {
  uuid: string;
  currency: typeof CURRENCY;
}
