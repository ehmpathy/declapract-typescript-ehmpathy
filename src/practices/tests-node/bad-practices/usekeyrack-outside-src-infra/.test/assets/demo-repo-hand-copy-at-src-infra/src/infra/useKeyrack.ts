import { keyrack } from 'rhachet/keyrack';

// a hand copy outside the practice path
export const useKeyrack = (input?: { env?: 'test' | 'prep' | 'prod' }): void => {
  const env = input?.env ?? ((process.env.ACCESS ?? 'test') as 'test' | 'prep' | 'prod');
  keyrack.source({ env, owner: 'ehmpath', mode: 'lenient' });
};
