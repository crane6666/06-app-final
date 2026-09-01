# -*- coding: utf-8 -*-
"""便签风补齐：打印版时代的 1px 淡边框 → 2px 墨边，阴影提纯。"""
import io

p = 'src/App.css'
s = io.open(p, encoding='utf-8').read()

# 亮色：1px 淡边 → 2px 墨边（先统一替换，2px 墨边只应出现在这两个 token 块里）
s = s.replace('--card-border: 1px solid #d9d2c1;', '--card-border: 2px solid #23211c;')
s = s.replace('--modebar-border: 1px solid #d9d2c1;', '--modebar-border: 2px solid #23211c;')
s = s.replace('--modebar-shadow: 3px 3px 0 rgba(35,33,28,0.08);', '--modebar-shadow: 3px 3px 0 rgba(35,33,28,0.85);')
s = s.replace('--input-border: 1px solid #d9d2c1;', '--input-border: 2px solid #23211c;')
s = s.replace('--sectiontab-border: 1px solid #d9d2c1;', '--sectiontab-border: 2px solid #23211c;')
s = s.replace('--dfbtn-border: 1px solid #d9d2c1;', '--dfbtn-border: 2px solid #23211c;')
s = s.replace('--detail-controls-border: 1px solid #d9d2c1;', '--detail-controls-border: 2px solid #23211c;')
s = s.replace('--map-topbar-border: 1px solid #d9d2c1;', '--map-topbar-border: 2px solid #23211c;')
s = s.replace('--map-detail-border: 1px solid #d9d2c1;', '--map-detail-border: 2px solid #23211c;')
s = s.replace('--modal-recommend-border: 1px solid #d9d2c1;', '--modal-recommend-border: 2px solid #d9d2c1;')  # 保持淡色（嵌在卡内）
s = s.replace('--bottomsheet-border: 1px solid #d9d2c1;', '--bottomsheet-border: 2px solid #23211c;')
s = s.replace('--settings-section-border: 1px solid #e5dfcf;', '--settings-section-border: 2px solid #e5dfcf;')  # 分隔线保持细
s = s.replace('--card-shadow: 3px 3px 0 rgba(35,33,28,0.08);', '--card-shadow: 3px 3px 0 rgba(35,33,28,0.85);')
s = s.replace('--card-shadow-hover: 5px 5px 0 rgba(35,33,28,0.14);', '--card-shadow-hover: 6px 6px 0 rgba(35,33,28,0.9);')
s = s.replace('--modal-shadow: 6px 6px 0 rgba(35,33,28,0.15);', '--modal-shadow: 8px 8px 0 rgba(35,33,28,0.85);')

# 暗色
s = s.replace('--card-border: 1px solid #383226;', '--card-border: 2px solid #4d4536;')

io.open(p, 'w', encoding='utf-8').write(s)

checks = ['2px solid #23211c', 'rgba(35,33,28,0.85)', '2px solid #4d4536']
print({c: s.count(c) for c in checks})
