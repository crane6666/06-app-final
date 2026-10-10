// 可信度展示工具：核实时间的相对表述与统一格式化
// 数据约定：所有日期为 YYYY-MM-DD；null/缺省 = 待核实（严禁编造）

export interface RelativeVerified {
  /** 「今天」「昨天」「N 天前」「待核实」 */
  text: string;
  /** 超过 30 天或为待核实：界面用警示色 */
  stale: boolean;
  /** 无核实日期 */
  unknown: boolean;
}

export function relativeVerified(iso?: string | null): RelativeVerified {
  if (!iso) return { text: '待核实', stale: true, unknown: true };
  const d = new Date(iso.length === 10 ? `${iso}T00:00:00` : iso);
  if (Number.isNaN(d.getTime())) return { text: '待核实', stale: true, unknown: true };
  const days = Math.floor((Date.now() - d.getTime()) / 86_400_000);
  if (days <= 0) return { text: '今天', stale: false, unknown: false };
  if (days === 1) return { text: '昨天', stale: false, unknown: false };
  return { text: `${days} 天前`, stale: days > 30, unknown: false };
}

/** 「M-D」短日期（9-22），用于「9-22 核实」式来源标注 */
export function fmtMD(iso: string): string {
  const d = new Date(iso.length === 10 ? `${iso}T00:00:00` : iso);
  if (Number.isNaN(d.getTime())) return iso;
  return `${d.getMonth() + 1}-${d.getDate()}`;
}

/** 「M月D日」，用于有效期展示 */
export function fmtDateCN(iso: string): string {
  const d = new Date(iso.length === 10 ? `${iso}T00:00:00` : iso);
  if (Number.isNaN(d.getTime())) return iso;
  return `${d.getMonth() + 1}月${d.getDate()}日`;
}

/** 优惠来源行：「来自店铺官方群 · 9-22 核实」/「来源待核实 · 待核实」 */
export function promoTrustLine(p: { source?: string | null; verifiedAt?: string | null }): string {
  const src = p.source ? `来自${p.source}` : '来源待核实';
  const ver = p.verifiedAt ? `${fmtMD(p.verifiedAt)} 核实` : '待核实';
  return `${src} · ${ver}`;
}
