/** 两点球面距离（米）与步行时间（分钟，按 1.4 倍路网系数、72m/min 步速） */
export function calcWalkTime(lat1: number, lng1: number, lat2: number, lng2: number) {
  const R = 6371000;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLng = ((lng2 - lng1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLng / 2) *
      Math.sin(dLng / 2);
  const distance = R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  const walkTime = Math.round((distance * 1.4) / 72);
  return { distance: Math.round(distance), walkTime };
}

export function walkTimeStr(walkTime: number): string {
  return walkTime < 60
    ? `${walkTime}分钟`
    : `${Math.floor(walkTime / 60)}小时${walkTime % 60}分钟`;
}
