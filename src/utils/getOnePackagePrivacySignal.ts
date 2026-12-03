/**
 * .what = the privacy a package.json's own signals call for, or null where no signal reads
 * .why  = a blind `"private": true` made public packages private (#814, #817): `npm publish`
 *         refuses a private package, and provision-github flips a public repo private. so the
 *         value is read from a signal, never guessed
 * .note = public signals: `publishConfig.access === 'public'`, or the `cicd-package` practice in play.
 *         a service signal: the `cicd-service` practice in play (a service fails closed, to private).
 *         a public signal outranks a service signal; with neither, the answer is unknowable
 */
export const getOnePackagePrivacySignal = (
  input: { pkg: Record<string, any> },
  context?: { projectPractices?: string[] },
): { private: boolean } | null => {
  const practices = context?.projectPractices ?? [];
  if (input.pkg.publishConfig?.access === 'public') return { private: false };
  if (practices.includes('cicd-package')) return { private: false };
  if (practices.includes('cicd-service')) return { private: true };
  return null;
};
