import { DI, type IContainer } from 'aurelia';
import { IRouter } from '@aurelia/router';
import type { IHivePressPlugin, IPluginContext, IPluginManifest } from '../interfaces/plugin.js';
import type { IHookRegistry } from '../interfaces/hook-registry.js';
import type { IWidgetRegistry } from '../interfaces/widget.js';
import type { IRouteRegistry } from '../interfaces/route-registry.js';
import type { IMenuRegistry } from '../interfaces/menu-registry.js';
import type { ISettingsRegistry } from '../interfaces/settings-registry.js';
import type { IComponentRegistry } from '../interfaces/component-registry.js';
import { IHookRegistryImpl } from '../hooks/hook-registry.js';
import { IWidgetRegistryImpl } from './widget-registry.js';
import { IRouteRegistryImpl } from './route-registry.js';
import { IMenuRegistryImpl } from './menu-registry.js';
import { ISettingsRegistryImpl } from './settings-registry.js';
import { IComponentRegistryImpl } from './component-registry.js';

export interface IPluginManager {
  /** Register a plugin with the manager */
  register(plugin: IHivePressPlugin): void;
  /** Get all registered plugin manifests */
  getRegistered(): IPluginManifest[];
  /** Get all enabled plugin IDs */
  getEnabled(): string[];
  /** Enable a plugin by its ID */
  enable(pluginId: string): void;
  /** Disable a plugin by its ID */
  disable(pluginId: string): void;
  /** Check if a plugin is enabled */
  isEnabled(pluginId: string): boolean;
  /** Register all enabled plugins with the DI container */
  registerAll(container: IContainer): void;
  /** Activate all enabled plugins in dependency order */
  activateAll(context: IPluginContext): Promise<void>;
  /** Deactivate all enabled plugins */
  deactivateAll(context: IPluginContext): Promise<void>;
  /** Get a plugin instance by its ID */
  getPlugin(pluginId: string): IHivePressPlugin | undefined;
  /** Build the plugin context from the container */
  buildContext(container: IContainer): IPluginContext;
}

export const IPluginManagerToken = DI.createInterface<IPluginManager>(
  'IPluginManager',
  x => x.singleton(PluginManager),
);

export class PluginManager implements IPluginManager {
  private plugins = new Map<string, IHivePressPlugin>();
  private enabledIds = new Set<string>();

  register(plugin: IHivePressPlugin): void {
    const { id } = plugin.manifest;
    if (this.plugins.has(id)) {
      throw new Error(`Plugin "${id}" is already registered.`);
    }
    this.plugins.set(id, plugin);
  }

  getRegistered(): IPluginManifest[] {
    return Array.from(this.plugins.values()).map(p => p.manifest);
  }

  getEnabled(): string[] {
    return Array.from(this.enabledIds);
  }

  enable(pluginId: string): void {
    if (!this.plugins.has(pluginId)) {
      throw new Error(`Plugin "${pluginId}" is not registered.`);
    }
    this.enabledIds.add(pluginId);
  }

  disable(pluginId: string): void {
    this.enabledIds.delete(pluginId);
  }

  isEnabled(pluginId: string): boolean {
    return this.enabledIds.has(pluginId);
  }

  getPlugin(pluginId: string): IHivePressPlugin | undefined {
    return this.plugins.get(pluginId);
  }

  /**
   * Call register() on all enabled plugins, passing the DI container.
   * This is called during Aurelia's AppTask.creating phase.
   */
  registerAll(container: IContainer): void {
    const ordered = this.getActivationOrder();
    for (const pluginId of ordered) {
      const plugin = this.plugins.get(pluginId)!;
      plugin.register(container);
    }
  }

  /**
   * Call activate() on all enabled plugins in dependency order.
   * This is called during Aurelia's AppTask.hydrating phase.
   */
  async activateAll(context: IPluginContext): Promise<void> {
    const ordered = this.getActivationOrder();
    for (const pluginId of ordered) {
      const plugin = this.plugins.get(pluginId)!;
      await plugin.activate(context);
    }
  }

  /**
   * Call deactivate() on all enabled plugins in reverse dependency order.
   */
  async deactivateAll(context: IPluginContext): Promise<void> {
    const ordered = this.getActivationOrder().reverse();
    for (const pluginId of ordered) {
      const plugin = this.plugins.get(pluginId)!;
      if (plugin.deactivate) {
        await plugin.deactivate(context);
      }
    }
  }

  /**
   * Build the plugin context object from the DI container.
   * Resolves all the registries and the router from the container.
   */
  buildContext(container: IContainer): IPluginContext {
    return {
      container,
      router: container.get(IRouter),
      hooks: container.get(IHookRegistryImpl),
      widgets: container.get(IWidgetRegistryImpl),
      routes: container.get(IRouteRegistryImpl),
      menus: container.get(IMenuRegistryImpl),
      settings: container.get(ISettingsRegistryImpl),
      components: container.get(IComponentRegistryImpl),
    };
  }

  /**
   * Resolve plugins into a topological order based on dependencies.
   * Plugins with no dependencies come first, then plugins whose
   * dependencies have already been resolved.
   */
  private getActivationOrder(): string[] {
    const ordered: string[] = [];
    const visited = new Set<string>();
    const visiting = new Set<string>();

    const visit = (pluginId: string) => {
      if (visited.has(pluginId)) return;
      if (visiting.has(pluginId)) {
        throw new Error(`Circular dependency detected involving plugin "${pluginId}".`);
      }

      visiting.add(pluginId);

      const plugin = this.plugins.get(pluginId);
      if (!plugin) {
        throw new Error(`Plugin "${pluginId}" is required as a dependency but is not registered.`);
      }

      const deps = plugin.manifest.dependencies ?? [];
      for (const dep of deps) {
        if (!this.enabledIds.has(dep)) {
          throw new Error(
            `Plugin "${pluginId}" requires "${dep}" but it is not enabled.`,
          );
        }
        visit(dep);
      }

      visiting.delete(pluginId);
      visited.add(pluginId);
      ordered.push(pluginId);
    };

    for (const pluginId of this.enabledIds) {
      visit(pluginId);
    }

    return ordered;
  }
}
