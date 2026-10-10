import { createContext, useContext, useMemo, type ReactNode } from 'react';
import { useQuery } from '@tanstack/react-query';
import { fetchGates, fetchPromotions } from '../api';
import { type Gate, type Promotion } from '../data';

/** 静态数据文件（与 API 走同一适配层，前后端共用同一份 JSON） */
const DATA_BASE = `${import.meta.env.BASE_URL}data`;

async function fetchStaticJson<T>(file: string): Promise<T> {
  const res = await fetch(`${DATA_BASE}/${file}`);
  if (!res.ok) throw new Error(`静态数据加载失败: ${file}`);
  return res.json() as Promise<T>;
}

interface AppData {
  gates: Gate[];
  promotions: Promotion[];
  source: 'api' | 'static';
}

const PROMO_DAY_ORDER: Promotion['dayGroup'][] = ['周一', '周二', '周三', '周四', '周五', '周末', '每月'];

interface DataContextValue {
  /** 当前生效的校门数据（API 加载失败时回退为静态 JSON） */
  gates: Gate[];
  promotions: Promotion[];
  promoDayOrder: Promotion['dayGroup'][];
  /** 数据来源：'api' 为后端实时数据，'static' 为静态 JSON 数据 */
  source: 'api' | 'static';
  loading: boolean;
  /** 数据加载失败（API 与静态 JSON 都不可用），界面应引导重试 */
  error: boolean;
  /** 重新拉取数据 */
  refetch: () => void;
  searchAllShops: (query: string) => { shop: Gate['insideSpots'][number]; gate: Gate; building?: string; floor?: string; direction: string }[];
}

const DataContext = createContext<DataContextValue>({
  gates: [],
  promotions: [],
  promoDayOrder: PROMO_DAY_ORDER,
  source: 'static',
  loading: true,
  error: false,
  refetch: () => {},
  searchAllShops: () => [],
});

export function DataProvider({ children }: { children: ReactNode }) {
  const { data, isLoading, isError, refetch } = useQuery<AppData>({
    queryKey: ['app-data'],
    queryFn: async (): Promise<AppData> => {
      try {
        const [gates, promotions] = await Promise.all([fetchGates(), fetchPromotions()]);
        return {
          gates,
          promotions: promotions.map((p) => ({
            ...p,
            emoji: '',
            note: p.note ?? undefined,
            dayGroup: p.dayGroup as Promotion['dayGroup'],
          })),
          source: 'api',
        };
      } catch {
        // API 未配置或不可用：回退到与后端同源的静态 JSON
        const [gates, promotions] = await Promise.all([
          fetchStaticJson<Gate[]>('gates.json'),
          fetchStaticJson<Promotion[]>('promotions.json'),
        ]);
        return { gates, promotions, source: 'static' };
      }
    },
    staleTime: 5 * 60 * 1000,
    retry: 1,
  });

  const value = useMemo<DataContextValue>(() => {
    const gates = data?.gates ?? [];
    return {
      gates,
      promotions: data?.promotions ?? [],
      promoDayOrder: PROMO_DAY_ORDER,
      source: data?.source ?? 'static',
      loading: isLoading,
      error: isError && !data,
      refetch: () => { refetch(); },
      searchAllShops: (query: string) => searchStaticOn(gates, query),
    };
  }, [data, isLoading, isError, refetch]);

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
