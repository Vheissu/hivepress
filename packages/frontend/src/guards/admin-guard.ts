import { IRouter } from '@aurelia/router';
import { resolve } from 'aurelia';
import { AuthService } from '../services/auth.service';

export class AdminGuard {
  private readonly auth: AuthService = resolve(AuthService);
  private readonly router: IRouter = resolve(IRouter);

  canLoad(): boolean {
    if (this.auth.isAuthenticated && this.auth.currentUser) {
      // Admin check logic would go here - checking against a list of admin users
      return true;
    }
    this.router.load('/login');
    return false;
  }
}
