/**
 * .what = whether a step opens the vpc tunnel: it runs the tunnel skill and is not the close
 * .why  = a tunnel job is found by the command it runs, never by a step name; a close with no open is
 *         not a tunnel site
 */
export const isTunnelStep = (input: {
  step: Record<string, unknown>;
}): boolean =>
  typeof input.step.run === 'string' &&
  input.step.run.includes('use.vpc.tunnel') &&
  !input.step.run.includes('--close');
