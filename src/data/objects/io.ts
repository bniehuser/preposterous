import { MaterialListing, ProductionData } from '../models';


export interface ProdIOList {
  lines: {[k: string]: {[k: string]: number}};
  mats: {[k: string]: number};
}
export interface ProdIODetail {
  [k: string]: { p: number, c: number }
}
export interface ProdIODetailList {
  lines: {[k: string]: ProdIODetail};
  mats: ProdIODetail;
}

export interface AllIO {
  sites: {[k: string]: ProdIODetailList},
  mats: ProdIODetail
}


export const getMatUsage = (m: MaterialListing, ratio: number, cost: boolean = false) => ({
  ticker: m.MaterialTicker,
  amount: m.MaterialAmount * ratio * (cost ? -1 : 1),
});

export const hasDupeMats = (l: MaterialListing[]) => l.filter((m, i, a) => m.MaterialTicker === a[0].MaterialTicker).length > 1;
export const removeDupeMats = (l: MaterialListing[]) => l.filter((m, i, a) => !a.slice(0, i).find(t => t.MaterialId === m.MaterialId))


export const getIOFromProduction = (production: ProductionData): ProdIOList => production.ProductionLines.reduce((a, c) => {
  const ro = c.Orders.filter(o => o.Recurring && (o.StartedEpochMs === null || hasDupeMats(o.Outputs)));
  const ttime = ro.reduce((tacc, o) => tacc + o.DurationMs, 0);
  const l = ro.reduce((oacc, o) => {
    const ratio = (86400000/o.DurationMs) * (o.DurationMs/ttime) * c.Capacity;
    [
      ...removeDupeMats(o.Outputs).map(m => getMatUsage(m, ratio)),
      ...removeDupeMats(o.Inputs).map(m => getMatUsage(m, ratio, true)),
    ].forEach(m => {
      oacc[m.ticker] = (oacc[m.ticker] || 0) + m.amount;
    });
    return oacc;
  }, {} as {[k:string]:number});

  a.lines[c.Type] = l;
  Object.keys(l).forEach(m => {
    a.mats[m] = (a.mats[m] || 0) + l[m];
  });

  return a;
}, {lines: {}, mats: {}} as ProdIOList);

export const getIODetailFromProduction = (production: ProductionData): ProdIODetailList => production.ProductionLines.reduce((a, c) => {
  const ro = c.Orders.filter(o => o.Recurring && (o.StartedEpochMs === null || hasDupeMats(o.Outputs)));
  const ttime = ro.reduce((tacc, o) => tacc + o.DurationMs, 0);
  const l = ro.reduce((oacc, o) => {
    const ratio = (86400000/o.DurationMs) * (o.DurationMs/ttime) * c.Capacity;
    [
      ...removeDupeMats(o.Outputs).map(m => getMatUsage(m, ratio)),
      ...removeDupeMats(o.Inputs).map(m => getMatUsage(m, ratio, true)),
    ].forEach(m => {
      if(!oacc[m.ticker]) {
        oacc[m.ticker] = {p: 0, c: 0};
      }
      oacc[m.ticker].p += Math.max(0, m.amount);
      oacc[m.ticker].c += Math.min(0, m.amount);
    });
    return oacc;
  }, {} as ProdIODetail);

  a.lines[c.Type] = l;
  Object.keys(l).forEach(m => {
    if(!a.mats[m]) {
      a.mats[m] = {p: 0, c: 0};
    }
    a.mats[m].p += l[m].p;
    a.mats[m].c += l[m].c;
  });

  return a;
}, {lines: {}, mats: {}} as ProdIODetailList);
