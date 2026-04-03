import { DI } from 'aurelia';
import type { ISettingsRegistry, ISettingsPage } from '../interfaces/settings-registry.js';

export const ISettingsRegistryImpl = DI.createInterface<ISettingsRegistry>(
  'ISettingsRegistry',
  x => x.singleton(SettingsRegistry),
);

export class SettingsRegistry implements ISettingsRegistry {
  private pages = new Map<string, ISettingsPage>();

  addPage(page: ISettingsPage): void {
    if (this.pages.has(page.id)) {
      throw new Error(`Settings page "${page.id}" is already registered.`);
    }
    this.pages.set(page.id, page);
  }

  removePage(pageId: string): void {
    this.pages.delete(pageId);
  }

  getPages(): ISettingsPage[] {
    return Array.from(this.pages.values()).sort((a, b) => a.order - b.order);
  }
}
