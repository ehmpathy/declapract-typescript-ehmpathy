import { useKeyrack } from './useKeyrack';

// a consumer-local test of the hand copy
test('useKeyrack is a function', () => {
  expect(typeof useKeyrack).toEqual('function');
});
