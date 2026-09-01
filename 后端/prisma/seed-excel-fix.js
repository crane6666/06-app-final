const { PrismaClient } = require('@prisma/client');
const ExcelJS = require('exceljs');
const fs = require('fs');
const path = require('path');

const prisma = new PrismaClient();

function parseStars(stars) {
  if (!stars) return 0;
  return (stars.toString().match(/★/g) || []).length;
}

function guessCategory(name, address) {
  const text = (name + ' ' + (address || '')).toLowerCase();
  if (text.includes('奶茶') || text.includes('咖啡') || text.includes('饮品')) return '喝';
  if (text.includes('景区') || text.includes('公园') || text.includes('花园')) return '玩';
  return '吃';
}

async function main() {
  console.log('📖 读取 Excel 并提取图片...');

  if (!fs.existsSync('uploads')) fs.mkdirSync('uploads');

  const workbook = new ExcelJS.Workbook();
  await workbook.xlsx.readFile(path.join(__dirname, '..', '秦皇岛美食锦囊.xlsx'));
  const worksheet = workbook.getWorksheet(1);

  // 提取图片 - 使用整数行号
  const rowImages = {};
  const images = worksheet.getImages();
  console.log('📸 Excel 中共有 ' + images.length + ' 张嵌入式图片');

  for (const image of images) {
    // 获取图片所在的整数行号
    const tlRow = image.range.tl ? Math.round(image.range.tl.row) + 1 : 0;
    const brRow = image.range.br ? Math.round(image.range.br.row) + 1 : 0;
    const row = tlRow || brRow; // 取整数行号

    const media = workbook.model.media.find(m => m.index === image.imageId);
    
    if (media && media.buffer && row > 0) {
      const ext = media.extension || 'png';
      const filename = 'poi-' + Date.now() + '-' + Math.round(Math.random() * 10000) + '.' + ext;
      const filepath = path.join('uploads', filename);
      
      fs.writeFileSync(filepath, media.buffer);
      
      // 使用整数行号
      rowImages[row] = '/uploads/' + filename;
      console.log('  📸 提取图片: 第' + row + '行 -> ' + filename);
    }
  }

  console.log('📊 共提取 ' + Object.keys(rowImages).length + ' 张图片');
  console.log('行号映射:', Object.keys(rowImages).sort((a,b)=>a-b).map(k => k + '行').join(', '));

  // 准备分类
  const categories = {
    '吃': await prisma.category.upsert({
      where: { name: '美食' }, update: {}, create: { name: '美食', icon: '🍜', color: '#FF6B6B', sort: 1 }
    }),
    '喝': await prisma.category.upsert({
      where: { name: '饮品' }, update: {}, create: { name: '饮品', icon: '🧋', color: '#4ECDC4', sort: 2 }
    }),
    '玩': await prisma.category.upsert({
      where: { name: '游玩' }, update: {}, create: { name: '游玩', icon: '🎡', color: '#45B7D1', sort: 3 }
    })
  };

  // 读取文字数据并导入
  let imported = 0;
  let withImg = 0;
  let noImg = 0;

  worksheet.eachRow((row, rowNumber) => {
    if (rowNumber === 1) return; // 跳过表头

    const name = row.getCell(1).value;
    if (!name) return;

    const stars = row.getCell(2).value;
    const address = row.getCell(3).value;
    const reason = row.getCell(4).value;
    const note = row.getCell(5).value;
    
    // 用整数行号匹配图片
    const imagePath = rowImages[rowNumber] || null;

    const catKey = guessCategory(name, address);
    const rating = parseStars(stars);

    // 异步导入
    prisma.pOI.create({
      data: {
        name: name.toString().trim(),
        description: reason ? reason.toString().trim() : null,
        address: address ? address.toString().trim() : null,
        price: null,
        tags: note ? note.toString().trim() : null,
        images: imagePath,  // 关键：使用整数行号匹配的图片
        avgRating: rating,
        reviewCount: 0,
        latitude: 39.93 + (Math.random() - 0.5) * 0.03,
        longitude: 119.53 + (Math.random() - 0.5) * 0.03,
        categoryId: categories[catKey].id,
        isActive: true,
      }
    }).then(() => {
      imported++;
      if (imagePath) {
        withImg++;
        console.log('✅ [有图] 第' + rowNumber + '行: ' + name);
      } else {
        noImg++;
        console.log('⭕ [暂无] 第' + rowNumber + '行: ' + name);
      }
    }).catch((err) => {
      console.log('❌ 失败 第' + rowNumber + '行: ' + name + ' - ' + err.message);
    });
  });

  // 等待所有插入完成
  await new Promise(resolve => setTimeout(resolve, 5000));

  console.log('');
  console.log('✅ 导入完成！');
  console.log('   总计: ' + imported);
  console.log('   有图片: ' + withImg);
  console.log('   暂无图片: ' + noImg);
}

main()
  .catch(e => { console.error('❌ 失败:', e); process.exit(1); })
  .finally(async () => { await prisma.$disconnect(); });