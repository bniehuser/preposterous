export interface MaterialBase {
  MaterialId: string,
  MaterialName: string,
  MaterialTicker: string,
}

export interface MaterialListing extends MaterialBase {
  MaterialAmount: number;
}

export interface MaterialFullListing extends MaterialListing {
  MaterialCategory: string;
  MaterialWeight: number;
  MaterialVolume: number;
}

export interface WorkforceNeed extends MaterialBase {
  Category: string,
  Essential: boolean,
  Satisfaction: number,
  UnitsPerInterval: number,
  UnitsPerOneHundred: number
}

export interface RepairMaterial extends MaterialBase {
  Amount: number;
}


export interface MaterialData {
  CategoryName: string;
  CategoryId: string;
  Name: string;
  MatId: string;
  Ticker: string;
  Weight: number;
  Volume: number;
  UserNameSubmitted: string;
  Timestamp: string;
}
