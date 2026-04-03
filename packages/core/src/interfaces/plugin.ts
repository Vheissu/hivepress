import { DI, type IContainer } from 'aurelia';
import type { IRouter } from '@aurelia/router';
import type { IHookRegistry } from './hook-registry.js';
import type { IWidgetRegistry } from './widget.js';
import type { IRouteRegistry } from './route-registry.js';
import type { IMenuRegistry } from './menu-registry.js';
import type { ISettingsRegistry } from './settings-registry.js';
import type { IComponentRegistry } from './component-registry.js';

export interface IPluginManifest {
  /** Unique plugin identifier, e.g. 'hivepress-wallet' */
  id: string;
  /** Human-readable name */
  name: string;
  /** SemVer version string */
  version: string;
  /** Plugin author */
  author: string;
  /** Short description */
  description: string;
  /** Minimum HivePress core version required */
  minCoreVersion: string;
  /** Plugin dependencies (other plugin IDs) */
  dependencies?: string[];
  /** Plugin categories for the marketplace */
  categories?: string[];
}

export interface IPluginContext {
  /** The Aurelia DI container scoped to this plugin */
  container: IContainer;
  /** The router instance */
  router: IRouter;
  /** The hook registry for registering action/filter hooks */
  hooks: IHookRegistry;
  /** The widget registry for registering sidebar/zone widgets */
  widgets: IWidgetRegistry;
  /** The route registry for adding routes dynamically */
  routes: IRouteRegistry;
  /** The menu registry for adding menu items */
  menus: IMenuRegistry;
  /** The settings registry for adding admin settings pages */
  settings: ISettingsRegistry;
  /** The component registry for overriding/extending core components */
  components: IComponentRegistry;
}

export interface IHivePressPlugin {
  /** Plugin metadata */
  readonly manifest: IPluginManifest;

  /**
   * Called when the plugin is registered with the DI container.
   * Use this to register services, interfaces, and other DI bindings.
   * This runs before the app starts.
   */
  register(container: IContainer): void;

  /**
   * Called after all plugins are registered but before the app is hydrated.
   * Use this to set up hooks, register widgets, add routes, etc.
   * The full plugin context is available here.
   */
  activate(context: IPluginContext): void | Promise<void>;

  /**
   * Called when the plugin is being deactivated (e.g. admin disables it).
   * Clean up any subscriptions, remove widgets, etc.
   */
  deactivate?(context: IPluginContext): void | Promise<void>;

  /**
   * Called when the plugin's settings are requested in the admin panel.
   * Return a settings definition that the admin UI will render.
   */
  getSettings?(): IPluginSettingsDefinition;
}

export interface IPluginSettingsDefinition {
  sections: IPluginSettingsSection[];
}

export interface IPluginSettingsSection {
  id: string;
  label: string;
  fields: IPluginSettingsField[];
}

export interface IPluginSettingsField {
  id: string;
  label: string;
  type: 'text' | 'number' | 'boolean' | 'select' | 'textarea' | 'color';
  defaultValue: unknown;
  options?: { label: string; value: string }[];
  description?: string;
}

/**
 * DI token for resolving the plugin context.
 */
export const IPluginContextToken = DI.createInterface<IPluginContext>('IPluginContext');
