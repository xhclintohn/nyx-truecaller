export class TtlCache<T> {
  private store = new Map<string, { value: T; expires: number }>();
  constructor(private ttlMs = 300000) {}
  get(key: string): T | undefined {
    const hit = this.store.get(key);
    if (!hit || hit.expires < Date.now()) {
      this.store.delete(key);
      return undefined;
    }
    return hit.value;
  }
  set(key: string, value: T): void {
    if (this.ttlMs > 0) this.store.set(key, { value, expires: Date.now() + this.ttlMs });
  }
  clear(): void {
    this.store.clear();
  }
  get size(): number {
    return this.store.size;
  }
}
