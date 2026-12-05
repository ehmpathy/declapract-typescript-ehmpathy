import { useKeyrack } from '@/src/utils/useKeyrack';

// an operator command that sources creds before it runs
if (require.main === module) {
  useKeyrack();
}
