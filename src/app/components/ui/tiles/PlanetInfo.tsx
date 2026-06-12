import React, { FC, useState } from 'react';
import {
  PlanetData,
  MaterialData,
  SystemData,
} from '../../../../data/models';
import { ExtendedSiteData, getIOFromProduction } from '../../../../data/objects';
import { useDBEffect } from '../../../hooks';
import { Icon } from '../Icon';
import { SpriteIcon } from '../icon/SpriteIcon';

export const PlanetInfo: FC<{planet: PlanetData|string}> = ({planet: propPlanet}) => {
  const [planet, setPlanet] = useState<PlanetData|undefined>()
  const [system, setSystem] = useState<SystemData|undefined>()
  const [costs, setCosts] = useState<Array<{count: number, data: MaterialData}>>([])
  const [prods, setProds] = useState<Array<{count: number, type: string, data: MaterialData}>>([])
  const [siteData, setSiteData] = useState<ExtendedSiteData|undefined>();

  useDBEffect(async db => {
    let p: PlanetData|undefined;
    if(typeof propPlanet === 'string') {
      p = await db.get('planets', propPlanet);
    } else if(propPlanet) {
      p = propPlanet as PlanetData;
    }
    if(p) {
      setPlanet(p);
      setSystem(await db.get('systems', p.SystemId));
    }
  }, [propPlanet]);

  useDBEffect(async db => {
    if(planet) {
      const newCosts: Array<{count: number, data: MaterialData}> = [];
      const products: Array<{count: number, type: string, data: MaterialData}> = [];
      for (let i = 0; i < planet.BuildRequirements.length; i++) {
        const bc = planet.BuildRequirements[i];
        const data = await db.getFromIndex('materials', 'ticker', bc.MaterialTicker);
        if (data) {
          newCosts.push({count: bc.MaterialAmount, data});
        }
      }
      setCosts(newCosts);
      for (let i = 0; i < planet.Resources.length; i++) {
        const r = planet.Resources[i];
        const prod = await db.get('materials', r.MaterialId);
        if (prod) {
          products.push({count: r.Factor, type: r.ResourceType, data: prod});
        }
      }
      setProds(products);

      // how about some site data, eh?
      const site = await db.getFromIndex('sites', 'planetId', planet.PlanetId)
      if(site) {
        const newSiteData: ExtendedSiteData = {...site, materials: {}};
        newSiteData.workforce = await db.get('workforce', site.SiteId)
        newSiteData.production = await db.get('production', site.SiteId)
        newSiteData.inventory = await db.getFromIndex('storage', 'address', site.SiteId)

        if(newSiteData.production) {
          newSiteData.io = getIOFromProduction(newSiteData.production);

          for(let t in newSiteData.io.mats) {
            console.log('what is t?', t);
            const m = await db.getFromIndex('materials', 'ticker', t);
            if(m && newSiteData.materials) {
              newSiteData.materials[t] = m;
            }
          }
        }

        console.log('full site data:',newSiteData)
        setSiteData(newSiteData)
      }
    }
  }, [planet]);

  // TODO: global efficiency calc?  see PlanetSearch for efficiency modifier
  const daily = (r: {count: number, type: string, data: MaterialData}) => r.count * (r.type === 'GASEOUS' ? 60 : 70);


  return planet ? (
    <div className={'planet-info form'}>
      <div className={'planet-title'}>
        <div style={{float: 'left', marginRight: '.2rem'}}><SpriteIcon size={40} color={planet.BuildRequirements?.some(b => b.MaterialTicker === 'AEF') ? '#d9534f' : '#eee'} img={'planet'}/></div>
        <div className={'planet-name'}>{planet.PlanetName}</div>
        <div>{[system?.Name, planet.FactionName || <em>No Faction</em>].filter(Boolean).join(' / ')}</div>
      </div>
      <div className={'tile-break'}/>
      {siteData && (
      <>
      <div className={'form-component passive'}>
        <label className={''}>Base</label>
        <div className={'input'}><div className={'static'} style={{display:'flex',flexDirection:'row',justifyContent:'right'}}>
          {Object.entries(siteData.io?.mats||{}).filter(m => m[1] < 0).map(m => ({ t: m[0], a: m[1], m: (siteData.materials||{})[m[0]] })).map((m, k) => (
            <Icon key={k} size={33} cat={m.m.CategoryName} ticker={m.m.Ticker} inset={(m.a||0).toFixed(1)+'/d'}/>
          ))}
        </div><div className={'static'} style={{display:'flex',flexDirection:'row',justifyContent:'right'}}>
          {Object.entries(siteData.io?.mats||{}).filter(m => m[1] > 0).map(m => ({ t: m[0], a: m[1], m: (siteData.materials||{})[m[0]] })).map((m, k) => (
            <Icon key={k} size={33} cat={m.m.CategoryName} ticker={m.m.Ticker} inset={(m.a||0).toFixed(1)+'/d'}/>
          ))}
        </div></div>
      </div>
      <div className={'tile-break'}/>
      </>
      )}
      <div className={'tile-subsection stack-horiz'}>
      <div className={'form-component passive'}>
        <label className={''}>Pioneers</label>
        <div className={'input'}><div className={'static'}>{planet.CurrentInfrastructure?.InfrastructureReport.NextPopulationPioneer || '--'}</div></div>
      </div>
      <div className={'form-component passive'}>
        <label className={''}>Settlers</label>
        <div className={'input'}><div className={'static'}>{planet.CurrentInfrastructure?.InfrastructureReport.NextPopulationSettler || '--'}</div></div>
      </div>
        <div className={'form-component passive'}>
          <label className={''}>Technicians</label>
          <div className={'input'}><div className={'static'}>{planet.CurrentInfrastructure?.InfrastructureReport.NextPopulationTechnician || '--'}</div></div>
        </div>
        <div className={'form-component passive'}>
          <label className={''}>Engineers</label>
          <div className={'input'}><div className={'static'}>{planet.CurrentInfrastructure?.InfrastructureReport.NextPopulationEngineer || '--'}</div></div>
        </div>
        <div className={'form-component passive'}>
          <label className={''}>Scientists</label>
          <div className={'input'}><div className={'static'}>{planet.CurrentInfrastructure?.InfrastructureReport.NextPopulationScientist || '--'}</div></div>
        </div>
      </div>
      <div className={'tile-break'}/>
      <div className={'form-component passive'}>
        <label className={''}>Governor</label>
        <div className={'input'}><div className={'static'}>{planet.GovernorId ? <>[{planet.GovernorCorporationCode}] {planet.GovernorUserName}<br/><span className={'type-small text-secondary'}>{planet.GovernorCorporationName}</span></> : '--'}</div></div>
      </div>
      <div className={'form-component passive'}>
        <label className={''}>Build Costs</label>
        <div className={'input'}><div className={'static'}><div style={{display:'flex',flexDirection:'row'}}>{costs.map(c => (
          <div key={c.data.Ticker} style={{margin:'2px'}}><Icon key={c.data.Ticker} size={33} cat={c.data.CategoryName} ticker={c.data.Ticker} inset={c.count}/></div>
        ))}</div></div></div>
      </div>
      <div className={'form-component passive'}>
        <label className={''}>Resources</label>
        <div className={'input'}><div className={'static'}><div style={{display:'flex',flexDirection:'row'}}>{prods.map(c => (
          <div key={c.data.Ticker} style={{margin:'2px'}}><Icon key={c.data.Ticker} size={36} cat={c.data.CategoryName} ticker={c.data.Ticker} inset={daily(c).toFixed(1) + '/d'}/></div>
        ))}</div></div></div>
      </div>
    </div>
  ) : null;
}
