import { bindable, resolve } from 'aurelia';
import { IHiveService, IAuthService } from '@hivepress/core';

export class HpTransferModal {
  private readonly hiveService: IHiveService = resolve(IHiveService);
  private readonly authService: IAuthService = resolve(IAuthService);

  @bindable() username: string = '';

  // ─── Form State ────────────────────────────────────────────────────────────
  recipient: string = '';
  amount: string = '';
  memo: string = '';
  currency: 'HIVE' | 'HBD' = 'HIVE';
  transferType: 'transfer' | 'savings' = 'transfer';

  isSubmitting: boolean = false;
  error: string = '';
  success: string = '';

  get isValid(): boolean {
    const amt = parseFloat(this.amount);
    return (
      this.recipient.trim().length > 0 &&
      !isNaN(amt) &&
      amt > 0
    );
  }

  get formattedAmount(): string {
    const amt = parseFloat(this.amount || '0');
    return `${amt.toFixed(3)} ${this.currency}`;
  }

  async submit(): Promise<void> {
    if (!this.isValid || this.isSubmitting) return;

    this.isSubmitting = true;
    this.error = '';
    this.success = '';

    try {
      const from = this.username;
      const to = this.recipient.trim().toLowerCase().replace('@', '');
      const formattedAmount = this.formattedAmount;

      if (this.transferType === 'savings') {
        await this.hiveService.broadcastTransferToSavings(from, to, formattedAmount, this.memo);
      } else {
        await this.hiveService.broadcastTransfer(from, to, formattedAmount, this.memo);
      }

      this.success = `Successfully transferred ${formattedAmount} to @${to}`;
      this.recipient = '';
      this.amount = '';
      this.memo = '';
    } catch (err) {
      this.error = err instanceof Error ? err.message : 'Transfer failed. Please try again.';
    } finally {
      this.isSubmitting = false;
    }
  }

  close(): void {
    // Dispatched via the close.trigger binding from the parent
    const event = new CustomEvent('close', { bubbles: true });
    document.dispatchEvent(event);
  }
}
