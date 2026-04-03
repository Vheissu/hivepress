import { bindable, resolve } from 'aurelia';
import { AuthService } from '../services/auth.service';

export class HpLoginModal {
  @bindable isOpen: boolean = false;

  private readonly auth: AuthService = resolve(AuthService);

  username: string = '';
  selectedProvider: string = 'keychain';
  errorMessage: string = '';
  isLoading: boolean = false;

  get hasKeychain(): boolean {
    return this.auth.hasKeychain;
  }

  selectProvider(provider: string): void {
    this.selectedProvider = provider;
    this.errorMessage = '';
  }

  async login(): Promise<void> {
    if (!this.username.trim()) {
      this.errorMessage = 'Please enter your Hive username';
      return;
    }

    this.isLoading = true;
    this.errorMessage = '';

    try {
      switch (this.selectedProvider) {
        case 'keychain':
          await this.auth.loginWithKeychain(this.username);
          break;
        case 'hivesigner':
          await this.auth.loginWithHiveSigner(this.username);
          break;
        case 'hiveauth':
          await this.auth.loginWithHiveAuth(this.username);
          break;
      }
      this.isOpen = false;
    } catch (error: any) {
      this.errorMessage = error.message || 'Login failed. Please try again.';
    } finally {
      this.isLoading = false;
    }
  }

  close(): void {
    this.isOpen = false;
    this.errorMessage = '';
  }
}
