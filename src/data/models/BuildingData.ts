import { IndustryId } from './constants';

export interface CommodityAmount {
  CommodityName: string;
  CommodityTicker: string;
  Weight: number;
  Volume: number;
  Amount: number;
}

export interface BuildingRecipe {
  Inputs: CommodityAmount[];
  Outputs: CommodityAmount[];
  RecipeName: string;
  DurationMs: number;
}

export interface BuildingData {
  BuildingCosts: CommodityAmount[];
  Recipes: BuildingRecipe[];
  Name: string;
  Ticker: string;
  Expertise: IndustryId;
  Pioneers: number;
  Settlers: number;
  Technicians: number;
  Engineers: number;
  Scientists: number;
  AreaCost: number;
  UserNameSubmitted: string;
  Timestamp: string; // should be a number
}
