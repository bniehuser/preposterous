import React, { FC, useEffect, useState } from 'react';
import { BuildingData, SiteData } from '../../../../data/models';
import {
  getIODetailFromProduction,
  ProdIODetailList,
  ProdIODetail,
  hasDupeMats,
  removeDupeMats, AllIO, WFNeeds
} from '../../../../data/objects';
import { useDBEffect } from '../../../hooks';
import { toCurrency } from '../../../util/strings';
import { Icon } from '../Icon';


export const Inventory: FC = () => {
  const [allIO, setAllIO] = useState<AllIO|undefined>();
  const [siteInfo, setSiteInfo] = useState<{[k: string]: SiteData}>({});
  const [wfNeeds, setWFNeeds] = useState<WFNeeds|undefined>();
  const [prodCosts, setProdCosts] = useState<{[k: string]: number}>({});
  const [sellCosts, setSellCosts] = useState<{[k: string]: number}>({});
  const [buyCosts, setBuyCosts] = useState<{[k: string]: number}>({});
  const [sort, setSort] = useState<{col:keyof ProdRow, desc:boolean}>({col:'profit', desc:true});

  useDBEffect(async (db) => {
    const production = await db.getAll('production');
    const sites = await db.getAll('sites');
    const siteMap = sites.reduce((a, c) => {
      a[c.SiteId] = c;
      return a;
    }, {} as {[k: string]: SiteData});
    setSiteInfo(siteMap);
    const eprod = production.map(p => ({site: p.SiteId, prod: getIODetailFromProduction(p)}));
    const totprod = eprod.reduce((a, c) => {
      a.sites[c.site] = c.prod;
      Object.keys(c.prod.mats).forEach(m => {
        if(!a.mats[m]) {
          a.mats[m] = {p: 0, c: 0};
        }
        a.mats[m].p += c.prod.mats[m].p;
        a.mats[m].c += c.prod.mats[m].c;
      });
      return a;
    }, {sites:{}, mats: {}} as AllIO)
    setAllIO(totprod);

    // TODO: this should not be hardcoded to BEN
    const allCX = await db.getAllFromIndex('cx', 'cx', 'CI1');
    const buyCosts = allCX.reduce((a, c) => {
      a[c.MaterialTicker] = c.Ask || c.MMSell || c.High || c.AllTimeHigh;
      return a;
    }, {} as {[k: string]: number})
    setBuyCosts(buyCosts);
    const sellCosts = allCX.reduce((a, c) => {
      a[c.MaterialTicker] = c.Bid || c.MMBuy || c.Low || c.AllTimeLow;
      return a;
    }, {} as {[k: string]: number})
    setSellCosts(sellCosts);

    // OKAY, now things get messy
    const wf = await db.getAll('workforce');
    const needs:WFNeeds = {};
    wf.forEach(w => {
      w.Workforces.forEach(f => {
        if(f.Required) {
          const type = f.WorkforceTypeName;
          if (!needs[type]) {
            needs[type] = {head: 0, mats: {}, costPerUnitPerDay: 0};
          }
          needs[type].head += f.Required; // whether we're using them all or not
          f.WorkforceNeeds.forEach(n => {
            if (n.Essential || n.Satisfaction > 0) { // essentials always, lux if we're already providing
              if (!needs[type].mats[n.MaterialTicker]) {
                needs[type].mats[n.MaterialTicker] = {count: 0, costPerUnit: buyCosts[n.MaterialTicker] || 0}
              }
              needs[type].mats[n.MaterialTicker].count += n.UnitsPerInterval;
            }
          });
        }
      });
    });
    console.log('got initial needs', needs);
    // take an initial pass at setting costs
    Object.keys(needs).forEach(t => {
      let totalCost = 0;
      Object.keys(needs[t].mats).forEach(k => {
        const m = needs[t].mats[k];
        totalCost += m.count * m.costPerUnit;
      })
      needs[t].costPerUnitPerDay = totalCost/needs[t].head;
    })

    const allBui = await db.getAll('buildings');
    const buildings = allBui.reduce((a, c) => { a[c.Name] = c; return a; }, {} as {[k: string]: BuildingData});
    let prodCostCache:{[k:string]: number} = {};
    const getProdCost = (k: string): number => {
      if(prodCostCache[k] === undefined) {
        const m = totprod.mats[k];
        let cost = buyCosts[k];
        if(m.p) {
          // we produce it
          const ratio = m.c ? Math.min(m.p/(m.c*-1), 1) : 1;

          // the real work
          let calcCost = 0;
          let calcWFCost = 0;
          // find how many ways we produce this thing
          let calcAmount = 0;
          for(const p of production) {
            for(const l of p.ProductionLines) {
              const ro = l.Orders.filter(o => o.Recurring && (o.StartedEpochMs === null || hasDupeMats(o.Outputs)));
              const tt = ro.reduce((tacc, o) => tacc + o.DurationMs, 0);
              for(const o of ro) {
                const m = o.Outputs.find(i => i.MaterialTicker === k);
                if(m) {
                  const calcRatio = (86400000/o.DurationMs) * (o.DurationMs/tt) * l.Capacity;
                  const laborRatio = (o.DurationMs/tt) * l.Capacity;
                  for(const i of removeDupeMats(o.Inputs)) {
                    calcCost += getProdCost(i.MaterialTicker) * i.MaterialAmount * calcRatio;
                  }
                  const b = buildings[l.Type];
                  let wfCost = 0;
                  // GROSS, but it works
                  if(b.Pioneers) {
                    wfCost += b.Pioneers * needs['PIONEER'].costPerUnitPerDay * laborRatio;
                  }
                  if(b.Settlers) {
                    wfCost += b.Settlers * needs['SETTLER'].costPerUnitPerDay * laborRatio;
                  }
                  if(b.Technicians) {
                    wfCost += b.Technicians * needs['TECHNICIAN'].costPerUnitPerDay * laborRatio;
                  }
                  if(b.Engineers) {
                    wfCost += b.Engineers * needs['ENGINEER'].costPerUnitPerDay * laborRatio;
                  }
                  if(b.Scientists) {
                    wfCost += b.Scientists * needs['SCIENTIST'].costPerUnitPerDay * laborRatio;
                  }
                  calcCost += wfCost;
                  calcWFCost += wfCost;
                  calcAmount += m.MaterialAmount * calcRatio;
                }
              }
            }
          }
          const fwf = (calcWFCost/calcAmount);
          cost = (calcCost/calcAmount);
          console.log('cpu for', k,
            'wf', fwf.toFixed(2),
            'make', cost.toFixed(2),
            'buy', buyCosts[k].toFixed(2),
            'sell', sellCosts[k].toFixed(2),
            'ratio', ratio.toFixed(2),
            'markup', (sellCosts[k]/cost).toFixed(2));

          // tack on buy costs if needed
          if(ratio < 1) {
            cost *= ratio;
            cost += (1 - ratio) * buyCosts[k];
          }
//          console.log('cpu for', k, cost.toFixed(2));
        }
        prodCostCache[k] = cost;
      }
      return prodCostCache[k];
    }

    // take it a step further; now we have per wf costs per day, let's reverse analyze our mats
    const prodCost:{[k:string]: number} = {};
    Object.keys(totprod.mats).forEach(k => {
      prodCost[k] = getProdCost(k);
    });
    // in fact, let's reverse analyze our mats A FEW TIMES
    const REFINE_ITER = 12;
    [...Array(REFINE_ITER)].forEach((v,i) => {
      console.log('iteration', i);
      Object.keys(needs).forEach(t => {
        let totalCost = 0;
        Object.keys(needs[t].mats).forEach(k => {
          const m = needs[t].mats[k];
          m.costPerUnit = prodCost[k] || buyCosts[k];
          totalCost += m.count * m.costPerUnit;
        })
        needs[t].costPerUnitPerDay = totalCost/needs[t].head;
      })
      prodCostCache = {};
      Object.keys(totprod.mats).forEach(k => {
        prodCost[k] = getProdCost(k);
      });
    });
    setWFNeeds(needs);
    setProdCosts(prodCost);

    // better load those mats

  }, []);

  interface ProdRow {
    mat: string,
    cpu: number,
    amount: number,
    cost: number,
    value: number,
    profit: number,
    perc: number,
  }

  useEffect(() => {
    const table: ProdRow[] = [];
    if(allIO) {
      table.push(...Object.keys(allIO.mats).map(k => {
        const tot = allIO.mats[k].p + allIO.mats[k].c;
        const useCost = tot > 0 ? sellCosts[k] : buyCosts[k];
        const pCost = tot > 0 ? prodCosts[k] : buyCosts[k];
        return {
          mat: k,
          cpu: prodCosts[k] || 0,
          amount: tot,
          cost: (prodCosts[k] * tot) || 0,
          value: useCost * tot,
          profit: (useCost - pCost) * tot,
          perc: Math.round(((useCost/pCost)-1)*1000)/10,
        };
      }));
      table.sort((a, b) => ((a[sort.col] > b[sort.col] ? 1 : -1) * (sort.desc ? -1 : 1)))
    }
    setOutTable(table);
  }, [sort, allIO, prodCosts]);

  const [outTable, setOutTable] = useState<ProdRow[]>([]);

  const sorter = (col: keyof ProdRow, title: string) => {
    return <button className={'linkButt'} onClick={() => setSort({col, desc: col === sort.col ? !sort.desc : false})}>
      {title}{col === sort.col && (sort.desc ? '▲' : '▼')}
    </button>;
  }

  const grandTotal = allIO ? Object.keys(allIO.mats).reduce((a, c) => { a += (allIO.mats[c].p * sellCosts[c]) + (allIO.mats[c].c * buyCosts[c]); return a; }, 0) : 0;
  const produceTotal = allIO ? Object.keys(allIO.mats).reduce((a, c) => { a += allIO.mats[c].p * sellCosts[c]; return a; }, 0) : 0;
  const consumeTotal = allIO ? Object.keys(allIO.mats).reduce((a, c) => { a += allIO.mats[c].c * buyCosts[c]; return a; }, 0) : 0;

  return <>
    Inventory?
    {wfNeeds && Object.keys(wfNeeds).map(n => (
      <>
        <h3>{n}</h3>
        <div>Head: {wfNeeds[n].head}</div>
        <div>Cost: {wfNeeds[n].costPerUnitPerDay.toFixed(2)}/d per head</div>
        {Object.keys(wfNeeds[n].mats).map(m => (
          <div><strong>{m}</strong>: {(wfNeeds[n].mats[m].count/wfNeeds[n].head).toFixed(2)}/d ({((wfNeeds[n].mats[m].count/wfNeeds[n].head)*wfNeeds[n].mats[m].costPerUnit).toFixed(2)})</div>
        ))}
      </>
    ))}
    <div className={'type-very-large ' + (grandTotal > 0 ? 'pos' : 'neg')}>{toCurrency(grandTotal)} CIS/d</div>
    <div>
      <span className={'type-large pos'}>{toCurrency(produceTotal)}</span>{' | '}
      <span className={'type-large neg'}>{toCurrency(consumeTotal)}</span>
    </div>
    <table className={'table'}>
      <thead>
      <tr>
        <th>{sorter('mat','Commodity')}</th>
        <th>{sorter('cpu','CPU')}</th>
        <th>{sorter('amount','Amount')}</th>
        <th>{sorter('cost','Cost')}</th>
        <th>{sorter('value','Value')}</th>
        <th>{sorter('profit','Profit')}</th>
        <th>{sorter('perc','%')}</th>
      </tr>
      </thead>
    <tbody>
    {outTable.map(r => {
      const cls = r.amount > 0 ? 'pos' : 'neg';
      return (
        <tr key={r.mat}>
          <td><Icon size={33} ticker={r.mat}/></td>
          <td>
            {toCurrency(r.cpu)} CIS/u
          </td>
          <td>{toCurrency(r.amount)}/d</td>
          <td>
            {toCurrency(r.cost)} CIS
            /d
          </td>
          <td className={cls}>
            {toCurrency(r.value)} CIS
            /d
          </td>
          <td className={cls}>
            {toCurrency(r.profit)} CIS
            /d
          </td>
          <td className={cls}>
            {r.perc}%
          </td>
        </tr>
      );
    })}
    </tbody>
    </table>
  </>;
}
