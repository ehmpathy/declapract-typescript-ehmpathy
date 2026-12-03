/**
 * .what = whether a package.json's own signals let the practice write the closed value, `"private": true`
 * .why  = a blind `"private": true` made public packages private (#814, #817): `npm publish` refuses a
 *         private package. and a practice never writes `"private": false`: public is the owner's own
 *         opt-in, never an inference (rule.forbid.fail-open-publicity). so the practice writes only
 *         the closed value, and only where no sign says the package publishes
 * .note = a service signal (the `cicd-service` practice in play) means `true`, unless a public sign
 *         reads too: `publishConfig.access === 'public'`, or the `cicd-package` practice. with a public
 *         sign, or no signal, the answer is the owner's, so this returns null and the practice flags it
 */
export const getOnePackagePrivacySignal = (
  input: { pkg: Record<string, any> },
  context?: { projectPractices?: string[] },
): { private: true } | null => {
  const practices = context?.projectPractices ?? [];
  const isPublicSign =
    input.pkg.publishConfig?.access === 'public' ||
    practices.includes('cicd-package');
  if (isPublicSign) return null;
  if (practices.includes('cicd-service')) return { private: true };
  return null;
};
