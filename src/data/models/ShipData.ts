import { RepairMaterial } from './MaterialData';

export interface ShipData {
  RepairMaterials: RepairMaterial[];
  ShipId: string;
  StoreId: string;
  StlFuelStoreId: string;
  FtlFuelStoreId: string;
  Registration: string;
  Name: string;
  CommissioningTimeEpochMs: number;
  BlueprintNaturalId: string|null,
  FlightId: string|null,
  Acceleration: number;
  Thrust: number;
  Mass: number;
  OperatingEmptyMass: number;
  ReactorPower: number;
  EmitterPower: number;
  Volume: number;
  Condition: number;
  LastRepairEpochMs: number;
  Location: string;
  StlFuelFlowRate: number;
}

export type FlightLineType = 'system'|'planet'|'station';
export type FlightSegmentType = 'APPROACH'|'LANDING'|'DEPARTURE'|'JUMP'|'CHARGE';

export interface FlightLine {
  Type: FlightLineType;
  LineId: string;
  LineNaturalId: string;
  LineName: string;
}

export interface FlightSegment {
  OriginLines: FlightLine[];
  DestinationLines: FlightLine[];
  Type: FlightSegmentType;
  DepartureTimeEpochMs: number;
  ArrivalTimeEpochMs: number;
  StlDistance: number|null;
  StlFuelConsumption: number|null;
  FtlDistance: number|null;
  FtlFuelConsumption: number|null;
  Origin: string;
  Destination: string;
}

export interface FlightData {
  Segments: FlightSegment[],
  FlightId: string;
  ShipId: string;
  Origin: string;
  Destination: string;
  DepartureTimeEpochMs: number;
  ArrivalTimeEpochMs: number;
  CurrentSegmentIndex: number;
  StlDistance: number;
  FtlDistance: number;
  IsAborted: boolean;
}

