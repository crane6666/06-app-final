import type { ReactNode } from 'react';

export interface EmptyAction {
  label: string;
  onClick: () => void;
}

/**
 * 全站统一空状态：图标 + 一句话说明 + 可选引导动作。
 * 文案口吻：亲切、学生气，不甩锅给用户。
 */
export default function EmptyState({ icon, title, hint, action }: {
  icon?: ReactNode;
  title: string;
  hint?: string;
  action?: EmptyAction;
}) {
  return (
    <div className="empty-state" role="status">
      {icon && <div className="empty-state-icon" aria-hidden="true">{icon}</div>}
      <p className="empty-state-title">{title}</p>
      {hint && <p className="empty-state-hint">{hint}</p>}
      {action && <button className="btn-ghost empty-state-btn" onClick={action.onClick}>{action.label}</button>}
    </div>
  );
}
