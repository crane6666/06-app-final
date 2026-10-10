import type { Gate, Building, Floor, Shop } from '../data';
import type { ApiGate, ApiBuilding, ApiPoi } from './types';

/** API POI → 前端 Shop（emoji 在新版界面中不再使用，统一置空） */
export function toShop(poi: ApiPoi): Shop {
  return {
    id: poi.id,
    name: poi.name,
    category: (poi.categoryId as Shop['category']) ?? 'use',
    emoji: '',
    description: poi.description ?? '',
    recommend: poi.recommend ?? '',
    price: poi.price ?? undefined,
    source: poi.source ?? undefined,
    tags: poi.tags ? poi.tags.split(',') : undefined,
    photo: poi.images ?? undefined,
    lat: poi.latitude ?? undefined,
    lng: poi.longitude ?? undefined,
    lastVerifiedAt: poi.lastVerifiedAt ?? null,
  };
}

function toFloor(f: ApiBuilding['floors'][number]): Floor {
  return {
    floor: f.floor,
    floorName: f.floorName,
    color: f.color ?? '#888',
    shops: f.pois.map(toShop),
  };
}

function toBuilding(b: ApiBuilding): Building {
  return {
    id: b.id,
    name: b.name,
    emoji: '',
    description: b.description ?? '',
    accentColor: b.accentColor ?? '#888',
    lat: b.latitude,
    lng: b.longitude,
    floors: b.floors.map(toFloor),
  };
}

/** API Gate → 前端 Gate（按 direction 拆分校内/校外） */
export function toGate(g: ApiGate): Gate {
  const insideBuildings = g.buildings.filter((b) => b.direction === 'inside').map(toBuilding);
  const outsideBuildings = g.buildings.filter((b) => b.direction === 'outside').map(toBuilding);
  const insideSpots = g.spots.filter((s) => s.direction !== 'outside').map(toShop);
  const outsideSpots = g.spots.filter((s) => s.direction === 'outside').map(toShop);
  return {
    id: g.id,
    name: g.name,
    shortName: g.shortName,
    number: g.number,
    location: g.location,
    campus: g.campus as Gate['campus'],
    emoji: '',
    description: g.description,
    lat: g.latitude,
    lng: g.longitude,
    insideBuildings,
    outsideBuildings,
    insideSpots,
    outsideSpots,
  };
}
