import { resolve } from 'aurelia';
import { IRouter } from '@aurelia/router';
import { AuthService } from '../services/auth.service';

export class LoginPage {
  private readonly authService: AuthService = resolve(AuthService);
  private readonly router: IRouter = resolve(IRouter);

  username: string = '';
  selectedProvider: string = 'keychain';
  errorMessage: string = '';
  isLoading: boolean = false;

  get hasKeychain(): boolean {
    return this.authService.hasKeychain;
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
      let success = false;
      switch (this.selectedProvider) {
        case 'keychain':
          success = await this.authService.loginWithKeychain(this.username);
          break;
        case 'hivesigner':
          success = await this.authService.loginWithHiveSigner(this.username);
          break;
        case 'hiveauth':
          success = await this.authService.loginWithHiveAuth(this.username);
          break;
      }

      if (success) {
        this.router.load('/');
      }
    } catch (error: any) {
      this.errorMessage = error.message || 'Login failed. Please try again.';
    } finally {
      this.isLoading = false;
    }
  }
}

export default LoginPage;
