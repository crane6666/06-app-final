import { useMemo, useState, type CSSProperties } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { saveProfile, isWelcomeDone, markWelcomeDone } from '../welcomeProfile';
import './WelcomeOnboarding.css';

/* ============================================
   WelcomeOnboarding · 首次进入引导（便签纸掉落）
   - 未登录游客 + 首次进入 才显示
   - localStorage 读写见 src/welcomeProfile.ts
   - 调试 / 重新观看：URL 带 ?welcome=1 强制显示
   ============================================ */

/* 预设 emoji 头像（不上传、不引外部图片） */
const AVATARS = ['🍜', '🥟', '🍚', '🍗', '🧋', '🍡', '🐱', '📚'];

/* 便签最终落点角度（-8deg ~ +8deg），改这里即可调角度 */
const NOTE_ROTATIONS = ['-3deg', '2.5deg', '-1.5deg'];

export default function WelcomeOnboarding() {
  const { user, ready } = useAuth();

  // ?welcome=1 无视标记强制显示（调试 / 重新观看引导）
  const force = useMemo(
    () => new URLSearchParams(window.location.search).get('welcome') === '1',
    []
  );

  // 用户主动结束引导后置 true（完成 / 跳过 / 登录成功）
  const [dismissed, setDismissed] = useState(false);
  const [step, setStep] = useState<1 | 2 | 3>(1);

  // 用户填写的内容
  const [nickname, setNickname] = useState('');
  const [avatar, setAvatar] = useState(AVATARS[0]);

  // 出现时机（纯推导，无 effect）：登录态已恢复 + 未登录游客 + 未完成过引导（或被 ?welcome=1 强制）
  const visible = !dismissed && ready && !user && (force || !isWelcomeDone());

  if (!visible) return null;

  /** 结束引导（完成或跳过都写标记，避免反复弹出） */
  const finish = (skipped: boolean) => {
    saveProfile({
      nickname: nickname.trim(),
      avatar,
      completedAt: new Date().toISOString(),
      skipped,
    });
    markWelcomeDone();
    setDismissed(true);
  };

  return (
    <div className="wo-overlay" role="dialog" aria-modal="true" aria-label="首次进入引导">
      <button className="wo-skip" onClick={() => finish(true)}>跳过，随便逛逛 →</button>

      <div className="wo-stack">
        {step === 1 && (
          <StepWelcome onStart={() => setStep(2)} />
        )}
        {step === 2 && (
          <StepProfile
            nickname={nickname}
            avatar={avatar}
            onNickname={setNickname}
            onAvatar={setAvatar}
            onNext={() => setStep(3)}
          />
        )}
        {step === 3 && (
          <StepAuth nickname={nickname.trim()} onDone={() => finish(false)} onSkip={() => finish(true)} />
        )}
      </div>
    </div>
  );
}

/* ========== Step 1 · 欢迎 ========== */
function StepWelcome({ onStart }: { onStart: () => void }) {
  return (
    <>
      <div className="wo-note" style={{ '--rot': NOTE_ROTATIONS[0] } as CSSProperties}>
        <p className="wo-kicker">燕山大学校园生活指南</p>
        <h2 className="wo-title">欢迎来到燕大，<br />先贴张便签认识一下。</h2>
        <p className="wo-sub">
          七座校门、两百多家店，都是同学们一家一家走出来的。<br />
          花十秒钟留个好称呼，以后逛起来更顺手。
        </p>
        <div className="wo-actions">
          <button className="wo-btn-primary" onClick={onStart} autoFocus>开始 →</button>
        </div>
      </div>
      <div className="wo-note wo-note--mini" style={{ '--rot': NOTE_ROTATIONS[1] } as CSSProperties}>
        📌 不填也没关系——右上角「跳过」随时可用，不会挡路。
      </div>
    </>
  );
}

/* ========== Step 2 · 基础信息（昵称 + 头像） ========== */
function StepProfile({ nickname, avatar, onNickname, onAvatar, onNext }: {
  nickname: string;
  avatar: string;
  onNickname: (v: string) => void;
  onAvatar: (v: string) => void;
  onNext: () => void;
}) {
  return (
    <>
      <div className="wo-note" style={{ '--rot': NOTE_ROTATIONS[2] } as CSSProperties}>
        <p className="wo-kicker">第一张便签 · 怎么称呼你</p>
        <h2 className="wo-title">留个名字和头像</h2>

        <div className="wo-field">
          <label className="wo-label" htmlFor="wo-nickname">昵称（可留空，之后也能改）</label>
          <input
            id="wo-nickname"
            className="wo-input"
            type="text"
            maxLength={16}
            placeholder="比如：东门干饭王"
            value={nickname}
            onChange={(e) => onNickname(e.target.value)}
            autoFocus
          />
        </div>

        <div className="wo-field">
          <span className="wo-label" id="wo-avatar-label">挑一个头像</span>
          <div className="wo-avatar-row" role="radiogroup" aria-labelledby="wo-avatar-label">
            {AVATARS.map((a) => (
              <button
                key={a}
                role="radio"
                aria-checked={avatar === a}
                className={`wo-avatar${avatar === a ? ' active' : ''}`}
                onClick={() => onAvatar(a)}
              >
                {a}
              </button>
            ))}
          </div>
        </div>

        <div className="wo-actions">
          <button className="wo-btn-primary" onClick={onNext}>下一步 →</button>
        </div>
      </div>
      <div className="wo-note wo-note--mini" style={{ '--rot': NOTE_ROTATIONS[0] } as CSSProperties}>
        ✏️ 这些信息只存在你自己的浏览器里，不会上传。
      </div>
    </>
  );
}

/* ========== Step 3 · 登录 / 注册（可跳过） ========== */
function StepAuth({ nickname, onDone, onSkip }: {
  nickname: string;
  onDone: () => void;
  onSkip: () => void;
}) {
  const { login, register } = useAuth();
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const submit = async () => {
    if (!email.trim() || !password) {
      setError('填一下邮箱和密码，或者直接「暂不登录」。');
      return;
    }
    setBusy(true);
    setError('');
    try {
      if (mode === 'login') {
        await login(email.trim(), password);
      } else {
        // 注册时把刚填的昵称顺手带上作为用户名
        await register(email.trim(), password, nickname || undefined);
      }
      onDone();
    } catch (err) {
      setError(err instanceof Error ? err.message : '操作失败，请稍后再试');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="wo-note" style={{ '--rot': NOTE_ROTATIONS[1] } as CSSProperties}>
      <p className="wo-kicker">最后一张 · 登录（可选）</p>
      <h2 className="wo-title">登录后，评论和收藏都会跟着你走</h2>
      <p className="wo-sub">不登录也能正常逛，随时可以在右下角设置里再登录。</p>

      <div className="wo-auth-tabs" role="tablist">
        <button role="tab" aria-selected={mode === 'login'} className={mode === 'login' ? 'active' : ''} onClick={() => setMode('login')}>登录</button>
        <button role="tab" aria-selected={mode === 'register'} className={mode === 'register' ? 'active' : ''} onClick={() => setMode('register')}>注册</button>
      </div>

      <div className="wo-field">
        <label className="wo-label" htmlFor="wo-email">邮箱</label>
        <input
          id="wo-email"
          className="wo-input"
          type="email"
          placeholder="you@example.com"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          autoFocus
        />
      </div>
      <div className="wo-field">
        <label className="wo-label" htmlFor="wo-password">密码</label>
        <input
          id="wo-password"
          className="wo-input"
          type="password"
          placeholder={mode === 'register' ? '至少 6 位' : '输入密码'}
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          onKeyDown={(e) => { if (e.key === 'Enter') submit(); }}
        />
      </div>

      {error && <p className="wo-error">{error}</p>}

      <div className="wo-actions">
        <button className="wo-btn-primary" disabled={busy} onClick={submit}>
          {busy ? '请稍候…' : mode === 'login' ? '登录并进入 →' : '注册并进入 →'}
        </button>
        <button className="wo-btn-ghost" onClick={onSkip}>暂不登录，直接进入</button>
      </div>
    </div>
  );
}
