/* ============================================
   首次进入引导 · 数据层
   - localStorage key：ysu_guide_welcome_done（只出现一次标记）
                       ysu_guide_profile（用户填写的基础信息）
   --------------------------------------------
   TODO(后端就绪)：saveProfile / loadProfile 改为调用后端「用户资料」API，
   localStorage 仅作为离线兜底缓存。
   ============================================ */

const DONE_KEY = 'ysu_guide_welcome_done';
const PROFILE_KEY = 'ysu_guide_profile';

export interface WelcomeProfile {
  nickname: string;
  avatar: string;
  completedAt: string | null;
  skipped: boolean;
}

export function saveProfile(data: WelcomeProfile): void {
  try {
    localStorage.setItem(PROFILE_KEY, JSON.stringify(data));
  } catch {
    // localStorage 不可用（隐私模式等），静默忽略
  }
}

export function loadProfile(): WelcomeProfile | null {
  try {
    const raw = localStorage.getItem(PROFILE_KEY);
    return raw ? (JSON.parse(raw) as WelcomeProfile) : null;
  } catch {
    return null;
  }
}

/** 是否已完成过引导（完成或跳过都算） */
export function isWelcomeDone(): boolean {
  try {
    return localStorage.getItem(DONE_KEY) === 'true';
  } catch {
    return false;
  }
}

export function markWelcomeDone(): void {
  try {
    localStorage.setItem(DONE_KEY, 'true');
  } catch {
    // 忽略
  }
}
