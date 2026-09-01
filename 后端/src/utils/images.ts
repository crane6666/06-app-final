import fs from 'fs';
import path from 'path';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

/** 从 "/uploads/xxx.png" 路径中提取文件名并删除本地文件（POI 删除时调用） */
export function deleteUploadImages(imagePaths?: string | null) {
  if (!imagePaths) return;
  const paths = Array.isArray(imagePaths) ? imagePaths : imagePaths.split(',');
  for (const img of paths) {
    if (!img) continue;
    const filename = img.replace(/^\/uploads\//, '');
    const filepath = path.join('uploads', filename);
    try {
      if (fs.existsSync(filepath)) {
        fs.unlinkSync(filepath);
      }
    } catch {
      // 删除失败不阻塞业务，仅忽略
    }
  }
}

/** 获取数据库中所有被引用（POI 配图 / 用户头像）的图片文件名 */
export async function getReferencedImages(): Promise<Set<string>> {
  const [pois, users] = await Promise.all([
    prisma.pOI.findMany({ select: { images: true } }),
    prisma.user.findMany({ select: { avatar: true } }),
  ]);
  const referenced = new Set<string>();
  pois.forEach((poi) => {
    if (poi.images) poi.images.split(',').forEach((img) => referenced.add(img.replace(/^\/uploads\//, '')));
  });
  users.forEach((user) => {
    if (user.avatar) referenced.add(user.avatar.replace(/^\/uploads\//, ''));
  });
  return referenced;
}
