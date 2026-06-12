import { MaterialData, ProductionData, SiteData, WorkforceData } from '../models';
import { StorageData } from '../models/StorageData';
import { ProdIOList } from './io';

export interface ExtendedSiteData extends SiteData {
  workforce?: WorkforceData;
  production?: ProductionData;
  io?: ProdIOList;
  materials?: {[k: string]: MaterialData};
  inventory?: StorageData;
}

export interface WFNeeds {
  [k:string]: {
    head: number;
    costPerUnitPerDay: number;
    mats: {
      [k:string]: {
        count: number;
        costPerUnit: number;
      }
    }
  }
}
