import { DI } from 'aurelia';
import type {
  IWidgetRegistry,
  IWidgetDefinition,
  IWidgetInstance,
  WidgetZone,
} from '../interfaces/widget.js';

export const IWidgetRegistryImpl = DI.createInterface<IWidgetRegistry>(
  'IWidgetRegistry',
  x => x.singleton(WidgetRegistry),
);

export class WidgetRegistry implements IWidgetRegistry {
  private definitions = new Map<string, IWidgetDefinition>();
  private instances: IWidgetInstance[] = [];

  register(definition: IWidgetDefinition): void {
    if (this.definitions.has(definition.id)) {
      throw new Error(`Widget "${definition.id}" is already registered.`);
    }
    this.definitions.set(definition.id, definition);
  }

  unregister(widgetId: string): void {
    this.definitions.delete(widgetId);
    // Also remove any instances of this widget
    this.instances = this.instances.filter(i => i.definitionId !== widgetId);
  }

  getForZone(zone: WidgetZone): IWidgetInstance[] {
    return this.instances
      .filter(i => i.zone === zone)
      .sort((a, b) => a.order - b.order);
  }

  getAll(): IWidgetDefinition[] {
    return Array.from(this.definitions.values());
  }

  /**
   * Place a widget instance in a zone. Typically called by the site configuration
   * loader when reading widget placements from the database.
   */
  placeWidget(definitionId: string, zone: WidgetZone, order: number, config: Record<string, unknown> = {}): void {
    const definition = this.definitions.get(definitionId);
    if (!definition) {
      throw new Error(`Widget definition "${definitionId}" not found.`);
    }
    if (!definition.allowedZones.includes(zone)) {
      throw new Error(`Widget "${definitionId}" is not allowed in zone "${zone}".`);
    }
    this.instances.push({
      definitionId,
      zone,
      order,
      config: { ...definition.defaultConfig, ...config },
    });
  }

  /**
   * Remove a widget instance from a zone.
   */
  removeInstance(definitionId: string, zone: WidgetZone): void {
    this.instances = this.instances.filter(
      i => !(i.definitionId === definitionId && i.zone === zone),
    );
  }

  /**
   * Clear all widget instances. Useful during reconfiguration.
   */
  clearInstances(): void {
    this.instances = [];
  }
}
