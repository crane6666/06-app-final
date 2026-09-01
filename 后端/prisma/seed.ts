/**
 * 数据库种子：清空业务表后，从 seed-data.json（由前端 data.ts 导出）重建全部数据。
 * 运行：npm run db:seed
 */
import { PrismaClient } from '@prisma/client';
import { readFileSync } from 'fs';
import path from 'path';

const prisma = new PrismaClient();

interface SeedData {
  categories: { id: string; name: string; color?: string; sort: number }[];
  gates: {
    id: string; name: string; shortName: string; number: string; location: string;
    campus: string; description: string; latitude: number; longitude: number; sort: number;
  }[];
  buildings: {
    id: string; gateId: string; direction: string; name: string; description?: string;
    accentColor?: string; latitude: number; longitude: number; sort: number;
  }[];
  floors: {
    id: string; buildingId: string; floor: number; floorName: string; color?: string; sort: number;
  }[];
  pois: {
    id: string; name: string; description?: string; price?: string; recommend?: string;
    source?: string; tags?: string; images?: string; latitude?: number; longitude?: number;
    categoryId: string; direction?: string; gateId?: string; buildingId?: string; floorId?: string;
  }[];
  promotions: {
    brand: string; day: string; deal: string; type: string; note?: string | null;
    dayGroup: string; sort: number;
  }[];
}

async function main() {
  const data: SeedData = JSON.parse(readFileSync(path.resolve(__dirname, 'seed-data.json'), 'utf-8'));

  // 外键依赖顺序清空
  await prisma.routeStop.deleteMany();
  await prisma.route.deleteMany();
  await prisma.checkIn.deleteMany();
  await prisma.favorite.deleteMany();
  await prisma.comment.deleteMany();
  await prisma.pOI.deleteMany();
  await prisma.floor.deleteMany();
  await prisma.building.deleteMany();
  await prisma.gate.deleteMany();
  await prisma.promotion.deleteMany();
  await prisma.category.deleteMany();

  for (const c of data.categories) {
    await prisma.category.create({ data: { id: c.id, name: c.name, color: c.color, sort: c.sort } });
  }
  for (const g of data.gates) {
    await prisma.gate.create({ data: g });
  }
  for (const b of data.buildings) {
    await prisma.building.create({
      data: {
        id: b.id, gateId: b.gateId, direction: b.direction, name: b.name,
        description: b.description ?? null, accentColor: b.accentColor ?? null,
        latitude: b.latitude, longitude: b.longitude, sort: b.sort,
      },
    });
  }
  for (const f of data.floors) {
    await prisma.floor.create({
      data: {
        id: f.id, buildingId: f.buildingId, floor: f.floor, floorName: f.floorName,
        color: f.color ?? null, sort: f.sort,
      },
    });
  }
  for (const p of data.pois) {
    await prisma.pOI.create({
      data: {
        id: p.id, name: p.name, description: p.description ?? null, price: p.price ?? null,
        recommend: p.recommend ?? null, source: p.source ?? null, tags: p.tags ?? null,
        images: p.images ?? null,
        latitude: p.latitude ?? null, longitude: p.longitude ?? null,
        categoryId: p.categoryId, gateId: p.gateId ?? null,
        buildingId: p.buildingId ?? null, floorId: p.floorId ?? null,
        direction: p.direction ?? null,
      },
    });
  }
  for (const pr of data.promotions) {
    await prisma.promotion.create({
      data: {
        brand: pr.brand, day: pr.day, deal: pr.deal, type: pr.type,
        note: pr.note ?? null, dayGroup: pr.dayGroup, sort: pr.sort,
      },
    });
  }

  console.log(
    `种子完成: ${data.categories.length} 分类, ${data.gates.length} 校门, ${data.buildings.length} 建筑, ` +
    `${data.floors.length} 楼层, ${data.pois.length} 店铺, ${data.promotions.length} 优惠`
  );
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
