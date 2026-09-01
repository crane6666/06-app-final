// ============================================
// Jest 测试环境配置
// ============================================

import { PrismaClient } from '@prisma/client';

// 测试用的 Prisma 客户端
export const prismaTest = new PrismaClient();

// 每个测试前清理数据
beforeEach(async () => {
  // 按依赖顺序清理
  await prismaTest.post.deleteMany();
  await prismaTest.user.deleteMany();
});

// 所有测试完成后断开连接
afterAll(async () => {
  await prismaTest.$disconnect();
});