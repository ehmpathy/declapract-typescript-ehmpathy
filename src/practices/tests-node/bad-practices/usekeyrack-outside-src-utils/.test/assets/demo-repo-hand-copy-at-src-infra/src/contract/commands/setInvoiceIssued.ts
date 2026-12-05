import { useKeyrack } from '@src/infra/useKeyrack';

// an operator command that imports the hand copy by the legacy alias
if (require.main === module) {
  useKeyrack();
}
