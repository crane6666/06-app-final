const { z } = require('zod');

const emailSchema = z.string().email('邮箱格式不正确');
const passwordSchema = z.string().min(6, '密码至少6位').max(50, '密码太长');
const uuidSchema = z.string().uuid('ID格式不正确');

const registerSchema = z.object({
  email: emailSchema,
  password: passwordSchema,
  name: z.string().min(1, '昵称不能为空').max(30, '昵称太长').optional(),
});

const loginSchema = z.object({
  email: emailSchema,
  password: z.string().min(1, '密码不能为空'),
});

const createPOISchema = z.object({
  name: z.string().min(1, '名称不能为空').max(100, '名称太长'),
  description: z.string().max(2000, '描述太长').optional().nullable(),
  address: z.string().max(200, '地址太长').optional().nullable(),
  latitude: z.coerce.number({ invalid_type_error: '纬度必须是数字' }).min(-90).max(90),
  longitude: z.coerce.number({ invalid_type_error: '经度必须是数字' }).min(-180).max(180),
  images: z.string().max(1000, '图片路径太长').optional().nullable(),
  price: z.string().max(50, '价格描述太长').optional().nullable(),
  phone: z.string().max(20, '电话太长').optional().nullable(),
  openTime: z.string().max(100, '营业时间太长').optional().nullable(),
  tags: z.string().max(200, '标签太长').optional().nullable(),
  categoryId: uuidSchema,
  isActive: z.coerce.boolean().optional(),
});

const updatePOISchema = createPOISchema.partial();

const createCommentSchema = z.object({
  poiId: uuidSchema,
  content: z.string().min(1, '评论内容不能为空').max(1000, '评论内容太长'),
  rating: z.coerce.number().int().min(1, '评分最低1分').max(5, '评分最高5分').optional().nullable(),
});

const favoriteSchema = z.object({
  poiId: uuidSchema,
});

const checkInSchema = z.object({
  poiId: uuidSchema,
  note: z.string().max(500, '备注太长').optional().nullable(),
  images: z.string().max(1000, '图片路径太长').optional().nullable(),
});

const nearbySchema = z.object({
  lat: z.coerce.number({ invalid_type_error: 'lat必须是数字' }).min(-90).max(90),
  lng: z.coerce.number({ invalid_type_error: 'lng必须是数字' }).min(-180).max(180),
  limit: z.coerce.number().int().min(1).max(50).optional(),
});

const paginationSchema = z.object({
  page: z.coerce.number().int().min(1).optional(),
  limit: z.coerce.number().int().min(1).max(50).optional(),
  categoryId: uuidSchema.optional(),
  keyword: z.string().max(100).optional(),
  lat: z.coerce.number().optional(),
  lng: z.coerce.number().optional(),
  radius: z.coerce.number().optional(),
});

module.exports = {
  registerSchema,
  loginSchema,
  createPOISchema,
  updatePOISchema,
  createCommentSchema,
  favoriteSchema,
  checkInSchema,
  nearbySchema,
  paginationSchema,
};
