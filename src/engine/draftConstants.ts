/**
 * Draft constants with no engine imports. They live here, not in `generate.ts`, for load order: `generate.ts`
 * (`createLeague`) and `offseason/draft.ts` import each other, and `draft.ts` reads `DRAFT_ROUNDS` at the top
 * level (`ROUNDS`). When the graph is entered from `generate.ts` that read ran before `generate.ts` had set its
 * constants and crashed the load. A leaf module is always initialized first.
 */
export const DRAFT_ROUNDS = 7;
/** Picks can be traded this many drafts ahead (current NFL rule; a config constant on purpose). */
export const MAX_FUTURE_DRAFT_YEARS = 3;
