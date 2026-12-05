// the prior practice copy, at the old path under src/.test/
export const useKeyrack = (input?: { env?: 'test' | 'prep' | 'prod' }): void => {
  if (input?.env !== 'test') process.env.ACCESS = input?.env;
};
