/**
 * 一次性数据导出脚本：把前端 src/data.ts 的全部数据转成 seed-data.json，
 * 供 prisma/seed.ts 入库。数据改动时先改前端 data.ts，再运行：
 *   npm run seed:generate（见 package.json）
 */
import { writeFileSync } from 'fs';
import path from 'path';
import { GATES, PROMOTIONS, CATEGORIES } from '../../前端/src/data';

interface SeedPoi {
  id: string;
  name: string;
  description?: string;
  price?: string;
  recommend?: string;
  source?: string;
  tags?: string;
  images?: string;
  latitude?: number;
  longitude?: number;
  categoryId: string;
  direction?: string;
  gateId?: string;
  buildingId?: string;
  floorId?: string;
}

function slug(name: string): string {
  return name.replace(/\s+/g, '');
}

const buildings: unknown[] = [];
const floors: unknown[] = [];
const pois: SeedPoi[] = [];

GATES.forEach((gate, gi) => {
  (['insideBuildings', 'outsideBuildings'] as const).forEach((key) => {
    const direction = key === 'insideBuildings' ? 'inside' : 'outside';
    gate[key].forEach((building, bi) => {
      buildings.push({
        id: building.id,
        gateId: gate.id,
        direction,
        name: building.name,
        description: building.description,
        accentColor: building.accentColor,
        latitude: building.lat,
        longitude: building.lng,
        sort: bi,
      });
      building.floors.forEach((floor, fi) => {
        const floorId = `${building.id}-f${fi + 1}`;
        floors.push({
          id: floorId,
          buildingId: building.id,
          floor: floor.floor,
          floorName: floor.floorName,
          color: floor.color,
          sort: fi,
        });
        floor.shops.forEach((shop) => {
          pois.push({
            id: `${building.id}-f${fi + 1}-${slug(shop.name)}`,
            name: shop.name,
            description: shop.description,
            price: shop.price,
            recommend: shop.recommend,
            source: shop.source,
            tags: shop.tags?.join(','),
            images: shop.photo,
            latitude: shop.lat,
            longitude: shop.lng,
            categoryId: shop.category,
            direction,
            gateId: gate.id,
            buildingId: building.id,
            floorId,
          });
        });
      });
    });
  });

  gate.insideSpots.forEach((shop) => {
    pois.push({
      id: `${gate.id}-in-${slug(shop.name)}`,
      name: shop.name,
      description: shop.description,
      recommend: shop.recommend,
      tags: shop.tags?.join(','),
      images: shop.photo,
      latitude: shop.lat,
      longitude: shop.lng,
      categoryId: shop.category,
      direction: 'inside',
      gateId: gate.id,
    });
  });
  gate.outsideSpots.forEach((shop) => {
    pois.push({
      id: `${gate.id}-out-${slug(shop.name)}`,
      name: shop.name,
      description: shop.description,
      recommend: shop.recommend,
      tags: shop.tags?.join(','),
      images: shop.photo,
      latitude: shop.lat,
      longitude: shop.lng,
      categoryId: shop.category,
      direction: 'outside',
      gateId: gate.id,
    });
  });
  void gi;
});

const payload = {
  categories: CATEGORIES.map((c, i) => ({ id: c.id, name: c.name, color: c.color, sort: i })),
  gates: GATES.map((g, i) => ({
    id: g.id,
    name: g.name,
    shortName: g.shortName,
    number: g.number,
    location: g.location,
    campus: g.campus,
    description: g.description,
    latitude: g.lat,
    longitude: g.lng,
    sort: i,
  })),
  buildings,
  floors,
  pois,
  promotions: PROMOTIONS.map((p, i) => ({
    brand: p.brand,
    day: p.day,
    deal: p.deal,
    type: p.type,
    note: p.note ?? null,
    dayGroup: p.dayGroup,
    sort: i,
  })),
};

const out = path.resolve(__dirname, 'seed-data.json');
writeFileSync(out, JSON.stringify(payload, null, 2), 'utf-8');
console.log(
  `导出完成: ${payload.gates.length} 校门, ${payload.buildings.length} 建筑, ${payload.floors.length} 楼层, ${payload.pois.length} 店铺/散点, ${payload.promotions.length} 优惠`
);
