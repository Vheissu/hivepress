import type { Constructable } from 'aurelia';

export interface IComponentRegistry {
  /**
   * Override a core component with a custom implementation.
   * The original component is still available via `getOriginal()`.
   */
  override(componentName: string, replacement: Constructable): void;

  /**
   * Wrap a core component. The wrapper receives the original component
   * as a dependency and can render it, extend it, or replace it.
   */
  wrap(componentName: string, wrapper: Constructable): void;

  /**
   * Get the original (non-overridden) component.
   */
  getOriginal(componentName: string): Constructable | undefined;

  /**
   * Get the currently active component (override or original).
   */
  resolve(componentName: string): Constructable;
}
