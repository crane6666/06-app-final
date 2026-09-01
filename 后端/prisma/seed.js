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

async function main() {
  console.log('🌱 开始导入...');

  // 1. 创建分类
  const categories = {};
  for (const [key, value] of Object.entries(categoryMap)) {
    const cat = await prisma.category.upsert({
      where: { name: value.name }, update: {}, create: value,
    });
    categories[key] = cat.id;
    console.log(`✅ ${value.name}`);
  }

  // 2. 读取 CSV（GBK编码）
  const csvPath = path.join(__dirname, '..', 'data.csv');
  const buffer = fs.readFileSync(csvPath);
  const content = iconv.decode(buffer, 'gbk');

  const lines = content.split('\n').filter(l => l.trim());
  let imported = 0;

  // 跳过表头，从第3行开始
  for (let i = 2; i < lines.length; i++) {
    const parts = lines[i].split(',').map(s => s.trim());
    const name = parts[1];
    const catKey = parts[2];
    const address = parts[3] || null;
    const price = parts[5] || null;
    const specialty = parts[6] || null;
    const reason = parts[7] || null;
    const source = parts[8] || null;

    if (!name || !catKey) continue;
    const catId = categories[catKey];
    if (!catId) continue;

    const tags = [specialty, source].filter(Boolean).join(',') || null;
    const description = [reason, source].filter(Boolean).join(' | ') || null;

    try {
      await prisma.pOI.create({
        data: {
          name, description, address, price, tags,
          latitude: 39.93 + (Math.random() - 0.5) * 0.03,
          longitude: 119.53 + (Math.random() - 0.5) * 0.03,
          categoryId: catId, isActive: true,
        },
      });
      imported++;
    } catch (e) {}
  }

  console.log(`\n✅ 导入完成: ${imported} 条`);
}

main()
  .catch(e => { console.error(e); process.exit(1); })
  .finally(async () => { await prisma.$disconnect(); });