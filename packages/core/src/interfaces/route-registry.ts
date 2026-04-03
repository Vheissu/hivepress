import type { Constructable } from 'aurelia';

export interface IRouteDefinition {
  /** URL path segment for this route */
  path: string;
  /** The Aurelia component to render for this route */
  component: Constructable;
  /** Page title */
  title?: string;
  /** Whether this route should appear in navigation */
  nav?: boolean;
  /** Arbitrary metadata attached to this route */
  settings?: Record<string, unknown>;
}

export interface IRouteRegistry {
  /** Add a route definition */
  add(route: IRouteDefinition): void;
  /** Remove a route by its path */
  remove(path: string): void;
  /** Get all registered route definitions */
  getAll(): IRouteDefinition[];
}
