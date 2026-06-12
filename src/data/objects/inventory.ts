import { MaterialData } from '../models';
import { StorageItem } from '../models/StorageData';

export interface InventoryItem extends StorageItem {
  mat?: MaterialData;
}

export interface Inventory {
  items: InventoryItem[];
  name: string;
}

export interface InventoryGroup {
  stores: Inventory[];
}
