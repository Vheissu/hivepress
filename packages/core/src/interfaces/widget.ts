import type { Constructable } from 'aurelia';

export interface IWidgetDefinition {
  /** Unique widget ID */
  id: string;
  /** Display name in the admin panel */
  name: string;
  /** The Aurelia component to render */
  component: Constructable;
  /** Which zones this widget is allowed in */
  allowedZones: WidgetZone[];
  /** Default configuration values */
  defaultConfig: Record<string, unknown>;
  /** Admin settings form definition for this widget */
  configSchema: IWidgetConfigSchema;
}

export type WidgetZone =
  | 'header'
  | 'left-sidebar'
  | 'right-sidebar'
  | 'below-post'
  | 'above-comments'
  | 'post-sidebar'
  | 'footer'
  | 'feed-inline';

export interface IWidgetRegistry {
  /** Register a widget definition */
  register(definition: IWidgetDefinition): void;
  /** Unregister a widget by its ID */
  unregister(widgetId: string): void;
  /** Get all widget instances placed in a specific zone */
  getForZone(zone: WidgetZone): IWidgetInstance[];
  /** Get all registered widget definitions */
  getAll(): IWidgetDefinition[];
}

export interface IWidgetInstance {
  /** The widget definition ID this instance refers to */
  definitionId: string;
  /** The zone this instance is placed in */
  zone: WidgetZone;
  /** Display order within the zone */
  order: number;
  /** Instance-specific configuration values */
  config: Record<string, unknown>;
}

export interface IWidgetConfigSchema {
  /** The fields available for configuring this widget */
  fields: IWidgetConfigField[];
}

export interface IWidgetConfigField {
  /** Unique field identifier */
  id: string;
  /** Display label */
  label: string;
  /** Field input type */
  type: 'text' | 'number' | 'boolean' | 'select' | 'textarea' | 'color' | 'url';
  /** Default value for this field */
  defaultValue: unknown;
  /** Options for select fields */
  options?: { label: string; value: string }[];
  /** Help text / description */
  description?: string;
  /** Whether this field is required */
  required?: boolean;
}
