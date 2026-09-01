import { Router } from 'express';
import fs from 'fs';
import path from 'path';
import { PrismaClient } from '@prisma/client';
import { auth } from '../middlewares/auth.middleware';
import { asyncHandler } from '../middlewares/validate.middleware';
import { AppError } from '../middlewares/error.middleware';
import { success } from '../utils/response';
import { upload } from '../config/upload';
import { getReferencedImages } from '../utils/images';

const prisma = new PrismaClient();
const router = Router();

/** 上传头像 */
router.post(
  '/avatar',
  auth,
  upload.single('avatar'),
  asyncHandler(async (req, res) => {
    if (!req.file) throw new AppError('请上传图片', 400, 'BAD_REQUEST');
    const imageUrl = '/uploads/' + req.file.filename;
    await prisma.user.update({ where: { id: req.user!.userId }, data: { avatar: imageUrl } });
    res.json(success({ url: imageUrl }, '头像上传成功'));
  })
);

/** 上传 POI 配图（管理员） */
router.post(
  '/poi/:id',
  auth,
  upload.single('image'),
  asyncHandler(async (req, res) => {
    if (!req.file) throw new AppError('请上传图片', 400, 'BAD_REQUEST');
    if (req.user!.role !== 'ADMIN') throw new AppError('仅管理员', 403, 'FORBIDDEN');
    const imageUrl = '/uploads/' + req.file.filename;
    const poi = await prisma.pOI.findUnique({ where: { id: req.params.id } });
    const images = poi?.images ? `${poi.images},${imageUrl}` : imageUrl;
    await prisma.pOI.update({ where: { id: req.params.id }, data: { images } });
    res.json(success({ url: imageUrl }, '上传成功'));
  })
);

/** 清理未被引用的图片（管理员） */
router.post(
  '/admin/cleanup-images',
  auth,
  asyncHandler(async (req, res) => {
    if (req.user!.role !== 'ADMIN') throw new AppError('仅管理员可清理图片', 403, 'FORBIDDEN');
    const referenced = await getReferencedImages();
    const files = fs.readdirSync('uploads').filter((f) => fs.statSync(path.join('uploads', f)).isFile());
    const deleted: string[] = [];
    for (const file of files) {
      if (!referenced.has(file)) {
        fs.unlinkSync(path.join('uploads', file));
        deleted.push(file);
      }
    }
    res.json(success({ deletedCount: deleted.length, deleted }, '清理完成'));
  })
);

export default router;
