import { DI } from 'aurelia';
import type { IRouteRegistry, IRouteDefinition } from '../interfaces/route-registry.js';

export const IRouteRegistryImpl = DI.createInterface<IRouteRegistry>(
  'IRouteRegistry',
  x => x.singleton(RouteRegistry),
);

export class RouteRegistry implements IRouteRegistry {
  private routes = new Map<string, IRouteDefinition>();

  add(route: IRouteDefinition): void {
    if (this.routes.has(route.path)) {
      throw new Error(`Route "${route.path}" is already registered. Remove it first to replace.`);
    }
    this.routes.set(route.path, route);
  }

  remove(path: string): void {
    this.routes.delete(path);
  }

  getAll(): IRouteDefinition[] {
    return Array.from(this.routes.values());
  }
}
