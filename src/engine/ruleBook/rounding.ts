/** `amount` to the nearest multiple of `step`, or the higher one when it's halfway between two. */
export const roundHalfUp = (amount: number, step: number) =>
  Math.round(stepsIn(amount, step)) * step;

/** `amount` down to a multiple of `step`. */
export const roundDown = (amount: number, step: number) =>
  Math.floor(stepsIn(amount, step)) * step;

/**
 * How many steps make `amount`, to 12 significant digits. Floating point can put an amount meant to be a whole or half
 * number of steps just under it.
 */
const stepsIn = (amount: number, step: number) =>
  Number((amount / step).toPrecision(12));
