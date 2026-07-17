#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
燕山大学生活指南 - CSV 数据库自动导入脚本
用法: python csv_to_data_ts.py input.csv ../src/data.ts

CSV 格式（支持 UTF-8 编码）：
校门,建筑,楼层,店铺名,分类,简介,推荐理由,标签

分类可选: eat(吃) | drink(喝) | play(玩) | fun(乐) | use(用)
楼层: 数字，如 1, 2, 3, -1
标签: 可选，逗号分隔

示例行：
1号门,正门商业区,1,熙成烧烤,eat,老牌烧烤东北风味,毕业聚餐首选！烤茄子是一绝,烧烤|聚餐|东北菜
"""

import csv
import sys
import os
import re
import random
from collections import OrderedDict
from datetime import datetime


# ===== 自动分配资源 =====

CATEGORY_EMOJI = {
    'eat': ['🍗', '🍜', '🍚', '🥟', '🍛', '🍢', '🍕', '🍔', '🌯', '🥘', '🍲', '🦐', '🐟', '🥩', '🍖', '🍗', '🥧', '🍞', '🌶️', '🍳', '🥙'],
    'drink': ['🥤', '🧋', '☕', '🍹', '🍺', '🍵', '🍮', '🍷'],
    'play': ['🎮', '🏃', '⚽', '🏸', '🏓', '🏀', '📖', '🏛️', '🏫', '💪', '🧗', '🎯', '🔬', '🌲', '🦢'],
    'fun': ['🎵', '📚', '🎬', '🎤', '🎭', '🎨', '🎪', '🎡', '🎠', '🎢'],
    'use': ['🛒', '💊', '✏️', '📱', '🔧', '👓', '💈', '📦', '🏪', '🚌', '📄', '💻', '📠', '🧴', '👕', '💅', '🎁'],
}

CATEGORY_DEFAULT = {'eat': '🍴', 'drink': '🥤', 'play': '🎮', 'fun': '🎵', 'use': '🛒'}

BUILDING_COLORS = ['#e74c3c', '#ff6b35', '#f39c12', '#9b59b6', '#3498db', '#2ecc71', '#e67e22', '#00bcd4',
                   '#e91e63', '#27ae60', '#CD853F', '#A0522D', '#8B4513', '#a855f7', '#f59e0b', '#6b7280']

GATE_BASE_COORDS = {
    '1号门': (39.9090, 119.5450),
    '2号门': (39.9095, 119.5490),
    '3号门': (39.9040, 119.5455),
    '4号门': (39.9045, 119.5380),
    '5号门': (39.9015, 119.5410),
    '6号门': (39.9065, 119.5365),
    '7号门': (39.9030, 119.5355),
}

GATE_META = {
    '1号门': {'shortName': '正门', 'number': '一', 'location': '河北大街西段', 'campus': '东区', 'desc': '燕大最气派的校门，新生报到必经之地'},
    '2号门': {'shortName': '东门', 'number': '二', 'location': '河北大街东段', 'campus': '东区', 'desc': '东校区东侧入口，靠近宿舍楼群，晚上夜市最热闹'},
    '3号门': {'shortName': '文昌门', 'number': '三', 'location': '文昌路', 'campus': '东区', 'desc': '靠近教学楼和实验室'},
    '4号门': {'shortName': '西门', 'number': '四', 'location': '西环路', 'campus': '西区', 'desc': '西校区西侧入口，紧邻广缘超市，生活最便利'},
    '5号门': {'shortName': '西苑门', 'number': '五', 'location': '天山南路', 'campus': '西区', 'desc': '靠近西苑宿舍区'},
    '6号门': {'shortName': '长江门', 'number': '六', 'location': '长江道', 'campus': '西区', 'desc': '靠近教师公寓和后勤服务区'},
    '7号门': {'shortName': '茂业门', 'number': '七', 'location': '山东堡路', 'campus': '西区', 'desc': '直通茂业天地商圈，购物娱乐最方便'},
}

FLOOR_NAME_MAP = {
    -2: '地下二层', -1: '地下一层', 0: '地面层',
    1: '一层', 2: '二层', 3: '三层', 4: '四层', 5: '五层',
    6: '六层', 7: '七层', 8: '八层'
}


# ===== 辅助函数 =====

def gen_id(text):
    """生成安全的 ID 字符串"""
    return re.sub(r'[^\w\-]', '', text.lower().replace(' ', '-'))[:20]

def pick_emoji(category, used=None):
    """从分类中随机选取一个未被使用的 emoji"""
    pool = CATEGORY_EMOJI.get(category, ['📍'])
    if used:
        available = [e for e in pool if e not in used]
        if available:
            return random.choice(available)
    return random.choice(pool)

def pick_building_color(used_colors):
    """挑选一个未被使用的建筑颜色"""
    available = [c for c in BUILDING_COLORS if c not in used_colors]
    if available:
        return available[0]
    return random.choice(BUILDING_COLORS)

def parse_floor(val):
    """解析楼层值，支持 'B1', 'F1', '1', '-1' 等格式"""
    val = str(val).strip().upper()
    if val.startswith('B'):
        return -int(val[1:])
    if val.startswith('F'):
        return int(val[1:])
    try:
        return int(val)
    except ValueError:
        return 1

def floor_to_name(floor_num):
    """楼层数字转名称"""
    return FLOOR_NAME_MAP.get(floor_num, f'{floor_num}层')

def floor_to_color(floor_num):
    """根据楼层返回颜色"""
    colors = { -2: '#1a237e', -1: '#27ae60', 0: '#795548',
               1: '#e74c3c', 2: '#f39c12', 3: '#9b59b6',
               4: '#3498db', 5: '#CD853F', 6: '#00bcd4' }
    return colors.get(floor_num, '#6b7280')

def offset_coord(base, idx, total, spread=0.003):
    """在基础坐标周围偏移，避免多个建筑重叠"""
    if total <= 1:
        return base
    angle = (2 * 3.14159 * idx) / total
    return (base[0] + spread * 0.6 * (idx % 3 - 1),
            base[1] + spread * (idx // 3))


# ===== 核心解析逻辑 =====

def parse_csv(csv_path):
    """解析 CSV 文件，返回嵌套数据结构"""
    gates = OrderedDict()  # gate_name -> gate_data
    building_colors_used = set()

    with open(csv_path, 'r', encoding='utf-8-sig') as f:
        reader = csv.DictReader(f)
        # 标准化列名
        fieldnames = [n.strip().lower() for n in reader.fieldnames or []]
        name_map = {}
        for fn in fieldnames:
            if '校' in fn and '门' in fn:
                name_map[fn] = 'gate'
            elif '建' in fn:
                name_map[fn] = 'building'
            elif '楼' in fn or '层' in fn:
                name_map[fn] = 'floor'
            elif '店' in fn or '铺' in fn or '名' in fn:
                name_map[fn] = 'shop_name'
            elif '分' in fn or '类' in fn or 'cat' in fn:
                name_map[fn] = 'category'
            elif '简' in fn or '描' in fn or 'desc' in fn:
                name_map[fn] = 'description'
            elif '推' in fn or 'reason' in fn:
                name_map[fn] = 'recommend'
            elif '标' in fn or '签' in fn or 'tag' in fn:
                name_map[fn] = 'tags'
            elif 'emoji' in fn:
                name_map[fn] = 'emoji'
            elif '位' in fn and '置' in fn:
                name_map[fn] = 'location'

        for raw_row in reader:
            row = {}
            for k, v in raw_row.items():
                key = name_map.get(k.strip().lower(), k.strip().lower())
                row[key] = (v or '').strip()

            gate_name = row.get('gate', '').strip()
            building_name = row.get('building', '').strip()
            floor_raw = row.get('floor', '1').strip()
            shop_name = row.get('shop_name', '').strip()
            category = row.get('category', 'eat').strip().lower()
            description = row.get('description', '').strip()
            recommend = row.get('recommend', '').strip()
            tags_str = row.get('tags', '').strip()
            emoji = row.get('emoji', '').strip()

            if not gate_name or not shop_name:
                continue

            # 标准化校门名称
            if '号门' not in gate_name and gate_name.isdigit():
                gate_name = f'{gate_name}号门'

            # 标准化分类
            cat_map = {'吃': 'eat', '喝': 'drink', '玩': 'play', '乐': 'fun', '用': 'use',
                       '餐饮': 'eat', '美食': 'eat', '饮品': 'drink', '饮料': 'drink',
                       '娱乐': 'play', '运动': 'play', '生活': 'use', '购物': 'use',
                       '超市': 'use', '服务': 'use', '书店': 'fun', '学习': 'play'}
            category = cat_map.get(category, category)
            if category not in ['eat', 'drink', 'play', 'fun', 'use']:
                category = 'eat'

            floor_num = parse_floor(floor_raw)
            tags = [t.strip() for t in tags_str.split('|') if t.strip()] if tags_str else []

            # 自动分配 emoji
            if not emoji:
                gate_key = (gate_name, building_name, floor_num)
                used_emojis = set()
                emoji = pick_emoji(category, used_emojis)

            # 初始化校门
            if gate_name not in gates:
                meta = GATE_META.get(gate_name, {
                    'shortName': gate_name.replace('号门', ''),
                    'number': gate_name[0] if gate_name else '一',
                    'location': '',
                    'campus': '东区',
                    'desc': f'{gate_name}周边生活配套'
                })
                base = GATE_BASE_COORDS.get(gate_name, (39.9048, 119.5415))
                gates[gate_name] = {
                    'name': gate_name,
                    'meta': meta,
                    'base_coords': base,
                    'buildings': OrderedDict(),
                    'spots': [],  # insideSpots
                    'outside_spots': [],
                }

            gate = gates[gate_name]

            # 判断是建筑内店铺还是独立点位
            if building_name:
                bkey = f"{gate_name}/{building_name}"
                if bkey not in gate['buildings']:
                    bcolor = pick_building_color(building_colors_used)
                    building_colors_used.add(bcolor)
                    bidx = len(gate['buildings'])
                    bcoords = offset_coord(gate['base_coords'], bidx, 8, 0.004)
                    gate['buildings'][bkey] = {
                        'name': building_name,
                        'id': f"g{gate_name[0]}-{gen_id(building_name)}",
                        'emoji': '🏢',
                        'description': f'{building_name}，{gate_name}周边',
                        'accentColor': bcolor,
                        'lat': round(bcoords[0], 6),
                        'lng': round(bcoords[1], 6),
                        'floors': OrderedDict(),
                    }

                building = gate['buildings'][bkey]
                fkey = floor_num
                if fkey not in building['floors']:
                    building['floors'][fkey] = {
                        'floor': floor_num,
                        'floorName': floor_to_name(floor_num),
                        'color': floor_to_color(floor_num),
                        'shops': [],
                    }

                shop = {
                    'name': shop_name,
                    'category': category,
                    'emoji': emoji,
                    'description': description or f'{shop_name}，{building_name}内',
                    'recommend': recommend or f'{shop_name}，值得一来！',
                }
                if tags:
                    shop['tags'] = tags
                building['floors'][fkey]['shops'].append(shop)
            else:
                # 独立点位（insideSpots）
                spot = {
                    'name': shop_name,
                    'category': category,
                    'emoji': emoji,
                    'description': description or f'{shop_name}',
                    'recommend': recommend or f'{shop_name}，燕大必去！',
                }
                if tags:
                    spot['tags'] = tags
                gate['spots'].append(spot)

    return list(gates.values())


# ===== TypeScript 代码生成 =====

def ts_str(s):
    """转义字符串为 TypeScript 字符串字面量"""
    s = s.replace('\\', '\\\\').replace("'", "\\'").replace('\n', '\\n')
    return f"'{s}'"

def generate_ts(gates_data, output_path):
    """生成完整的 data.ts 文件"""
    lines = []
    lines.append("// 燕山大学校门生活指南 - 完整数据（含坐标）")
    lines.append(f"// 自动生成时间: {datetime.now().strftime('%Y-%m-%d %H:%M:%S')}")
    lines.append("// 燕山大学中心坐标: 39.9048, 119.5415")
    lines.append("")
    lines.append("export type Category = 'eat' | 'drink' | 'play' | 'fun' | 'use';")
    lines.append("")
    lines.append("export interface Shop {")
    lines.append("  name: string;")
    lines.append("  category: Category;")
    lines.append("  emoji: string;")
    lines.append("  description: string;")
    lines.append("  recommend: string;")
    lines.append("  tags?: string[];")
    lines.append("}")
    lines.append("")
    lines.append("export interface Floor {")
    lines.append("  floor: number;")
    lines.append("  floorName: string;")
    lines.append("  color: string;")
    lines.append("  shops: Shop[];")
    lines.append("}")
    lines.append("")
    lines.append("export interface Building {")
    lines.append("  id: string;")
    lines.append("  name: string;")
    lines.append("  emoji: string;")
    lines.append("  description: string;")
    lines.append("  accentColor: string;")
    lines.append("  lat: number;")
    lines.append("  lng: number;")
    lines.append("  floors: Floor[];")
    lines.append("}")
    lines.append("")
    lines.append("export interface Gate {")
    lines.append("  id: string;")
    lines.append("  name: string;")
    lines.append("  shortName: string;")
    lines.append("  number: string;")
    lines.append("  location: string;")
    lines.append("  campus: '东区' | '西区';")
    lines.append("  emoji: string;")
    lines.append("  description: string;")
    lines.append("  lat: number;")
    lines.append("  lng: number;")
    lines.append("  insideBuildings: Building[];")
    lines.append("  outsideBuildings: Building[];")
    lines.append("  insideSpots: Shop[];")
    lines.append("  outsideSpots: Shop[];")
    lines.append("}")
    lines.append("")
    lines.append("export const CATEGORIES: { id: Category; name: string; color: string; emoji: string }[] = [")
    lines.append("  { id: 'eat', name: '吃', color: '#ff6b35', emoji: '🍗' },")
    lines.append("  { id: 'drink', name: '喝', color: '#4ecdc4', emoji: '🥤' },")
    lines.append("  { id: 'play', name: '玩', color: '#a855f7', emoji: '🎮' },")
    lines.append("  { id: 'fun', name: '乐', color: '#f59e0b', emoji: '🎵' },")
    lines.append("  { id: 'use', name: '用', color: '#6b7280', emoji: '🛒' },")
    lines.append("];")
    lines.append("")
    lines.append("export const CAT_EMOJI: Record<string, string> = {")
    lines.append("  eat: '🍗', drink: '🥤', play: '🎮', fun: '🎵', use: '🛒',")
    lines.append("};")
    lines.append("")
    lines.append("export function getCategoryColor(cat: string): string {")
    lines.append("  return CATEGORIES.find(c => c.id === cat)?.color || '#888';")
    lines.append("}")
    lines.append("")
    lines.append("export function getCategoryName(cat: string): string {")
    lines.append("  return CATEGORIES.find(c => c.id === cat)?.name || cat;")
    lines.append("}")
    lines.append("")
    lines.append("export function getTotalShopCount(gate: Gate): number {")
    lines.append("  let count = 0;")
    lines.append("  gate.insideBuildings.forEach(b => b.floors.forEach(f => count += f.shops.length));")
    lines.append("  gate.outsideBuildings.forEach(b => b.floors.forEach(f => count += f.shops.length));")
    lines.append("  count += gate.insideSpots.length + gate.outsideSpots.length;")
    lines.append("  return count;")
    lines.append("}")
    lines.append("")
    lines.append("export function getGrandTotalShops(): number {")
    lines.append("  return GATES.reduce((sum, g) => sum + getTotalShopCount(g), 0);")
    lines.append("}")
    lines.append("")
    lines.append("export function searchAllShops(query: string): { shop: Shop; gate: Gate; building?: string; floor?: string; direction: string }[] {")
    lines.append("  const results: { shop: Shop; gate: Gate; building?: string; floor?: string; direction: string }[] = [];")
    lines.append("  const q = query.toLowerCase();")
    lines.append("  GATES.forEach(gate => {")
    lines.append("    gate.insideBuildings.forEach(b => b.floors.forEach(f => f.shops.forEach(s => {")
    lines.append("      if (s.name.toLowerCase().includes(q)) results.push({ shop: s, gate, building: b.name, floor: f.floorName, direction: '校内' });")
    lines.append("    })));")
    lines.append("    gate.outsideBuildings.forEach(b => b.floors.forEach(f => f.shops.forEach(s => {")
    lines.append("      if (s.name.toLowerCase().includes(q)) results.push({ shop: s, gate, building: b.name, floor: f.floorName, direction: '校外' });")
    lines.append("    })));")
    lines.append("    gate.insideSpots.forEach(s => { if (s.name.toLowerCase().includes(q)) results.push({ shop: s, gate, direction: '校内' }); });")
    lines.append("    gate.outsideSpots.forEach(s => { if (s.name.toLowerCase().includes(q)) results.push({ shop: s, gate, direction: '校外' }); });")
    lines.append("  });")
    lines.append("  return results;")
    lines.append("}")
    lines.append("")

    # 生成校门数据
    for gidx, gate in enumerate(gates_data):
        var_name = f"G{gate['name'].replace('号门', '')}"
        meta = gate['meta']
        lat, lng = gate['base_coords']

        lines.append(f"// ===== {gate['name']} =====")
        lines.append(f"const {var_name}: Gate = {{")
        lines.append(f"  id: {ts_str(gate['name'].replace('号门', 'gate').lower().replace('号', ''))}, name: {ts_str(gate['name'])}, shortName: {ts_str(meta['shortName'])}, number: {ts_str(meta['number'])}, location: {ts_str(meta['location'])}, campus: {ts_str(meta['campus'])}, emoji: '🚪',")
        lines.append(f"  description: {ts_str(meta['desc'])}, lat: {lat}, lng: {lng},")

        # insideBuildings
        buildings = list(gate['buildings'].values())
        inside_b = buildings[:len(buildings)//2 + 1] if len(buildings) > 1 else buildings
        outside_b = buildings[len(buildings)//2 + 1:] if len(buildings) > 1 else []

        lines.append("  insideBuildings: [")
        for b in inside_b:
            lines.append(f"    {{ id: {ts_str(b['id'])}, name: {ts_str(b['name'])}, emoji: {ts_str(b['emoji'])}, description: {ts_str(b['description'])}, accentColor: {ts_str(b['accentColor'])}, lat: {b['lat']}, lng: {b['lng']},")
            lines.append("      floors: [")
            for f in b['floors'].values():
                lines.append(f"        {{ floor: {f['floor']}, floorName: {ts_str(f['floorName'])}, color: {ts_str(f['color'])}, shops: [")
                for s in f['shops']:
                    tags_part = f", tags: [{', '.join(ts_str(t) for t in s['tags'])}]" if s.get('tags') else ""
                    lines.append(f"          {{ name: {ts_str(s['name'])}, category: '{s['category']}', emoji: {ts_str(s['emoji'])}, description: {ts_str(s['description'])}, recommend: {ts_str(s['recommend'])}{tags_part} }},")
                lines.append("        ]},")
            lines.append("      ]")
            lines.append("    },")
        lines.append("  ],")

        # outsideBuildings
        lines.append("  outsideBuildings: [")
        for b in outside_b:
            lines.append(f"    {{ id: {ts_str(b['id'])}, name: {ts_str(b['name'])}, emoji: {ts_str(b['emoji'])}, description: {ts_str(b['description'])}, accentColor: {ts_str(b['accentColor'])}, lat: {b['lat']}, lng: {b['lng']},")
            lines.append("      floors: [")
            for f in b['floors'].values():
                lines.append(f"        {{ floor: {f['floor']}, floorName: {ts_str(f['floorName'])}, color: {ts_str(f['color'])}, shops: [")
                for s in f['shops']:
                    tags_part = f", tags: [{', '.join(ts_str(t) for t in s['tags'])}]" if s.get('tags') else ""
                    lines.append(f"          {{ name: {ts_str(s['name'])}, category: '{s['category']}', emoji: {ts_str(s['emoji'])}, description: {ts_str(s['description'])}, recommend: {ts_str(s['recommend'])}{tags_part} }},")
                lines.append("        ]},")
            lines.append("      ]")
            lines.append("    },")
        lines.append("  ],")

        # insideSpots
        lines.append("  insideSpots: [")
        for s in gate['spots']:
            tags_part = f", tags: [{', '.join(ts_str(t) for t in s['tags'])}]" if s.get('tags') else ""
            lines.append(f"    {{ name: {ts_str(s['name'])}, category: '{s['category']}', emoji: {ts_str(s['emoji'])}, description: {ts_str(s['description'])}, recommend: {ts_str(s['recommend'])}{tags_part} }},")
        lines.append("  ],")

        lines.append("  outsideSpots: [")
        for s in gate['outside_spots']:
            tags_part = f", tags: [{', '.join(ts_str(t) for t in s['tags'])}]" if s.get('tags') else ""
            lines.append(f"    {{ name: {ts_str(s['name'])}, category: '{s['category']}', emoji: {ts_str(s['emoji'])}, description: {ts_str(s['description'])}, recommend: {ts_str(s['recommend'])}{tags_part} }},")
        lines.append("  ]")
        lines.append("};")
        lines.append("")

    # GATES export
    var_names = [f"G{g['name'].replace('号门', '')}" for g in gates_data]
    lines.append(f"export const GATES: Gate[] = [{', '.join(var_names)}];")
    lines.append("")

    # Map markers
    lines.append("// 所有店铺marker数据（用于地图）")
    lines.append("export function getAllMapMarkers() {")
    lines.append("  const markers: { lat: number; lng: number; name: string; emoji: string; category: Category; gateName: string; type: 'gate' | 'building' | 'shop' }[] = [];")
    lines.append("  GATES.forEach(g => {")
    lines.append("    markers.push({ lat: g.lat, lng: g.lng, name: g.name, emoji: g.emoji, category: 'use', gateName: g.name, type: 'gate' });")
    lines.append("    [...g.insideBuildings, ...g.outsideBuildings].forEach(b => {")
    lines.append("      markers.push({ lat: b.lat, lng: b.lng, name: b.name, emoji: b.emoji, category: 'use', gateName: g.name, type: 'building' });")
    lines.append("    });")
    lines.append("  });")
    lines.append("  return markers;")
    lines.append("}")

    # 写入文件
    with open(output_path, 'w', encoding='utf-8') as f:
        f.write('\n'.join(lines))

    total_shops = sum(
        len(f['shops'])
        for g in gates_data
        for b in g['buildings'].values()
        for f in b['floors'].values()
    ) + sum(len(g['spots']) + len(g['outside_spots']) for g in gates_data)

    print(f"✅ 生成完成: {output_path}")
    print(f"   校门数量: {len(gates_data)}")
    print(f"   建筑数量: {sum(len(g['buildings']) for g in gates_data)}")
    print(f"   总店铺数: {total_shops}")
    return True


def generate_template_csv(output_path):
    """生成示例 CSV 模板"""
    rows = [
        ['校门', '建筑', '楼层', '店铺名', '分类', '简介', '推荐理由', '标签'],
        ['1号门', '正门商业区', '1', '熙成烧烤', 'eat', '老牌烧烤东北风味', '毕业聚餐首选！烤茄子是一绝', '烧烤|聚餐|东北菜'],
        ['1号门', '正门商业区', '1', '蜜雪冰城', 'drink', '性价比之王', '4块钱柠檬水！甜筒2块比脸还大', '奶茶|平价|甜品'],
        ['1号门', '', '', '燕鸣湖畔', 'fun', '图书馆旁的湖泊', '湖边长椅是情侣约会NO.1', '风景|约会|拍照'],
        ['4号门', '广缘超市', '1', '瑞幸咖啡', 'drink', '生椰拿铁爆款', '早八人救星！9.9一杯', '咖啡|平价|早八'],
        ['4号门', '广缘超市', '2', '生鲜果蔬区', 'use', '晚上8点打折', '晚上8点后来捡漏！水果半价', '超市|水果|打折'],
        ['7号门', '茂业天地', '-1', '永辉超市', 'use', '周三88折', '每周三会员日全场88折！', '超市|会员|打折'],
        ['7号门', '茂业天地', '3', '米村拌饭', 'eat', '朝鲜拌饭', '石锅拌饭加蛋28！锅巴焦香', '韩餐|石锅|拌饭'],
        ['7号门', '茂业天地', '4', 'IMAX影城', 'fun', '学生半价', 'IMAX效果贼好！便宜20', '电影|IMAX|学生优惠'],
        ['2号门', '东区一食堂', '1', '老张煎饼果子', 'eat', '传奇煎饼摊', '毕业生最怀念！6块一套加里脊', '早餐|煎饼|排队'],
        ['2号门', '东区一食堂', '2', '大榕树餐厅', 'eat', '有大榕树景观', '燕大最浪漫食堂！拍照像网红店', '网红|拍照|浪漫'],
        ['2号门', '燕大夜市', '1', '燕大夜市炸串', 'eat', 'C位炸串摊十年老店', '蘑菇和年糕必点！排队20分钟值得', '夜市|炸串|排队'],
        ['3号门', '文昌路小吃街', '1', '张记肉夹馍', 'eat', '陕西风味', '馍现烤酥脆掉渣！8块', '小吃|肉夹馍|陕西'],
    ]
    with open(output_path, 'w', encoding='utf-8-sig', newline='') as f:
        writer = csv.writer(f)
        writer.writerows(rows)
    print(f"✅ 模板已生成: {output_path}")


def main():
    import argparse
    parser = argparse.ArgumentParser(description='CSV 数据导入脚本 - 燕山大学生活指南')
    parser.add_argument('input', nargs='?', help='输入 CSV 文件路径')
    parser.add_argument('output', nargs='?', default='../src/data.ts', help='输出 data.ts 路径 (默认: ../src/data.ts)')
    parser.add_argument('--template', '-t', action='store_true', help='生成示例 CSV 模板')
    args = parser.parse_args()

    script_dir = os.path.dirname(os.path.abspath(__file__))

    if args.template:
        template_path = os.path.join(script_dir, 'template.csv')
        generate_template_csv(template_path)
        return

    if not args.input:
        # 尝试查找默认 CSV 文件
        default_csv = os.path.join(script_dir, 'shops.csv')
        if os.path.exists(default_csv):
            args.input = default_csv
        else:
            print("❌ 错误: 请提供 CSV 文件路径，或使用 -t 生成模板")
            print(f"   示例: python {sys.argv[0]} shops.csv ../src/data.ts")
            print(f"   模板: python {sys.argv[0]} -t")
            sys.exit(1)

    input_path = args.input if os.path.isabs(args.input) else os.path.abspath(args.input)
    output_path = args.output if os.path.isabs(args.output) else os.path.abspath(args.output)

    if not os.path.exists(input_path):
        print(f"❌ 错误: 找不到输入文件: {input_path}")
        sys.exit(1)

    print(f"📖 读取 CSV: {input_path}")
    gates_data = parse_csv(input_path)

    if not gates_data:
        print("❌ 错误: CSV 中没有有效数据")
        sys.exit(1)

    print(f"\n📝 生成 TypeScript: {output_path}")
    os.makedirs(os.path.dirname(output_path), exist_ok=True)
    generate_ts(gates_data, output_path)

    print(f"\n🎉 完成！请运行 `npm run build` 重新构建项目。")


if __name__ == '__main__':
    main()
