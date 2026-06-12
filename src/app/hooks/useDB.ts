import { IDBPDatabase } from 'idb';
import { useCallback, useEffect, useState } from 'react';
import { StorageData } from '../../data/models/StorageData';
import { connecting, initializing, loading, loadingMessage, loadingState } from '../../features/app/appSlice';
import { InfrastructureService } from '../../services/extended/services/InfrastructureService';
import {
  BuildingService, ExchangeService,
  MaterialService,
  PlanetService,
  Recipe_MinimalRecipe,
  RecipesService, SystemstarsService, SitesService, ShipService, ProductionService, WorkforceService, StorageService
} from '../../services/openapi';
import {
  BuildingData,
  CXListingData, FlightData,
  MaterialData,
  PlanetData,
  ProductionData,
  ShipData,
  SiteData,
  SystemData, WorkforceData
} from '../../data/models';
import { initDB, NadirDBSchema, NadirDBStoreName, SectorData } from '../../data/db';
import { useAppDispatch, useAppSelector } from '../hooks';
import { asyncForEach } from '../util/array';

const DATA_TIMEOUT = {
  'sectors': 7 * 24 * 60 * 60 * 1000, // weekly
  'systems': 7 * 24 * 60 * 60 * 1000, // weekly
  'planets': 24 * 60 * 60 * 1000, // daily
  'recipes': 7 * 24 * 60 * 60 * 1000, // weekly
  'buildings': 7 * 24 * 60 * 60 * 1000, // weekly
  'materials': 7 * 24 * 60 * 60 * 1000, // weekly
  'cx': 60 * 60 * 1000, // hourly
  'sites': 60 * 60 * 1000, // hourly
  'storage': 60 * 60 * 1000, // hourly
  'production': 60 * 60 * 1000, // hourly
  'workforce': 60 * 60 * 1000, // hourly
  'ships': 60 * 60 * 1000, // hourly
  'flights': 60 * 60 * 1000, // hourly
}

let DB: IDBPDatabase<NadirDBSchema>;

type NadirDBUpdater = (store: 'all' | NadirDBStoreName | NadirDBStoreName[], force?: boolean) => Promise<void>

export type DBRunnable = (db: IDBPDatabase<NadirDBSchema>) => Promise<void>;


export const useDB = (runDB: DBRunnable|undefined = undefined, updateFirst: boolean = false): [IDBPDatabase<NadirDBSchema> | undefined, NadirDBUpdater] => {
  const dispatch = useAppDispatch();
  const [db, setDb] = useState<IDBPDatabase<NadirDBSchema> | undefined>(DB);

  const isLoggedIn = useAppSelector(state => !!state.auth.token)
  const username = useAppSelector(state => state.auth.username)

  const updateDB = useCallback<NadirDBUpdater>(async (store, force = false) => {
    if (db) {
      // fetch the API data to get the store up to date
      const stores = typeof store === 'string' ? [store] : store;
      const now = (new Date()).getTime();
      console.log('running update...', stores);
      dispatch(loading(true));
      dispatch(loadingMessage('Loading Data...'));
      if (stores.indexOf('sectors') > -1 || store === 'all') {
        dispatch(loadingMessage('Loading Sectors...'));
        const lu = await db.get('lastUpdated', 'sectors') || 0;
        if ((lu < now - DATA_TIMEOUT['sectors']) || force) {
          // get planets from api
          try {
            const systems = await SystemstarsService.getSystemstarsService1();
            systems.forEach((s: SectorData) => s.SectorId ? db.put('sectors', s) : console.log('no sectorid', s));
            await db.put('lastUpdated', now, 'sectors');
          } catch(e) {
            dispatch(loadingMessage('Error: '+e.toString()))
            throw e;
          }
        }
      }
      if (stores.indexOf('systems') > -1 || store === 'all') {
        dispatch(loadingMessage('Loading Systems...'));
        const lu = await db.get('lastUpdated', 'systems') || 0;
        if ((lu < now - DATA_TIMEOUT['systems']) || force) {
          // get planets from api
          try {
            const systems = await SystemstarsService.getSystemstarsService();
            systems.forEach((s: SystemData) => s.SystemId ? db.put('systems', s) : console.log('no systemid', s));
            await db.put('lastUpdated', now, 'systems');
          } catch(e) {
            dispatch(loadingMessage('Error: '+e.toString()))
            throw e;
          }
        }
      }
      if (stores.indexOf('planets') > -1 || store === 'all') {
        dispatch(loadingMessage('Loading Planets...'));
        const lu = await db.get('lastUpdated', 'planets') || 0;
        if ((lu < now - DATA_TIMEOUT['planets']) || force) {
          // get planets from api
          try {
            const planets = await PlanetService.getPlanetService1();
            const planets_infra = await InfrastructureService.getAllInfrastructure();
            const tx = db.transaction('planets', 'readwrite');
            if(tx.store) {
              await tx.store.clear();
              await asyncForEach(planets, async (p: PlanetData) => {
                const infra = planets_infra.find(i => i.PopulationId === p.PopulationId);
                if (infra) {
                  p.CurrentInfrastructure = infra;
                  p.CurrentTotalPopulation = (infra.InfrastructureReport.NextPopulationPioneer || 0)
                    + (infra.InfrastructureReport.NextPopulationSettler || 0)
                    + (infra.InfrastructureReport.NextPopulationTechnician || 0)
                    + (infra.InfrastructureReport.NextPopulationEngineer || 0)
                    + (infra.InfrastructureReport.NextPopulationScientist || 0);
                  console.log(p.PlanetName, p.CurrentTotalPopulation)
                } else {
                  // console.log('did not find infra for ',p.PlanetName, p.PopulationId, planets_infra.length)
                }
                p.PlanetId ? await tx.store.put(p) : console.log('no planetid', p)
              });
              await tx.done;
            }
            await db.put('lastUpdated', now, 'planets');
          } catch(e) {
            dispatch(loadingMessage('Error: '+e.toString()))
            throw e;
          }
        }
      }
      if (stores.indexOf('recipes') > -1 || store === 'all') {
        dispatch(loadingMessage('Loading Recipes...'));
        const lu = await db.get('lastUpdated', 'recipes') || 0;
        if ((lu < now - DATA_TIMEOUT['recipes']) || force) {
          // get planets from api
          try {
            console.log('trying recipes')
            const recipes = await RecipesService.getRecipesService1();
            recipes.forEach((r: Recipe_MinimalRecipe) => r.RecipeName ? db.put('recipes', r) : console.log('no recipeid', r));
            await db.put('lastUpdated', now, 'recipes');
            console.log('finished recipes', recipes[0], now)
          } catch(e) {
            console.log('failed reciped', e);
            dispatch(loadingMessage('Error: '+e.toString()))
            throw e;
          }
        }
      }
      if (stores.indexOf('buildings') > -1 || store === 'all') {
        dispatch(loadingMessage('Loading Buildings...'));
        const lu = await db.get('lastUpdated', 'buildings') || 0;
        if ((lu < now - DATA_TIMEOUT['buildings']) || force) {
          // get planets from api
          try {
            const buildings = await BuildingService.getBuildingService();
            buildings.forEach((b: BuildingData) => b.Ticker ? db.put('buildings', b) : console.log('no buildingid', b));
            await db.put('lastUpdated', now, 'buildings');
          } catch(e) {
            dispatch(loadingMessage('Error: '+e.toString()))
            throw e;
          }
        }
      }
      if (stores.indexOf('materials') > -1 || store === 'all') {
        dispatch(loadingMessage('Loading Materials...'));
        const lu = await db.get('lastUpdated', 'materials') || 0;
        if ((lu < now - DATA_TIMEOUT['materials']) || force) {
          // get planets from api
          try {
            const materials = await MaterialService.getMaterialService();
            const tx = await db.transaction('materials', 'readwrite');
            if(tx.store) {
              await asyncForEach(materials, async (m: MaterialData) => m.MatId ? await tx.store.put(m) : console.log('no matid', m));
              await tx.done;
            }
            await db.put('lastUpdated', now, 'materials');
          } catch(e) {
            dispatch(loadingMessage('Error: '+e.toString()))
            throw e;
          }
        }
      }
      if (stores.indexOf('cx') > -1 || store === 'all') {
        dispatch(loadingMessage('Loading CX Data...'));
        const lu = await db.get('lastUpdated', 'cx') || 0;
        if ((lu < now - DATA_TIMEOUT['cx']) || force) {
          // get planets from api
          try {
            const cx = await ExchangeService.getExchangeService2();
            cx.forEach((l: CXListingData) => l.CXDataModelId ? db.put('cx', l) : console.log('no data id', l));
            await db.put('lastUpdated', now, 'cx');
          } catch(e) {
            dispatch(loadingMessage('Error: '+e.toString()))
            throw e;
          }
        }
      }
      if(username && isLoggedIn) {
        if (stores.indexOf('sites') > -1 || store === 'all') {
          dispatch(loadingMessage('Loading Site Data...'));
          const lu = await db.get('lastUpdated', 'sites') || 0;
          if ((lu < now - DATA_TIMEOUT['cx']) || force) {
            // get planets from api
            try {
              const sites = await SitesService.getSitesService(username);
              sites.Sites.forEach((s: SiteData) => s.SiteId ? db.put('sites', s) : console.log('no data id', s));
              await db.put('lastUpdated', now, 'sites');
            } catch (e) {
              dispatch(loadingMessage('Error: ' + e.toString()))
              throw e;
            }
          }
        }
        if (stores.indexOf('production') > -1 || store === 'all') {
          dispatch(loadingMessage('Loading Production Data...'));
          const lu = await db.get('lastUpdated', 'production') || 0;
          if ((lu < now - DATA_TIMEOUT['cx']) || force) {
            // get planets from api
            try {
              const production = await ProductionService.getProductionService(username);
              production.forEach((s: ProductionData) => s.SiteId ? db.put('production', s) : console.log('no data id', s));
              await db.put('lastUpdated', now, 'production');
            } catch (e) {
              dispatch(loadingMessage('Error: ' + e.toString()))
              throw e;
            }
          }
        }
        if (stores.indexOf('workforce') > -1 || store === 'all') {
          dispatch(loadingMessage('Loading Workforce Data...'));
          const lu = await db.get('lastUpdated', 'workforce') || 0;
          if ((lu < now - DATA_TIMEOUT['cx']) || force) {
            // get planets from api
            try {
              const workforce = await WorkforceService.getWorkforceService(username);
              workforce.forEach((s: WorkforceData) => s.SiteId ? db.put('workforce', s) : console.log('no data id', s));
              await db.put('lastUpdated', now, 'workforce');
            } catch (e) {
              dispatch(loadingMessage('Error: ' + e.toString()))
              throw e;
            }
          }
        }
        if (stores.includes('ships') || store === 'all') {
          dispatch(loadingMessage('Loading Ship Data...'));
          const lu = await db.get('lastUpdated', 'ships') || 0;
          if ((lu < now - DATA_TIMEOUT['cx']) || force) {
            // get planets from api
            try {
              const ships = await ShipService.getShipService(username);
              ships.Ships.forEach((s: ShipData) => s.ShipId ? db.put('ships', s) : console.log('no fargin data id', s));
              await db.put('lastUpdated', now, 'ships');
            } catch (e) {
              dispatch(loadingMessage('Error: ' + e.toString()))
              throw e;
            }
          }
        }
        if (stores.includes('storage') || store === 'all') {
          dispatch(loadingMessage('Loading Storage Data...'));
          const lu = await db.get('lastUpdated', 'storage') || 0;
          if ((lu < now - DATA_TIMEOUT['storage']) || force) {
            // get storage from api
            try {
              const storage = await StorageService.getStorageService(username);
              storage.forEach((s: StorageData) => s.StorageId ? db.put('storage', s) : console.log('no fargin data id', s));
              await db.put('lastUpdated', now, 'storage');
            } catch (e) {
              dispatch(loadingMessage('Error: ' + e.toString()))
              throw e;
            }
          }
        }
        if (stores.includes('flights') || store === 'all') {
          dispatch(loadingMessage('Loading Flights Data...'));
          const lu = await db.get('lastUpdated', 'flights') || 0;
          if ((lu < now - DATA_TIMEOUT['flights']) || force) {
            // get flights from api
            try {
              const flights = await ShipService.getShipService2(username);
              flights.Flights.forEach((s: FlightData) => s.FlightId ? db.put('flights', s) : console.log('no fargin data id', s));
              await db.put('lastUpdated', now, 'flights');
            } catch (e) {
              dispatch(loadingMessage('Error: ' + e.toString()))
              throw e;
            }
          }
        }
      }
      dispatch(loadingState({loading: false, loadingMessage: undefined, loadingPercent: undefined}));
    } else {
      console.log('no db yet...');
    }
  }, [dispatch, db, isLoggedIn, username]);

  useEffect(() => {
    if(!DB) {
      dispatch(loadingState({loading: true, loadingMessage: 'initializing database...'}));
      initDB().then(d => {
        setDb(d);
        DB = d;
        dispatch(loadingState({loading: false, loadingMessage: undefined}));
      });
    }
  }, [dispatch]);

  useEffect(() => {
    if(db && runDB && !LOADING) {
      dispatch(connecting(false));
      LOADING = true;
      if(updateFirst) {
        console.log('should be updating');
        dispatch(initializing(true));
        updateDB('all').then(() => runDB(db).then(() => {
          dispatch(initializing(false));
          LOADING = false;
        }));
      } else {
        runDB(db).then(() => LOADING = false);
      }
    } else if(!db) {
      dispatch(connecting(true));
    }
  }, [dispatch, runDB, db, updateFirst, updateDB])

  return [db, updateDB];
}

let LOADING = false;
