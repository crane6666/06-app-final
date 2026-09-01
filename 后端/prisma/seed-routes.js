const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

const routesData = [
  {
    name: '西区食堂一条龙',
    description: '从大榕树一楼到三楼，吃遍西区食堂必吃美食！',
    duration: '1.5小时',
    distance: '500m',
    tags: '食堂,必吃,学生党',
    poiNames: ['一楼民族餐厅', '一楼佰士客', '二楼东夹肉饼', '二楼西南角麻辣香锅', '二楼东小火锅', '三楼塔斯汀']
  },
  {
    name: '燕大小吃街深度游',
    description: '七号门小吃街最火摊位全打卡，人均30吃到撑！',
    duration: '2小时',
    distance: '300m',
    tags: '小吃街,夜市,便宜好吃',
    poiNames: ['超大里脊肉饼', '5.0肉蛋堡', '锡纸花甲粉', '芝士火鸡面烤冷面', '卷卷烧饼', '酱香饼', '炸鸡馍', '妈妈的味道']
  },
  {
    name: '情侣浪漫约会路线',
    description: '从下午茶到晚餐再到夜景，一条龙浪漫约会！',
    duration: '4小时',
    distance: '3km',
    tags: '约会,浪漫,拍照',
    poiNames: ['麦记牛奶', '满园烤鸭', '池奈', '西港花园', '熙成烧烤']
  },
  {
    name: '东区校外肉食者联盟',
    description: '东区校外最强烤肉火锅路线，无肉不欢！',
    duration: '3小时',
    distance: '1km',
    tags: '烤肉,火锅,聚餐',
    poiNames: ['圣比特', '喜三胖', '北乞先生', '秦锅派', '农大超越火锅鸡']
  },
  {
    name: '饮品控必打卡',
    description: '从蜜雪到星巴克，一天喝遍燕大周边所有热门饮品！',
    duration: '2小时',
    distance: '1.5km',
    tags: '饮品,奶茶,咖啡',
    poiNames: ['二楼西饮品站', '麦记牛奶', '一点点', '宝藏绿洲', '蜜雪咖啡']
  }
];

async function main() {
  console.log('开始创建路线...');
  // 先清空旧路线，保证重复运行不会重复
  await prisma.routeStop.deleteMany();
  await prisma.route.deleteMany();
  console.log('已清空旧路线数据');

  const allPois = await prisma.pOI.findMany({ select: { id: true, name: true } });
  let created = 0;

  for (const route of routesData) {
    const stops = [];
    for (let i = 0; i < route.poiNames.length; i++) {
      const poiName = route.poiNames[i];
      const poi = allPois.find(p => p.name.includes(poiName) || poiName.includes(p.name));
      if (poi) stops.push({ poiId: poi.id, order: i + 1 });
    }

    if (stops.length === 0) { console.log('跳过: ' + route.name); continue; }

    try {
      await prisma.route.create({
        data: {
          name: route.name,
          description: route.description,
          duration: route.duration,
          distance: route.distance,
          tags: route.tags,
          isActive: true,
          stops: { create: stops }
        }
      });
      created++;
      console.log('创建: ' + route.name + ' (' + stops.length + '个点位)');
    } catch (err) {
      console.log('失败: ' + route.name);
    }
  }
  console.log('完成！创建了 ' + created + ' 条路线');
}

main()
  .catch(e => { console.error(e); process.exit(1); })
  .finally(() => prisma.$disconnect());