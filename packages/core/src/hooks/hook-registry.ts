import { DI } from 'aurelia';
import type { IHookRegistry, ActionHandler, FilterHandler } from '../interfaces/hook-registry.js';

interface HookEntry<T> {
  handler: T;
  priority: number;
}

export const IHookRegistryImpl = DI.createInterface<IHookRegistry>('IHookRegistry', x => x.singleton(HookRegistry));

export class HookRegistry implements IHookRegistry {
  private actions = new Map<string, HookEntry<ActionHandler>[]>();
  private filters = new Map<string, HookEntry<FilterHandler>[]>();

  addAction<T = unknown>(hookName: string, handler: ActionHandler<T>, priority = 10): void {
    if (!this.actions.has(hookName)) {
      this.actions.set(hookName, []);
    }
    this.actions.get(hookName)!.push({ handler: handler as ActionHandler, priority });
    this.actions.get(hookName)!.sort((a, b) => a.priority - b.priority);
  }

  removeAction(hookName: string, handler: ActionHandler): void {
    const entries = this.actions.get(hookName);
    if (!entries) return;
    const idx = entries.findIndex(e => e.handler === handler);
    if (idx !== -1) entries.splice(idx, 1);
  }

  async doAction<T = unknown>(hookName: string, payload: T): Promise<void> {
    const entries = this.actions.get(hookName);
    if (!entries) return;
    for (const entry of entries) {
      await entry.handler(payload);
    }
  }

  addFilter<T = unknown>(hookName: string, handler: FilterHandler<T>, priority = 10): void {
    if (!this.filters.has(hookName)) {
      this.filters.set(hookName, []);
    }
    this.filters.get(hookName)!.push({ handler: handler as FilterHandler, priority });
    this.filters.get(hookName)!.sort((a, b) => a.priority - b.priority);
  }

  removeFilter(hookName: string, handler: FilterHandler): void {
    const entries = this.filters.get(hookName);
    if (!entries) return;
    const idx = entries.findIndex(e => e.handler === handler);
    if (idx !== -1) entries.splice(idx, 1);
  }

  async applyFilters<T = unknown>(hookName: string, value: T, ...args: unknown[]): Promise<T> {
    const entries = this.filters.get(hookName);
    if (!entries) return value;
    let result = value;
    for (const entry of entries) {
      result = await entry.handler(result, ...args) as T;
    }
    return result;
  }
}
