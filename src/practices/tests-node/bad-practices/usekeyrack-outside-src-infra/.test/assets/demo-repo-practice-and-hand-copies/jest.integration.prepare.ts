import { useKeyrack } from './src/.test/useKeyrack';

// the prior practice prepare, which imports the copy under src/.test/
export default async (): Promise<void> => {
  useKeyrack({ env: 'test' });
};
