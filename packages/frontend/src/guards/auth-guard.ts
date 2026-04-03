import { IRouter, type IRouteViewModel, type Params, type RouteNode } from '@aurelia/router';
import { resolve } from 'aurelia';
import { AuthService } from '../services/auth.service';

export class AuthGuard {
  private readonly auth: AuthService = resolve(AuthService);
  private readonly router: IRouter = resolve(IRouter);

  canLoad(): boolean {
    if (this.auth.isAuthenticated) {
      return true;
    }
    this.router.load('/login');
    return false;
  }
}
