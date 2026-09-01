import { createContext, useContext, useMemo, type ReactNode } from 'react';
import { useQuery } from '@tanstack/react-query';
import { fetchGates, fetchPromotions } from '../api';
import { GATES, PROMOTIONS, searchAllShops as searchStatic, type Gate, type Promotion } from '../data';

const PROMO_DAY_ORDER: Promotion['dayGroup'][] = ['周一', '周二', '周三', '周四', '周五', '周末', '每月'];

interface DataContextValue {
  /** 当前生效的校门数据（API 加载失败时回退为内置静态数据） */
  gates: Gate[];
  promotions: Promotion[];
  promoDayOrder: Promotion['dayGroup'][];
  /** 数据来源：'api' 为后端实时数据，'static' 为内置回退数据 */
  source: 'api' | 'static';
  loading: boolean;
  searchAllShops: typeof searchStatic;
}

const DataContext = createContext<DataContextValue>({
  gates: GATES,
  promotions: PROMOTIONS,
  promoDayOrder: PROMO_DAY_ORDER,
  source: 'static',
  loading: false,
  searchAllShops: searchStatic,
});

export function DataProvider({ children }: { children: ReactNode }) {
  const { data, isLoading } = useQuery({
    queryKey: ['app-data'],
    queryFn: async () => {
      const [gates, promotions] = await Promise.all([fetchGates(), fetchPromotions()]);
      return {
        gates,
        promotions: promotions.map((p) => ({
          ...p,
          emoji: '',
          note: p.note ?? undefined,
          dayGroup: p.dayGroup as Promotion['dayGroup'],
        })),
      };
    },
    staleTime: 5 * 60 * 1000,
    retry: 1,
  });

  const value = useMemo<DataContextValue>(() => {
    const gates = data?.gates ?? GATES;
    return {
      gates,
      promotions: data?.promotions ?? PROMOTIONS,
      promoDayOrder: PROMO_DAY_ORDER,
      source: data ? 'api' : 'static',
      loading: isLoading,
      searchAllShops: (query: string) => searchStaticOn(gates, query),
    };
  }, [data, isLoading]);

  return <DataContext.Provider value={value}>{children}</DataContext.Provider>;
}

/** 对任意一组 gates 执行全局搜索（与 data.ts 内静态实现逻辑一致） */
function searchStaticOn(gates: Gate[], query: string) {
  const results: { shop: Gate['insideSpots'][number]; gate: Gate; building?: string; floor?: string; direction: string }[] = [];
  const q = query.toLowerCase();
  gates.forEach((gate) => {
    gate.insideBuildings.forEach((b) => b.floors.forEach((f) => f.shops.forEach((s) => {
      if (s.name.toLowerCase().includes(q)) results.push({ shop: s, gate, building: b.name, floor: f.floorName, direction: '校内' });
    })));
    gate.outsideBuildings.forEach((b) => b.floors.forEach((f) => f.shops.forEach((s) => {
      if (s.name.toLowerCase().includes(q)) results.push({ shop: s, gate, building: b.name, floor: f.floorName, direction: '校外' });
    })));
    gate.insideSpots.forEach((s) => { if (s.name.toLowerCase().includes(q)) results.push({ shop: s, gate, direction: '校内' }); });
    gate.outsideSpots.forEach((s) => { if (s.name.toLowerCase().includes(q)) results.push({ shop: s, gate, direction: '校外' }); });
  });
  return results;
}

export function useAppData() {
  return useContext(DataContext);
}
