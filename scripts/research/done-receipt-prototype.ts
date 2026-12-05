export interface DoneReceipt {
  action: string;
  bindings: Record<string, string>;
  outcome: 'success';
  sequence: number;
}

export class DoneReceiptPrototype {
  private readonly receipts = new Map<string, DoneReceipt>();

  static key(action: string, bindings: Record<string, string>): string {
    return JSON.stringify([action, Object.entries(bindings).sort(([a], [b]) => a < b ? -1 : a > b ? 1 : 0)]);
  }

  commit(action: string, bindings: Record<string, string>, outcome: 'success' | 'failure', sequence: number): DoneReceipt | undefined {
    if (outcome !== 'success') { return undefined; }
    const receipt = { action, bindings: { ...bindings }, outcome: 'success' as const, sequence };
    this.receipts.set(DoneReceiptPrototype.key(action, bindings), receipt);
    return receipt;
  }

  done(action: string, bindings: Record<string, string>): boolean {
    return this.receipts.has(DoneReceiptPrototype.key(action, bindings));
  }

  save(): DoneReceipt[] { return [...this.receipts.values()].map(r => ({ ...r, bindings: { ...r.bindings } })); }

  restore(receipts: readonly DoneReceipt[]): DoneReceiptPrototype {
    const restored = new DoneReceiptPrototype();
    for (const receipt of receipts) {
      if (receipt.outcome !== 'success') { continue; }
      restored.receipts.set(DoneReceiptPrototype.key(receipt.action, receipt.bindings),
        { ...receipt, bindings: { ...receipt.bindings } });
    }
    return restored;
  }
}
