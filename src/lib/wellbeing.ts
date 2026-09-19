export const WELLBEING_QUESTIONS = 5;
export const WELLBEING_MAX = 4;
/** At or above this total (out of 20), or any single answer at the top of the scale, we show support contacts. */
export const HIGH_TOTAL = 12;

export function wellbeingTotal(answers: number[]): number {
  return answers.reduce((sum, a) => sum + Math.max(0, Math.min(WELLBEING_MAX, a)), 0);
}

export function isHighStrain(answers: number[]): boolean {
  return wellbeingTotal(answers) >= HIGH_TOTAL || answers.some((a) => a >= WELLBEING_MAX);
}
