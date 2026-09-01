const { PrismaClient } = require('@prisma/client');
const fs = require('fs');
const path = require('path');
const iconv = require('iconv-lite');

const prisma = new PrismaClient();

const categoryMap = {
  '吃': { name: '美食', icon: '🍜', color: '#FF6B6B', sort: 1 },
  '喝': { name: '饮品', icon: '🧋', color: '#4ECDC4', sort: 2 },
  '玩': { name: '游玩', icon: '🎡', color: '#45B7D1', sort: 3 },
  '乐': { name: '娱乐', icon: '🎮', color: '#96CEB4', sort: 4 },
  '生活': { name: '生活', icon: '🏠', color: '#FFEAA7', sort: 5 },
  '优惠活动': { name: '优惠', icon: '💰', color: '#DDA0DD', sort: 6 },
};

function parseCSV(line) {
  const result = [];
  let current = '';
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const c = line[i];
    if (c === '"') inQuotes = !inQuotes;
    else if (c === ',' && !inQuotes) {
      result.push(current.trim());
      current = '';
    } else {
      current += c;
    }
  }
  result.push(current.trim());
  return result;
}

async function main() {
  console.log('🌱 开始导入 CSV 数据...');

  const categories = {};
  for (const [key, val] of Object.entries(categoryMap)) {
    const cat = await prisma.category.upsert({
      where: { name: val.name },
      update: {},
      create: val
    });
    categories[key] = cat.id;
    console.log('✅ ' + val.name);
  }

  const buf = fs.readFileSync(path.join(__dirname, '..', 'data.csv'));
  const content = iconv.decode(buf, 'gbk');
  const lines = content.split('\n').filter(l => l.trim());

  let imported = 0;
  let skipped = 0;

  for (let i = 1; i < lines.length; i++) {
    const p = parseCSV(lines[i]);
    const name = p[1] ? p[1].trim() : '';
    const catKey = p[2] ? p[2].trim() : '';
    const addr = p[3] ? p[3].trim() : null;
    const price = p[5] ? p[5].trim() : null;
    const spec = p[6] ? p[6].trim() : null;
    const reason = p[7] ? p[7].trim() : null;
    const source = p[8] ? p[8].trim() : null;

    if (!name || !catKey || !categories[catKey]) {
      skipped++;
      continue;
    }

    const tags = [spec, source].filter(Boolean).join(',');
    const desc = [reason, source].filter(Boolean).join(' | ');

    await prisma.pOI.create({
      data: {
        name: name,
        address: addr,
        price: price,
        tags: tags || null,
        description: desc || null,
        latitude: 39.93 + (Math.random() - 0.5) * 0.03,
        longitude: 119.53 + (Math.random() - 0.5) * 0.03,
        categoryId: categories[catKey],
        isActive: true
      }
    });
    imported++;
    if (imported % 20 === 0) {
      console.log('⏳ ' + imported + '/' + (lines.length - 1));
    }
  }

  console.log('');
  console.log('✅ 完成！导入: ' + imported + ', 跳过: ' + skipped);

  const cats = await prisma.category.findMany({
    include: { _count: { select: { pois: true } } }
  });
  cats.forEach(c => console.log('   ' + c.name + ': ' + c._count.pois + ' 条'));
}

main()
  .catch(e => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());