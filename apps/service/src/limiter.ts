/**
 * Fixed one-minute windows held in memory. Memory is bounded: when too many
 * distinct keys arrive in one window, new ones are refused, so a flood of
 * addresses cannot grow the map without limit. Limits are per instance.
 */
export class WindowLimiter {
  private readonly counts = new Map<string, number>();
  private windowStart = 0;

  constructor(
    private readonly now: () => number = Date.now,
    private readonly windowMs = 60_000,
    private readonly maxKeys = 20_000,
  ) {}

  take(key: string, limit: number): boolean {
    const start = Math.floor(this.now() / this.windowMs) * this.windowMs;
    if (start !== this.windowStart) {
      this.windowStart = start;
      this.counts.clear();
    }
    const count = this.counts.get(key);
    if (count === undefined && this.counts.size >= this.maxKeys) return false;
    if ((count ?? 0) >= limit) return false;
    this.counts.set(key, (count ?? 0) + 1);
    return true;
  }
}
