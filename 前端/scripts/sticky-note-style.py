# -*- coding: utf-8 -*-
"""便签风改造：@font-face + Token 方块化（0圆角/2px墨边/硬偏移阴影）。"""
import io

p = 'src/App.css'
s = io.open(p, encoding='utf-8').read()

# 1) @font-face 插到文件最顶
fontface = """@font-face {
  font-family: 'ZhengGeDianHei';
  src: url('/fonts/ZhengGeDianHei-16.ttf') format('truetype');
  font-display: swap;
}

"""
if 'ZhengGeDianHei' not in s:
    s = fontface + s

# 2) Token 方块化 —— 亮色
s = s.replace('--card-radius: 8px;', '--card-radius: 0px;')
s = s.replace('--card-border: 1px solid #e7e7e7;', '--card-border: 2px solid #23211c;')
s = s.replace('--card-shadow: none;', '--card-shadow: 3px 3px 0 rgba(35,33,28,0.85);')
s = s.replace('--card-shadow-hover: 0 1px 4px rgba(0,0,0,0.04);', '--card-shadow-hover: 6px 6px 0 rgba(35,33,28,0.9);')
s = s.replace('--input-border: 1px solid #e0e0e0;', '--input-border: 2px solid #23211c;')
s = s.replace('--dfbtn-border: 1px solid #e0e0e0;', '--dfbtn-border: 2px solid #23211c;')
s = s.replace('--modebar-border: 1px solid #e7e7e7;', '--modebar-border: 2px solid #23211c;')
s = s.replace('--modebar-shadow: none;', '--modebar-shadow: 3px 3px 0 rgba(35,33,28,0.85);')
s = s.replace('--sectiontab-border: 1px solid #e7e7e7;', '--sectiontab-border: 2px solid #23211c;')
s = s.replace('--detail-controls-border: 1px solid #e7e7e7;', '--detail-controls-border: 2px solid #23211c;')
s = s.replace('--map-topbar-border: 1px solid #e7e7e7;', '--map-topbar-border: 2px solid #23211c;')
s = s.replace('--map-detail-border: 1px solid #e7e7e7;', '--map-detail-border: 2px solid #23211c;')
s = s.replace('--bottomsheet-border: 1px solid #e7e7e7;', '--bottomsheet-border: 2px solid #23211c;')
s = s.replace('--modal-shadow: 0 8px 32px rgba(0,0,0,0.12);', '--modal-shadow: 8px 8px 0 rgba(35,33,28,0.85);')
s = s.replace('--modal-recommend-border: 1px solid #e7e7e7;', '--modal-recommend-border: 2px solid #d9d2c1;')
s = s.replace('--settings-section-border: 1px solid #eeeeee;', '--settings-section-border: 2px solid #d9d2c1;')

# 3) Token 方块化 —— 暗色
s = s.replace('--card-border: 1px solid #242424;', '--card-border: 2px solid #4d4536;')
s = s.replace('--card-shadow-hover: 0 1px 4px rgba(0,0,0,0.4);', '--card-shadow-hover: 6px 6px 0 rgba(0,0,0,0.7);')
s = s.replace('--input-border: 1px solid #2a2a2a;', '--input-border: 2px solid #4d4536;')
s = s.replace('--dfbtn-border: 1px solid #2a2a2a;', '--dfbtn-border: 2px solid #4d4536;')
s = s.replace('--modebar-border: 1px solid #242424;', '--modebar-border: 2px solid #4d4536;')
s = s.replace('--modebar-shadow: none;', '--modebar-shadow: 3px 3px 0 rgba(0,0,0,0.6);')
s = s.replace('--sectiontab-border: 1px solid #242424;', '--sectiontab-border: 2px solid #4d4536;')
s = s.replace('--detail-controls-border: 1px solid #242424;', '--detail-controls-border: 2px solid #4d4536;')
s = s.replace('--map-topbar-border: 1px solid #242424;', '--map-topbar-border: 2px solid #4d4536;')
s = s.replace('--map-detail-border: 1px solid #242424;', '--map-detail-border: 2px solid #4d4536;')
s = s.replace('--bottomsheet-border: 1px solid #242424;', '--bottomsheet-border: 2px solid #4d4536;')
s = s.replace('--modal-shadow: 0 8px 32px rgba(0,0,0,0.5);', '--modal-shadow: 8px 8px 0 rgba(0,0,0,0.6);')
s = s.replace('--modal-recommend-border: 1px solid #2a2a2a;', '--modal-recommend-border: 2px solid #4d4536;')
s = s.replace('--settings-section-border: 1px solid #222222;', '--settings-section-border: 2px solid #3a332a;')

# 暗色的卡片阴影：此时剩余的 none 全部属于暗色块
s = s.replace('--card-shadow: none;', '--card-shadow: 3px 3px 0 rgba(0,0,0,0.6);')

# 4) 显示字体 token（两个主题块各加一行）
s = s.replace(
    "--font-serif: 'Noto Serif SC', 'Songti SC', 'STSong', 'SimSun', serif;",
    "--font-serif: 'Noto Serif SC', 'Songti SC', 'STSong', 'SimSun', serif;\n  --font-display: 'ZhengGeDianHei', 'Noto Serif SC', 'SimHei', sans-serif;"
)

io.open(p, 'w', encoding='utf-8').write(s)
print('tokens ok | radius0:', '--card-radius: 0px' in s, '| display-font blocks:', s.count('--font-display'))
