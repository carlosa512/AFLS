/** Runs a long sim that hands back between its parts (`regularSeasonWeeks`, `offseasonSteps`) straight through. */
export function runThrough(parts: Iterator<void>): void {
  while (!parts.next().done);
}
