/**
 * Everyone gets Pro for now (Ryan, 2026-12-11, GYM-94; GYM-278 #968 Leaderboard, GYM-279 #969 Stats).
 *
 * The Free plan is kept, not deleted (#936): its limits, locked cards, ads and Go Pro screen all stay in the code.
 * While this switch is on, every signed-in account reads as Pro, so no screen shows Go Pro or a locked card.
 * Turning it off brings Free back with no other change. Test builds can still show Free with ?plan=free.
 */
export const PRO_FOR_EVERYONE = true;

/** The plan the app treats an account as having: Pro while the switch is on, else the account's own plan. */
export function planFor(accountPlan: 'free' | 'pro'): 'free' | 'pro' {
  return PRO_FOR_EVERYONE ? 'pro' : accountPlan;
}
