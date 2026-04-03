import { bindable, resolve } from 'aurelia';
import { IHiveService, IAuthService } from '@hivepress/core';

export class HpDelegationModal {
  private readonly hiveService: IHiveService = resolve(IHiveService);
  private readonly authService: IAuthService = resolve(IAuthService);

  @bindable() username: string = '';

  // ─── Form State ────────────────────────────────────────────────────────────
  delegatee: string = '';
  amount: string = '';
  isSubmitting: boolean = false;
  error: string = '';
  success: string = '';

  get isValid(): boolean {
    const amt = parseFloat(this.amount);
    return (
      this.delegatee.trim().length > 0 &&
      !isNaN(amt) &&
      amt >= 0
    );
  }

  get formattedAmount(): string {
    const amt = parseFloat(this.amount || '0');
    return `${amt.toFixed(6)} VESTS`;
  }

  get isUndelegating(): boolean {
    const amt = parseFloat(this.amount || '0');
    return amt === 0 && this.delegatee.trim().length > 0;
  }

  async submit(): Promise<void> {
    if (!this.isValid || this.isSubmitting) return;

    this.isSubmitting = true;
    this.error = '';
    this.success = '';

    try {
      const to = this.delegatee.trim().toLowerCase().replace('@', '');
      const vestingShares = this.formattedAmount;

      await this.hiveService.broadcastDelegateVestingShares(
        this.username,
        to,
        vestingShares,
      );

      if (this.isUndelegating) {
        this.success = `Successfully removed delegation to @${to}`;
      } else {
        this.success = `Successfully delegated ${vestingShares} to @${to}`;
      }

      this.delegatee = '';
      this.amount = '';
    } catch (err) {
      this.error = err instanceof Error ? err.message : 'Delegation failed. Please try again.';
    } finally {
      this.isSubmitting = false;
    }
  }

  close(): void {
    const event = new CustomEvent('close', { bubbles: true });
    document.dispatchEvent(event);
  }
}
