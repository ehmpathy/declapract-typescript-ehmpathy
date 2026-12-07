import { keyrack } from 'rhachet/keyrack';

// a hand copy at the practice path, which defaults a bare call to prep
export const useKeyrack = (input?: {
  env?: 'test' | 'prep' | 'prod';
  owner?: string;
}): void => {
  const env = input?.env ?? ((process.env.ACCESS ?? 'prep') as 'test' | 'prep' | 'prod');
  keyrack.source({ env, owner: input?.owner ?? 'ehmpath', mode: 'lenient' });
  process.env.ACCESS = env;
};
