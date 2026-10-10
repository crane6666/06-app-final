import { relativeVerified } from '../trust';

/** 店铺卡片的「最近核实」标注：相对时间，超 30 天或待核实显示警示色 */
export default function VerifyBadge({ date }: { date?: string | null }) {
  const v = relativeVerified(date);
  return <span className={`sc-verify${v.stale ? ' stale' : ''}`}>最近核实：{v.text}</span>;
}
