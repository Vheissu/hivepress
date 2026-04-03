import { DI } from 'aurelia';
import type { IMenuRegistry, IMenuItem, MenuLocation } from '../interfaces/menu-registry.js';

export const IMenuRegistryImpl = DI.createInterface<IMenuRegistry>(
  'IMenuRegistry',
  x => x.singleton(MenuRegistry),
);

export class MenuRegistry implements IMenuRegistry {
  private menus = new Map<MenuLocation, IMenuItem[]>();

  addItem(location: MenuLocation, item: IMenuItem): void {
    if (!this.menus.has(location)) {
      this.menus.set(location, []);
    }
    const items = this.menus.get(location)!;

    // Check for duplicate IDs
    const existingIdx = items.findIndex(i => i.id === item.id);
    if (existingIdx !== -1) {
      // Replace existing item with the same ID
      items[existingIdx] = item;
    } else {
      items.push(item);
    }

    // Sort by order
    items.sort((a, b) => a.order - b.order);
  }

  removeItem(location: MenuLocation, itemId: string): void {
    const items = this.menus.get(location);
    if (!items) return;
    const idx = items.findIndex(i => i.id === itemId);
    if (idx !== -1) {
      items.splice(idx, 1);
    }
  }

  getItems(location: MenuLocation): IMenuItem[] {
    return this.menus.get(location) ?? [];
  }
}
