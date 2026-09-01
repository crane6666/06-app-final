/** 后端 API 返回的原始数据结构（与 Prisma 模型对应） */

export interface ApiCategory {
  id: string;
  name: string;
  color?: string | null;
  icon?: string | null;
  sort?: number;
}

export interface ApiPoi {
  id: string;
  name: string;
  description: string | null;
  latitude: number | null;
  longitude: number | null;
  images: string | null;
  price: string | null;
  tags: string | null;
  recommend: string | null;
  source: string | null;
  direction: string | null;
  categoryId: string;
  category?: ApiCategory;
  avgRating?: number;
  reviewCount?: number;
  gateId?: string | null;
  buildingId?: string | null;
  floorId?: string | null;
}

export interface ApiFloor {
  id: string;
  floor: number;
  floorName: string;
  color: string | null;
  pois: ApiPoi[];
}

export interface ApiBuilding {
  id: string;
  gateId: string;
  direction: 'inside' | 'outside';
  name: string;
  description: string | null;
  accentColor: string | null;
  latitude: number;
  longitude: number;
  floors: ApiFloor[];
}

export interface ApiGate {
  id: string;
  name: string;
  shortName: string;
  number: string;
  location: string;
  campus: string;
  description: string;
  latitude: number;
  longitude: number;
  buildings: ApiBuilding[];
  spots: ApiPoi[];
}

export interface ApiPromotion {
  id: number;
  brand: string;
  day: string;
  deal: string;
  type: string;
  note: string | null;
  dayGroup: string;
}

export interface ApiComment {
  id: string;
  content: string;
  rating: number | null;
  likes: number;
  createdAt: string;
  user: { id: string; name: string | null; avatar: string | null };
}

export interface ApiUser {
  id: string;
  email: string;
  name: string | null;
  avatar: string | null;
  role: string;
  createdAt: string;
}
