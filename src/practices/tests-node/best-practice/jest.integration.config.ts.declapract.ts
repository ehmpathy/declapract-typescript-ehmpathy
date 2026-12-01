import type { FileCheckFunction, FileFixFunction } from 'declapract';

import {
  checkJestIntegrationConfig,
  fixJestIntegrationConfig,
} from '../../../utils/checkJestIntegrationConfig';

/**
 * .what = the integration config equals the template, and a repo's own globalSetup is never dropped
 * .why  = the template sets `globalSetup: './jest.integration.prepare.ts'`, so an apply replaced a
 *         repo's own setup file in silence (#821). the check refuses it and names the file; the fix
 *         leaves the file as found, so the plan is manual until the repo wires its setup into the
 *         prepare file.
 */
export const check: FileCheckFunction = checkJestIntegrationConfig;
export const fix: FileFixFunction = fixJestIntegrationConfig;
