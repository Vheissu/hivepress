export interface ISettingsPage {
  /** Unique settings page identifier */
  id: string;
  /** Display label in the admin sidebar */
  label: string;
  /** Icon identifier or class name */
  icon?: string;
  /** The component to render for this settings page */
  component: any;
  /** Display order (lower = earlier) */
  order: number;
}

export interface ISettingsRegistry {
  /** Add a settings page to the admin panel */
  addPage(page: ISettingsPage): void;
  /** Remove a settings page by its ID */
  removePage(pageId: string): void;
  /** Get all registered settings pages */
  getPages(): ISettingsPage[];
}
