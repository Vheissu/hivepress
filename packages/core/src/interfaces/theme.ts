import type { Constructable } from 'aurelia';
import type { IPluginContext } from './plugin.js';

export interface IThemeManifest {
  /** Unique theme identifier */
  id: string;
  /** Human-readable name */
  name: string;
  /** SemVer version string */
  version: string;
  /** Theme author */
  author: string;
  /** Short description */
  description: string;
  /** Preview image URL or path */
  previewImage?: string;
  /** Minimum HivePress core version required */
  minCoreVersion: string;
  /** Whether this theme supports dark mode */
  supportsDarkMode: boolean;
  /** Whether this theme supports light mode */
  supportsLightMode: boolean;
  /** CSS file path relative to theme package root */
  cssFile: string;
  /** Optional layout overrides keyed by layout name */
  layouts?: Record<string, Constructable>;
  /** Optional component overrides keyed by component name */
  components?: Record<string, Constructable>;
}

export interface IHivePressTheme {
  /** Theme metadata */
  readonly manifest: IThemeManifest;

  /**
   * Called when the theme is activated.
   * Register component overrides, inject CSS, etc.
   */
  activate(context: IPluginContext): void | Promise<void>;

  /**
   * Called when the theme is deactivated (switching to another theme).
   * Remove injected CSS, clean up.
   */
  deactivate?(): void | Promise<void>;

  /**
   * Return the theme's customizer definition.
   * The admin panel renders this as a live-preview customization UI.
   */
  getCustomizerSchema?(): IThemeCustomizerSchema;
}

export interface IThemeCustomizerSchema {
  sections: ICustomizerSection[];
}

export interface ICustomizerSection {
  id: string;
  label: string;
  fields: ICustomizerField[];
}

export interface ICustomizerField {
  id: string;
  label: string;
  type: 'color' | 'font' | 'select' | 'range' | 'toggle' | 'image' | 'css';
  /** The CSS custom property to update */
  cssVar?: string;
  /** Options for select/font fields */
  options?: { label: string; value: string }[];
  /** Minimum value for range fields */
  min?: number;
  /** Maximum value for range fields */
  max?: number;
  /** Step value for range fields */
  step?: number;
  /** Default value */
  defaultValue: unknown;
}
