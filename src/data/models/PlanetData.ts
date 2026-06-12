import { CurrencyId, IndustryId, ResourceTypeId } from './constants';
import { MaterialFullListing } from './MaterialData';

export interface ProductionFee {
  Category: IndustryId;
  FeeAmount: number;
  FeeCurrency: CurrencyId;
}

export interface PlanetaryResource {
  MaterialId: string;
  ResourceType: ResourceTypeId;
  Factor: number;
}

export interface InfrastructureReport {
  ExplorersGraceEnabled: number;
  SimulationPeriod: number;
  TimestampMs: number;
  NextPopulationPioneer: number;
  NextPopulationSettler: number;
  NextPopulationTechnician: number;
  NextPopulationEngineer: number;
  NextPopulationScientist: number;
  PopulationDifferencePioneer: number;
  PopulationDifferenceSettler: number;
  PopulationDifferenceTechnician: number;
  PopulationDifferenceEngineer: number;
  PopulationDifferenceScientist: number;
  AverageHappinessPioneer: number;
  AverageHappinessSettler: number;
  AverageHappinessTechnician: number;
  AverageHappinessEngineer: number;
  AverageHappinessScientist: number;
  UnemploymentRatePioneer: number;
  UnemploymentRateSettler: number;
  UnemploymentRateTechnician: number;
  UnemploymentRateEngineer: number;
  UnemploymentRateScientist: number;
  OpenJobsPioneer: number;
  OpenJobsSettler: number;
  OpenJobsTechnician: number;
  OpenJobsEngineer: number;
  OpenJobsScientist: number;
  NeedFulfillmentLifeSupport: number;
  NeedFulfillmentSafety: number;
  NeedFulfillmentHealth: number;
  NeedFulfillmentComfort: number;
  NeedFulfillmentCulture: number;
  NeedFulfillmentEducation: number;
}

export interface InfrastructureData {
  PopulationId: string;
  InfrastructureReport: InfrastructureReport
}

export interface PlanetData {
  PlanetId: string;
  PlanetNaturalId: string;
  PlanetName: string;
  SystemId: string;
  Resources: PlanetaryResource[];
  BuildRequirements: MaterialFullListing[];
  ProductionFees: ProductionFee[];
  COGCPrograms: any[];
  COGCVotes: any[];
  COGCUpkeep: any[];
  Namer: string|null;
  NamingDataEpochMs: number;
  Nameable: boolean;
  Gravity: number;
  MagneticField: number;
  Mass: number;
  MassEarth: number;
  OrbitSemiMajorAxis: number;
  OrbitEccentricity: number;
  OrbitInclination: number;
  OrbitRightAscension: number;
  OrbitPeriapsis: number;
  OrbitIndex: number;
  Pressure: number;
  Radiation: number;
  Radius: number;
  Sunlight: number;
  Surface: boolean;
  Temperature: number;
  Fertility: number;
  HasLocalMarket: boolean;
  HasChamberOfCommerce: boolean;
  HasWarehouse: boolean;
  HasAdministrationCenter: boolean;
  HasShipyard: boolean;
  FactionCode: string|null;
  FactionName: string|null;
  GovernorId: string|null;
  GovernorUserName: string|null;
  GovernorCorporationId: string|null;
  GovernorCorporationName: string|null;
  GovernorCorporationCode: string|null;
  CurrencyName: string|null;
  CurrencyCode: CurrencyId|null;
  CollectorId: string|null;
  CollectorName: string|null;
  CollectorCode: string|null; // TODO: what is this?
  BaseLocalMarketFee: number;
  LocalMarketFeeFactor: number;
  WarehouseFee: number;
  PopulationId: string;
  COGCProgramStatus: string|null; // enum?
  PlanetTier: number;
  UserNameSubmitted: string;
  Timestamp: string; // TODO: convert to ts number
  CurrentInfrastructure: InfrastructureData;
  CurrentTotalPopulation: number;
}
