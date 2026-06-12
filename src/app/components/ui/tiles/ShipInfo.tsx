import React, { FC, useState } from 'react';
import { NadirDB } from '../../../../data/db';
import {
  ShipData,
} from '../../../../data/models';
import { StorageNames, storeOrder } from '../../../../data/models/StorageData';
import { Inventory, InventoryGroup } from '../../../../data/objects/inventory';
import { useDBEffect } from '../../../hooks';
import { asyncForEach } from '../../../util/array';
import { Icon } from '../Icon';
import { SpriteIcon } from '../icon/SpriteIcon';

const getInv = async (db: NadirDB, address: string): Promise<InventoryGroup> => {
  const igrp: InventoryGroup = {stores: []};
  const invs = await db.getAllFromIndex('storage', 'address', address);
  const t = await db.transaction('materials', 'readonly');
  await asyncForEach(invs, async inv => {
    const newInv: Inventory = {name: StorageNames[inv.Type], items: [] }
    await asyncForEach(inv.StorageItems, async si => {
      const mat = await t.store.get(si.MaterialId);
      newInv.items.push({...si, mat})
      console.log(si, mat);
    })
    igrp.stores.push(newInv);
  })
  await t.done;
  igrp.stores.sort((a, b) => storeOrder[a.name] - storeOrder[b.name]);
  return igrp;
}

export const ShipInfo: FC<{ship: ShipData|string}> = ({ship: propShip}) => {
  const [ship, setShip] = useState<ShipData|undefined>();
  const [inv, setInv] = useState<InventoryGroup|undefined>();

  useDBEffect(async db => {
    let p: ShipData|undefined;
    if(typeof propShip === 'string') {
      p = await db.get('ships', propShip);
      if(!p) {
        p = await db.getFromIndex('ships', 'name', propShip);
      }
    } else if(propShip) {
      p = propShip as ShipData;
    }
    if(p) {
      setShip(p);
    }
  }, [propShip]);

  useDBEffect(async db => {
    if(ship) {
      setInv(await getInv(db, ship.ShipId));
      // do any additional lookups for inventory and crap
    }
  }, [ship]);


  return ship ? (
    <div className={'ship-info form'}>
      <div className={'ship-title'}>
        <div style={{float: 'left', marginRight: '.2rem'}}>
          <SpriteIcon color={'#f0ad4e'} size={40} img={ship.FlightId ? 'shipInTransit' : 'shipStationary'}/>
        </div>
        <div className={'ship-name'}>{ship.Name}</div>
        <div>{ship.Registration}</div>
      </div>
      <div className={'tile-break'}/>
      {inv?.stores?.map((s, idx) => (
        <div key={idx}>
          <div>{s.name}</div>
          <div style={{display:'flex'}}>
            {s.items.map(i => (
              <div key={i.mat?.Ticker}>
              <Icon size={33} cat={i.mat?.CategoryName} ticker={i.mat?.Ticker} inset={i.MaterialAmount}/>
              </div>
            ))}
          </div>
        </div>
      ))}
      <pre>
        {JSON.stringify(ship, null, '  ')}
      </pre>
    </div>
  ) : null;
}
