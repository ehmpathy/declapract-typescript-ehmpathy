import { useKeyrack } from '../../infra/useKeyrack';

// an operator command that imports the hand copy by a relative path
if (require.main === module) {
  useKeyrack();
}
