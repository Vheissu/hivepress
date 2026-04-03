import { DI, type Constructable } from 'aurelia';
import type { IComponentRegistry } from '../interfaces/component-registry.js';

export const IComponentRegistryImpl = DI.createInterface<IComponentRegistry>(
  'IComponentRegistry',
  x => x.singleton(ComponentRegistry),
);

export class ComponentRegistry implements IComponentRegistry {
  private originals = new Map<string, Constructable>();
  private overrides = new Map<string, Constructable>();
  private wrappers = new Map<string, Constructable>();

  override(componentName: string, replacement: Constructable): void {
    // Preserve the original if this is the first override
    if (!this.originals.has(componentName) && !this.overrides.has(componentName)) {
      // The original is not tracked here yet; it will be set when first registered
    }
    this.overrides.set(componentName, replacement);
  }

  wrap(componentName: string, wrapper: Constructable): void {
    this.wrappers.set(componentName, wrapper);
  }

  getOriginal(componentName: string): Constructable | undefined {
    return this.originals.get(componentName);
  }

  resolve(componentName: string): Constructable {
    // Wrappers take highest priority
    if (this.wrappers.has(componentName)) {
      return this.wrappers.get(componentName)!;
    }
    // Then overrides
    if (this.overrides.has(componentName)) {
      return this.overrides.get(componentName)!;
    }
    // Fall back to the original
    const original = this.originals.get(componentName);
    if (!original) {
      throw new Error(`Component "${componentName}" is not registered.`);
    }
    return original;
  }

  /**
   * Register an original component. Called by the core framework during bootstrap
   * to populate the registry with all default components.
   */
  registerOriginal(componentName: string, component: Constructable): void {
    this.originals.set(componentName, component);
  }
}
