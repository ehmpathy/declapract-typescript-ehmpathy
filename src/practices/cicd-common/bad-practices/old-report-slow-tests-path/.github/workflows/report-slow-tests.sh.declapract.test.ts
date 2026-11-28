import { FileCheckType } from 'declapract';

import { check, fix } from './report-slow-tests.sh.declapract';

describe('old-report-slow-tests-path report-slow-tests.sh', () => {
  it('should flag the old copy whenever it is present', () => {
    expect(check).toEqual(FileCheckType.EXISTS);
  });

  it('should return null contents to delete the old copy', async () => {
    const result = await fix('#!/usr/bin/env bash\n# the old report', {} as any);
    expect(result.contents).toBeNull();
  });
});
