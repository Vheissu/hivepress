export interface IMenuItem {
  /** Unique menu item identifier */
  id: string;
  /** Display label */
  label: string;
  /** Navigation URL */
  url?: string;
  /** Icon identifier or class name */
  icon?: string;
  /** Display order (lower = earlier) */
  order: number;
  /** Parent menu item ID for nesting */
  parentId?: string;
  /** Child menu items */
  children?: IMenuItem[];
  /** Badge text or count to display */
  badge?: string | number;
  /** Whether authentication is required to see this item */
  requiredAuth?: boolean;
  /** Required user role to see this item */
  requiredRole?: string;
}

export type MenuLocation = 'primary' | 'user' | 'footer' | 'admin';

export interface IMenuRegistry {
  /** Add a menu item to a specific location */
  addItem(location: MenuLocation, item: IMenuItem): void;
  /** Remove a menu item from a specific location by its ID */
  removeItem(location: MenuLocation, itemId: string): void;
  /** Get all menu items for a specific location */
  getItems(location: MenuLocation): IMenuItem[];
}
