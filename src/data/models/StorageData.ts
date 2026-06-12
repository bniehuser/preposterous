import { MaterialFullListing } from './MaterialData';

export const StorageNames = {
  STORE: 'Base',
  STL_FUEL_STORE: 'SF Tank',
  FTL_FUEL_STORE: 'FF Tank',
  SHIP_STORE: 'Ship',
  WAREHOUSE_STORE: 'Warehouse',
}

export const storeOrder = Object.values(StorageNames).reduce((a, c, i) => { a[c] = i; return a; }, {} as {[k: string]: number})

export type StorageType = keyof typeof StorageNames;

export interface StorageItem extends MaterialFullListing {
  MaterialValue: number;
  MaterialValueCurrency: string;
  Type: string;
  TotalWeight: number;
  TotalVolume: number;
}

export interface StorageData {
  StorageItems: StorageItem[],
  StorageId: string;
  AddressableId: string;
  Name: string|null,
  WeightLoad: number;
  WeightCapacity: number;
  VolumeLoad: number;
  VolumeCapacity: number;
  FixedStore: boolean;
  Type: StorageType;
  UserNameSubmitted: string;
  Timestamp: string;
}
