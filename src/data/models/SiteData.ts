import { CurrencyId } from './constants';
import { MaterialListing, WorkforceNeed } from './MaterialData';

export type WorkforceType = 'PIONEER'|'SETTLER'|'TECHNICIAN'|'ENGINEER'|'SCIENTIST';

export interface WorkforceListing {
  WorkforceNeeds: WorkforceNeed[];
  WorkforceTypeName: string,
  Population: number,
  Reserve: number,
  Capacity: number,
  Required: number,
  Satisfaction: number
}

export interface WorkforceData {
  Workforces: WorkforceListing[];
  PlanetId: string,
  PlanetNaturalId: string,
  PlanetName: string,
  SiteId: string,
  LastWorkforceUpdateTime: string,
  UserNameSubmitted: string,
  Timestamp: string
}

export interface ProductionOrder {
  Inputs: MaterialListing[];
  Outputs: MaterialListing[];
  ProductionId: string;
  CreatedEpochMs: number;
  StartedEpochMs: number;
  CompletionEpochMs: number;
  DurationMs: number;
  LastUpdatedEpochMs: number;
  CompletedPercentage: number;
  IsHalted: boolean;
  Recurring: boolean;
  ProductionFee: number;
  ProductionFeeCurrency: CurrencyId;
  ProductionFeeCollectorId: string;
  ProductionFeeCollectorName: string;
  ProductionFeeCollectorCode: string;
}

export interface ProductionLine {
  Orders: ProductionOrder[];
  LineId: string;
  SiteId: string;
  PlanetId: string;
  PlanetNaturalId: string;
  PlanetName: string;
  Type: string;
  Capacity: number;
  Efficiency: number;
  Condition: number;
}

export interface ProductionData {
  ProductionLines: ProductionLine[];
  SiteId: string;
  UserNameSubmitted: string;
  Timestamp: string;
}

export interface BuildingListing {
  ReclaimableMaterials: MaterialListing[],
  RepairMaterials: MaterialListing[];
  BuildingCreated: number;
  BuildingId: string;
  BuildingName: string;
  BuildingTicker: string;
  BuildingLastRepair: string|null,
  Condition: number;
}

export interface SiteData {
  Buildings: BuildingListing[];
  SiteId: string;
  PlanetId: string;
  PlanetIdentifier: string;
  PlanetName: string;
  PlanetFoundedEpochMs: number;
}
