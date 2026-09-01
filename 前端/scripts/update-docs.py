# -*- coding: utf-8 -*-
import io

p = 'README.md'
s = io.open(p, encoding='utf-8').read()
old = '| `App.tsx` | 全部视图：首页 / 校门列表 / 校门详情 / 地图 / 店铺弹窗（评论+收藏） |'
new = (
    '| `App.tsx` | 全部视图：首页（扉页）/ 校门列表 / 校门详情 / 探索页 / 店铺弹窗（评论+收藏） |\n'
    '| `components/Sidebar.tsx` | 全局导航：桌面左侧边栏，移动端自动变底部标签栏 |\n'
    '| `components/ExploreView.tsx` | 探索页：自绘 SVG 校园示意图（真实坐标投影）+ 场景筛选 |\n'
    '| `components/PromotionsView.tsx` | 薅羊毛日历独立页：按星期筛选的品牌优惠 |'
)
if old in s:
    s = s.replace(old, new)
    io.open(p, 'w', encoding='utf-8').write(s)
    print('README updated')
else:
    print('README anchor not found:', old[:40])

p = '前端/项目说明.md'
s = io.open(p, encoding='utf-8').read()
old2 = '- 禁止再引入：渐变背景/文字、毛玻璃 backdrop-filter、emoji 图标（用 lucide-react 或分类色点）'
new2 = old2 + '\n- 全局导航在 `components/Sidebar.tsx`：桌面左侧边栏 / ≤860px 自动变底部标签栏；四个顶层页面：首页、校门导览、探索周边、薅羊毛日历'
if old2 in s and 'Sidebar.tsx' not in s:
    s = s.replace(old2, new2)
    io.open(p, 'w', encoding='utf-8').write(s)
    print('项目说明 updated')
else:
    print('项目说明 anchor state:', 'Sidebar' in s)
