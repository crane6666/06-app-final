import { api } from './client';
import { toGate } from './adapters';
import type { Gate } from '../data';
import type { ApiGate, ApiPromotion, ApiComment, ApiUser } from './types';

// ===== 公开数据 =====

export async function fetchGates(): Promise<Gate[]> {
  const { gates } = await api<{ gates: ApiGate[] }>('/api/gates');
  return gates.map(toGate);
}

export async function fetchPromotions() {
  const { promotions } = await api<{ promotions: ApiPromotion[] }>('/api/promotions');
  return promotions;
}

export async function fetchComments(poiId: string) {
  const { comments } = await api<{ comments: ApiComment[] }>(`/api/comments?poiId=${encodeURIComponent(poiId)}&limit=20`);
  return comments;
}

// ===== 认证 =====

export async function register(email: string, password: string, name?: string) {
  const { user, token } = await api<{ user: ApiUser; token: string }>('/api/auth/register', {
    method: 'POST',
    body: JSON.stringify({ email, password, name }),
  });
  return { user, token };
}

export async function login(email: string, password: string) {
  const { user, token } = await api<{ user: ApiUser; token: string }>('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email, password }),
  });
  return { user, token };
}

export async function fetchMe() {
  const { user } = await api<{ user: ApiUser }>('/api/auth/me');
  return user;
}

// ===== 收藏 =====

export async function toggleFavorite(poiId: string) {
  return api<{ isFavorite: boolean }>('/api/favorites', {
    method: 'POST',
    body: JSON.stringify({ poiId }),
  });
}

export async function fetchMyFavorites() {
  const { favorites } = await api<{ favorites: { poiId: string }[] }>('/api/favorites');
  return favorites.map((f) => f.poiId);
}

// ===== 评论 =====

export async function postComment(poiId: string, content: string, rating?: number) {
  const { comment } = await api<{ comment: ApiComment }>('/api/comments', {
    method: 'POST',
    body: JSON.stringify({ poiId, content, rating }),
  });
  return comment;
}
