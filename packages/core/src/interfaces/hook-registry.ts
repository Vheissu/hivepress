export type ActionHandler<T = unknown> = (payload: T) => void | Promise<void>;
export type FilterHandler<T = unknown> = (value: T, ...args: unknown[]) => T | Promise<T>;

export interface IHookRegistry {
  /**
   * Register an action hook handler.
   * Actions are fire-and-forget. Multiple handlers can be registered
   * for the same hook name and they all run.
   */
  addAction<T = unknown>(hookName: string, handler: ActionHandler<T>, priority?: number): void;

  /**
   * Remove a previously registered action handler.
   */
  removeAction(hookName: string, handler: ActionHandler): void;

  /**
   * Execute all handlers registered for the given action hook.
   */
  doAction<T = unknown>(hookName: string, payload: T): Promise<void>;

  /**
   * Register a filter hook handler.
   * Filters receive a value, can transform it, and must return it.
   * They run in priority order and each receives the output of the previous.
   */
  addFilter<T = unknown>(hookName: string, handler: FilterHandler<T>, priority?: number): void;

  /**
   * Remove a previously registered filter handler.
   */
  removeFilter(hookName: string, handler: FilterHandler): void;

  /**
   * Run a value through all registered filter handlers for the given hook.
   */
  applyFilters<T = unknown>(hookName: string, value: T, ...args: unknown[]): Promise<T>;
}
