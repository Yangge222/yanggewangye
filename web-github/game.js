/* 再刮一张 - Android WebView 版
 * 由 刮刮乐.py 移植：像素风素材 NEAREST 放大、三栏桌面、桌面多卡、刮卡、
 * 兑换结算、100 节点升级树（气运 28 / 刮力 26 / 财路 30 / 财神 16，分支分页）、
 * 3 个存档位、概率配置、背景音乐与音效。
 * 升级树 EFFECT_MAP 中的节点数值真实生效，其余标记为「预留」；财神枝需三枝各点亮 15 个节点。
 */
(function () {
'use strict';

// ------------------------------------------------------------------ 常量 / 数据
var ROWS = 3, COLS = 4, N_CELLS = 12;
var RED_IMG = 'redpacket.png';
// 由底图 32x48 扫描白色格子得到的精确坐标（x0,y0,x1,y1，半开区间）
var RECTS_NATIVE = [
  [2,18,8,24], [9,18,15,24], [16,18,22,24], [23,18,30,24],
  [2,25,8,31], [9,25,15,31], [16,25,22,31], [23,25,30,31],
  [2,32,8,39], [9,32,15,39], [16,32,22,39], [23,32,30,39]
];
var DEFAULT_CONFIG = {
  '买卡价格': 40,
  '背景音乐音量': 0.30,
  '音效音量': 1.0,
  '音效增益': 1.8,
  '每局红包数': {'0': 15, '1': 15, '2': 55, '3': 15},
  '红包金额档': [
    {'金额': 10, '权重': 40}, {'金额': 20, '权重': 30}, {'金额': 50, '权重': 18},
    {'金额': 100, '权重': 10}, {'金额': 1000, '权重': 2}
  ],
  '不加钱图案': [
    {'图片': 'yuanbao.png', '权重': 30}, {'图片': 'coin.png', '权重': 30},
    {'图片': 'goldbar.png', '权重': 25}, {'图片': 'coin_nohole.png', '权重': 15}
  ]
};
// 来源：新建文本文档 (6).txt，共 549 节点。
// 大图拖动式：每个节点带 (wx, wy) 世界坐标，运行期平移视口查看整树。
var UNLOCK_NEED = 12, TREE_COLS = 6;
var TREE_CAPTION = "中轴61 · 刮力/手气/进财/聚宝 各112 · 枢纽18 · 无限池21 · 终极1（拖动查看整树）";
var BRANCHES = [
  {key:"M", name:"中轴", sub:"M00–M60", color:"#ffd75a", col:0},
  {key:"G1", name:"刮力", sub:"右上", color:"#aaeb8c", col:0},
  {key:"L2", name:"手气", sub:"左上", color:"#78d7ff", col:0},
  {key:"R1", name:"进财", sub:"右下", color:"#ffa56e", col:0},
  {key:"R2", name:"聚宝", sub:"左下", color:"#c896ff", col:0},
  {key:"X", name:"枢纽", sub:"枝间连接", color:"#ffeba0", col:0},
  {key:"INF", name:"无限池", sub:"等级无上限", color:"#ff82be", col:0},
  {key:"F", name:"终极", sub:"恭喜发财", color:"#ff7878", col:0},
];
var BRANCH_COLOR = {M:"#ffd75a", G1:"#aaeb8c", L2:"#78d7ff", R1:"#ffa56e", R2:"#c896ff", X:"#ffeba0", INF:"#ff82be", F:"#ff7878"};
var UPGRADE_NODES = [
  {"id": "M00", "name": "第一张", "desc": "解锁升级树", "cost": 0, "prereq": [], "effect": "解锁升级树", "branch": "M", "glyph": "第", "pos": "中轴 · 阶段①", "impl": false, "seg": 0, "stage": 1, "wx": 0, "wy": 0},
  {"id": "M01", "name": "握笔", "desc": "笔刷半径+1", "cost": 50, "prereq": ["M00"], "effect": "笔刷半径+1", "branch": "M", "glyph": "握", "pos": "中轴 · 阶段①", "impl": true, "seg": 0, "stage": 1, "wx": -170, "wy": 0.0},
  {"id": "M02", "name": "稳手", "desc": "刮除速度+5%", "cost": 80, "prereq": ["M01"], "effect": "刮除速度+5%", "branch": "M", "glyph": "稳", "pos": "中轴 · 阶段①", "impl": true, "seg": 0, "stage": 1, "wx": -225, "wy": 1.4},
  {"id": "M03", "name": "小本经营", "desc": "买卡价-3%", "cost": 120, "prereq": ["M02"], "effect": "买卡价-3%", "branch": "M", "glyph": "小", "pos": "中轴 · 阶段①", "impl": true, "seg": 0, "stage": 1, "wx": -280, "wy": 2.8},
  {"id": "M04", "name": "直觉", "desc": "中奖概率+2%", "cost": 180, "prereq": ["M03"], "effect": "中奖概率+2%", "branch": "M", "glyph": "直", "pos": "中轴 · 阶段①", "impl": true, "seg": 0, "stage": 1, "wx": -335, "wy": 4.1},
  {"id": "M05", "name": "手感", "desc": "连续刮卡不减速", "cost": 260, "prereq": ["M04"], "effect": "连续刮卡不减速", "branch": "M", "glyph": "手", "pos": "中轴 · 阶段①", "impl": false, "seg": 0, "stage": 1, "wx": -390, "wy": 5.5},
  {"id": "M06", "name": "粗笔", "desc": "笔刷半径+1", "cost": 380, "prereq": ["M05"], "effect": "笔刷半径+1", "branch": "M", "glyph": "粗", "pos": "中轴 · 阶段①", "impl": true, "seg": 0, "stage": 1, "wx": -445, "wy": 6.8},
  {"id": "M07", "name": "熟练", "desc": "刮除速度+8%", "cost": 520, "prereq": ["M06"], "effect": "刮除速度+8%", "branch": "M", "glyph": "熟", "pos": "中轴 · 阶段①", "impl": true, "seg": 0, "stage": 1, "wx": -500, "wy": 8.2},
  {"id": "M08", "name": "批量", "desc": "一次买2张", "cost": 700, "prereq": ["M07"], "effect": "一次买2张", "branch": "M", "glyph": "批", "pos": "中轴 · 阶段①", "impl": false, "seg": 0, "stage": 1, "wx": -555, "wy": 9.5},
  {"id": "M09", "name": "铜钱眼", "desc": "铜钱权重+5%", "cost": 900, "prereq": ["M08"], "effect": "铜钱权重+5%", "branch": "M", "glyph": "铜", "pos": "中轴 · 阶段①", "impl": true, "seg": 0, "stage": 1, "wx": -610, "wy": 10.7},
  {"id": "M10", "name": "初次兑换", "desc": "解锁福气兑换", "cost": 1150, "prereq": ["M09"], "effect": "解锁福气兑换", "branch": "M", "glyph": "初", "pos": "中轴 · 阶段①", "impl": false, "seg": 0, "stage": 1, "wx": -665, "wy": 12.0},
  {"id": "M11", "name": "笔刷进阶", "desc": "笔刷半径+2", "cost": 1400, "prereq": ["M10"], "effect": "笔刷半径+2", "branch": "M", "glyph": "笔", "pos": "中轴 · 阶段①", "impl": true, "seg": 0, "stage": 1, "wx": -720, "wy": 13.2},
  {"id": "M12", "name": "刮力分叉", "desc": "解锁右上刮力①", "cost": 1700, "prereq": ["M11"], "effect": "解锁右上刮力①", "branch": "M", "glyph": "刮", "pos": "中轴 · 阶段①", "impl": false, "seg": 0, "stage": 1, "wx": -775, "wy": 14.4},
  {"id": "M13", "name": "气运初开", "desc": "中奖概率+3%", "cost": 2100, "prereq": ["M12"], "effect": "中奖概率+3%", "branch": "M", "glyph": "气", "pos": "中轴 · 阶段②", "impl": true, "seg": 1, "stage": 2, "wx": -830, "wy": 15.5},
  {"id": "M14", "name": "折扣", "desc": "买卡价-5%", "cost": 2600, "prereq": ["M13"], "effect": "买卡价-5%", "branch": "M", "glyph": "折", "pos": "中轴 · 阶段②", "impl": true, "seg": 1, "stage": 2, "wx": -885, "wy": 16.6},
  {"id": "M15", "name": "手速", "desc": "刮除速度+10%", "cost": 3200, "prereq": ["M14"], "effect": "刮除速度+10%", "branch": "M", "glyph": "手", "pos": "中轴 · 阶段②", "impl": true, "seg": 1, "stage": 2, "wx": -940, "wy": 17.6},
  {"id": "M16", "name": "小奖偏好", "desc": "小奖权重+8%", "cost": 3900, "prereq": ["M15"], "effect": "小奖权重+8%", "branch": "M", "glyph": "小", "pos": "中轴 · 阶段②", "impl": false, "seg": 1, "stage": 2, "wx": -995, "wy": 18.6},
  {"id": "M17", "name": "双笔", "desc": "笔刷半径+2", "cost": 4700, "prereq": ["M16"], "effect": "笔刷半径+2", "branch": "M", "glyph": "双", "pos": "中轴 · 阶段②", "impl": true, "seg": 1, "stage": 2, "wx": -1050, "wy": 19.6},
  {"id": "M18", "name": "返利初现", "desc": "收益+5%", "cost": 5600, "prereq": ["M17"], "effect": "收益+5%", "branch": "M", "glyph": "返", "pos": "中轴 · 阶段②", "impl": true, "seg": 1, "stage": 2, "wx": -1105, "wy": 20.5},
  {"id": "M19", "name": "空奖削减", "desc": "空奖概率-5%", "cost": 6600, "prereq": ["M18"], "effect": "空奖概率-5%", "branch": "M", "glyph": "空", "pos": "中轴 · 阶段②", "impl": true, "seg": 1, "stage": 2, "wx": -1160, "wy": 21.3},
  {"id": "M20", "name": "手气分叉", "desc": "解锁左上手气①", "cost": 7800, "prereq": ["M19"], "effect": "解锁左上手气①", "branch": "M", "glyph": "手", "pos": "中轴 · 阶段②", "impl": false, "seg": 1, "stage": 2, "wx": -1215, "wy": 22.0},
  {"id": "M21", "name": "综合强化", "desc": "全属性小幅+", "cost": 9200, "prereq": ["M20"], "effect": "全属性小幅+", "branch": "M", "glyph": "综", "pos": "中轴 · 阶段②", "impl": false, "seg": 1, "stage": 2, "wx": -1270, "wy": 22.7},
  {"id": "M22", "name": "买卡效率", "desc": "一次买3张", "cost": 10800, "prereq": ["M21"], "effect": "一次买3张", "branch": "M", "glyph": "买", "pos": "中轴 · 阶段②", "impl": false, "seg": 1, "stage": 2, "wx": -1325, "wy": 23.4},
  {"id": "M23", "name": "刮速进阶", "desc": "刮除速度+12%", "cost": 12600, "prereq": ["M22"], "effect": "刮除速度+12%", "branch": "M", "glyph": "刮", "pos": "中轴 · 阶段②", "impl": true, "seg": 1, "stage": 2, "wx": -1380, "wy": 24.0},
  {"id": "M24", "name": "进财分叉", "desc": "解锁右下进财①", "cost": 14600, "prereq": ["M23"], "effect": "解锁右下进财①", "branch": "M", "glyph": "进", "pos": "中轴 · 阶段②", "impl": false, "seg": 1, "stage": 2, "wx": -1435, "wy": 24.5},
  {"id": "M25", "name": "笔刷大师", "desc": "笔刷半径+3", "cost": 17000, "prereq": ["M24"], "effect": "笔刷半径+3", "branch": "M", "glyph": "笔", "pos": "中轴 · 阶段②", "impl": true, "seg": 1, "stage": 2, "wx": -1490, "wy": 24.9},
  {"id": "M26", "name": "中奖直觉", "desc": "中奖概率+4%", "cost": 19600, "prereq": ["M25"], "effect": "中奖概率+4%", "branch": "M", "glyph": "中", "pos": "中轴 · 阶段③", "impl": true, "seg": 2, "stage": 3, "wx": -1545, "wy": 25.3},
  {"id": "M27", "name": "收益加成", "desc": "收益+8%", "cost": 22500, "prereq": ["M26"], "effect": "收益+8%", "branch": "M", "glyph": "收", "pos": "中轴 · 阶段③", "impl": true, "seg": 2, "stage": 3, "wx": -1600, "wy": 25.5},
  {"id": "M28", "name": "小奖丰收", "desc": "小奖金额+10%", "cost": 25600, "prereq": ["M27"], "effect": "小奖金额+10%", "branch": "M", "glyph": "小", "pos": "中轴 · 阶段③", "impl": true, "seg": 2, "stage": 3, "wx": -1655, "wy": 25.8},
  {"id": "M29", "name": "兑换优化", "desc": "福气兑换+10%", "cost": 29000, "prereq": ["M28"], "effect": "福气兑换+10%", "branch": "M", "glyph": "兑", "pos": "中轴 · 阶段③", "impl": false, "seg": 2, "stage": 3, "wx": -1710, "wy": 25.9},
  {"id": "M30", "name": "聚宝分叉", "desc": "解锁左下聚宝①", "cost": 32800, "prereq": ["M29"], "effect": "解锁左下聚宝①", "branch": "M", "glyph": "聚", "pos": "中轴 · 阶段③", "impl": false, "seg": 2, "stage": 3, "wx": -1765, "wy": 26.0},
  {"id": "M31", "name": "综合跃升", "desc": "全属性中幅+", "cost": 37000, "prereq": ["M30"], "effect": "全属性中幅+", "branch": "M", "glyph": "综", "pos": "中轴 · 阶段③", "impl": false, "seg": 2, "stage": 3, "wx": -1820, "wy": 26.0},
  {"id": "M32", "name": "买卡精通", "desc": "买卡价-8%", "cost": 41500, "prereq": ["M31"], "effect": "买卡价-8%", "branch": "M", "glyph": "买", "pos": "中轴 · 阶段③", "impl": true, "seg": 2, "stage": 3, "wx": -1875, "wy": 25.9},
  {"id": "M33", "name": "极速刮", "desc": "刮除速度+15%", "cost": 46500, "prereq": ["M32"], "effect": "刮除速度+15%", "branch": "M", "glyph": "极", "pos": "中轴 · 阶段③", "impl": true, "seg": 2, "stage": 3, "wx": -1930, "wy": 25.8},
  {"id": "M34", "name": "刮力二段", "desc": "解锁右上刮力②", "cost": 52000, "prereq": ["M33"], "effect": "解锁右上刮力②", "branch": "M", "glyph": "刮", "pos": "中轴 · 阶段③", "impl": false, "seg": 2, "stage": 3, "wx": -1985, "wy": 25.5},
  {"id": "M35", "name": "气运加身", "desc": "中奖概率+5%", "cost": 58000, "prereq": ["M34"], "effect": "中奖概率+5%", "branch": "M", "glyph": "气", "pos": "中轴 · 阶段③", "impl": true, "seg": 2, "stage": 3, "wx": -2040, "wy": 25.3},
  {"id": "M36", "name": "倍率初成", "desc": "收益+10%", "cost": 64500, "prereq": ["M35"], "effect": "收益+10%", "branch": "M", "glyph": "倍", "pos": "中轴 · 阶段③", "impl": true, "seg": 2, "stage": 3, "wx": -2095, "wy": 24.9},
  {"id": "M37", "name": "大奖微光", "desc": "大奖权重+5%", "cost": 71500, "prereq": ["M36"], "effect": "大奖权重+5%", "branch": "M", "glyph": "大", "pos": "中轴 · 阶段③", "impl": true, "seg": 2, "stage": 3, "wx": -2150, "wy": 24.5},
  {"id": "M38", "name": "空奖远离", "desc": "空奖概率-8%", "cost": 79000, "prereq": ["M37"], "effect": "空奖概率-8%", "branch": "M", "glyph": "空", "pos": "中轴 · 阶段③", "impl": true, "seg": 2, "stage": 3, "wx": -2205, "wy": 24.0},
  {"id": "M39", "name": "被动萌芽", "desc": "被动收益+5%", "cost": 87000, "prereq": ["M38"], "effect": "被动收益+5%", "branch": "M", "glyph": "被", "pos": "中轴 · 阶段④", "impl": true, "seg": 3, "stage": 4, "wx": -2260, "wy": 23.4},
  {"id": "M40", "name": "手气二段", "desc": "解锁左上手气②", "cost": 96000, "prereq": ["M39"], "effect": "解锁左上手气②", "branch": "M", "glyph": "手", "pos": "中轴 · 阶段④", "impl": false, "seg": 3, "stage": 4, "wx": -2315, "wy": 22.7},
  {"id": "M41", "name": "综合大成", "desc": "全属性中幅+", "cost": 105000, "prereq": ["M40"], "effect": "全属性中幅+", "branch": "M", "glyph": "综", "pos": "中轴 · 阶段④", "impl": false, "seg": 3, "stage": 4, "wx": -2370, "wy": 22.0},
  {"id": "M42", "name": "买卡宗师", "desc": "一次买4张", "cost": 115000, "prereq": ["M41"], "effect": "一次买4张", "branch": "M", "glyph": "买", "pos": "中轴 · 阶段④", "impl": false, "seg": 3, "stage": 4, "wx": -2425, "wy": 21.3},
  {"id": "M43", "name": "神速手", "desc": "刮除速度+18%", "cost": 126000, "prereq": ["M42"], "effect": "刮除速度+18%", "branch": "M", "glyph": "神", "pos": "中轴 · 阶段④", "impl": true, "seg": 3, "stage": 4, "wx": -2480, "wy": 20.5},
  {"id": "M44", "name": "进财二段", "desc": "解锁右下进财②", "cost": 138000, "prereq": ["M43"], "effect": "解锁右下进财②", "branch": "M", "glyph": "进", "pos": "中轴 · 阶段④", "impl": false, "seg": 3, "stage": 4, "wx": -2535, "wy": 19.6},
  {"id": "M45", "name": "笔刷宗师", "desc": "笔刷半径+4", "cost": 151000, "prereq": ["M44"], "effect": "笔刷半径+4", "branch": "M", "glyph": "笔", "pos": "中轴 · 阶段④", "impl": true, "seg": 3, "stage": 4, "wx": -2590, "wy": 18.6},
  {"id": "M46", "name": "中奖宗师", "desc": "中奖概率+6%", "cost": 165000, "prereq": ["M45"], "effect": "中奖概率+6%", "branch": "M", "glyph": "中", "pos": "中轴 · 阶段④", "impl": true, "seg": 3, "stage": 4, "wx": -2645, "wy": 17.6},
  {"id": "M47", "name": "收益宗师", "desc": "收益+15%", "cost": 180000, "prereq": ["M46"], "effect": "收益+15%", "branch": "M", "glyph": "收", "pos": "中轴 · 阶段④", "impl": true, "seg": 3, "stage": 4, "wx": -2700, "wy": 16.6},
  {"id": "M48", "name": "小奖宗师", "desc": "小奖金额+20%", "cost": 196000, "prereq": ["M47"], "effect": "小奖金额+20%", "branch": "M", "glyph": "小", "pos": "中轴 · 阶段④", "impl": true, "seg": 3, "stage": 4, "wx": -2755, "wy": 15.5},
  {"id": "M49", "name": "兑换宗师", "desc": "福气兑换+20%", "cost": 213000, "prereq": ["M48"], "effect": "福气兑换+20%", "branch": "M", "glyph": "兑", "pos": "中轴 · 阶段④", "impl": false, "seg": 3, "stage": 4, "wx": -2810, "wy": 14.4},
  {"id": "M50", "name": "聚宝二段", "desc": "解锁左下聚宝②", "cost": 232000, "prereq": ["M49"], "effect": "解锁左下聚宝②", "branch": "M", "glyph": "聚", "pos": "中轴 · 阶段④", "impl": false, "seg": 3, "stage": 4, "wx": -2865, "wy": 13.2},
  {"id": "M51", "name": "综合巅峰", "desc": "全属性大幅+", "cost": 252000, "prereq": ["M50"], "effect": "全属性大幅+", "branch": "M", "glyph": "综", "pos": "中轴 · 阶段④", "impl": false, "seg": 3, "stage": 4, "wx": -2920, "wy": 12.0},
  {"id": "M52", "name": "买卡帝王", "desc": "买卡价-12%", "cost": 273000, "prereq": ["M51"], "effect": "买卡价-12%", "branch": "M", "glyph": "买", "pos": "中轴 · 阶段⑤", "impl": true, "seg": 4, "stage": 5, "wx": -2975, "wy": 10.7},
  {"id": "M53", "name": "极速帝王", "desc": "刮除速度+22%", "cost": 296000, "prereq": ["M52"], "effect": "刮除速度+22%", "branch": "M", "glyph": "极", "pos": "中轴 · 阶段⑤", "impl": true, "seg": 4, "stage": 5, "wx": -3030, "wy": 9.5},
  {"id": "M54", "name": "刮力三段", "desc": "解锁右上刮力③", "cost": 320000, "prereq": ["M53"], "effect": "解锁右上刮力③", "branch": "M", "glyph": "刮", "pos": "中轴 · 阶段⑤", "impl": false, "seg": 4, "stage": 5, "wx": -3085, "wy": 8.2},
  {"id": "M55", "name": "气运帝王", "desc": "中奖概率+7%", "cost": 345000, "prereq": ["M54"], "effect": "中奖概率+7%", "branch": "M", "glyph": "气", "pos": "中轴 · 阶段⑤", "impl": true, "seg": 4, "stage": 5, "wx": -3140, "wy": 6.8},
  {"id": "M56", "name": "倍率帝王", "desc": "收益+20%", "cost": 372000, "prereq": ["M55"], "effect": "收益+20%", "branch": "M", "glyph": "倍", "pos": "中轴 · 阶段⑤", "impl": true, "seg": 4, "stage": 5, "wx": -3195, "wy": 5.5},
  {"id": "M57", "name": "大奖显现", "desc": "大奖权重+8%", "cost": 400000, "prereq": ["M56"], "effect": "大奖权重+8%", "branch": "M", "glyph": "大", "pos": "中轴 · 阶段⑤", "impl": true, "seg": 4, "stage": 5, "wx": -3250, "wy": 4.1},
  {"id": "M58", "name": "空奖绝迹", "desc": "空奖概率-12%", "cost": 430000, "prereq": ["M57"], "effect": "空奖概率-12%", "branch": "M", "glyph": "空", "pos": "中轴 · 阶段⑤", "impl": true, "seg": 4, "stage": 5, "wx": -3305, "wy": 2.8},
  {"id": "M59", "name": "被动成型", "desc": "被动收益+10%", "cost": 462000, "prereq": ["M58"], "effect": "被动收益+10%", "branch": "M", "glyph": "被", "pos": "中轴 · 阶段⑤", "impl": true, "seg": 4, "stage": 5, "wx": -3360, "wy": 1.4},
  {"id": "M60", "name": "终局之门", "desc": "解锁全部枝⑤+无限池", "cost": 500000, "prereq": ["M59"], "effect": "解锁全部枝⑤+无限池", "branch": "M", "glyph": "终", "pos": "中轴 · 阶段⑤", "impl": false, "seg": 4, "stage": 5, "wx": -3415, "wy": 0.0},
  {"id": "G1A01", "name": "灵活手指", "desc": "笔刷半径+1", "cost": 60, "prereq": ["M12"], "effect": "笔刷半径+1", "branch": "G1", "glyph": "灵", "pos": "刮力 · 阶段①", "impl": true, "seg": 0, "stage": 1, "wx": 127.2, "wy": -79.5},
  {"id": "G1A02", "name": "快刮手", "desc": "刮除速度+10%", "cost": 120, "prereq": ["G1A01"], "effect": "刮除速度+10%", "branch": "G1", "glyph": "快", "pos": "刮力 · 阶段①", "impl": true, "seg": 0, "stage": 1, "wx": 174.5, "wy": -109.4},
  {"id": "G1A03", "name": "宽笔刷", "desc": "笔刷半径+2", "cost": 200, "prereq": ["G1A02"], "effect": "笔刷半径+2", "branch": "G1", "glyph": "宽", "pos": "刮力 · 阶段①", "impl": true, "seg": 0, "stage": 1, "wx": 221.7, "wy": -139.4},
  {"id": "G1A04", "name": "铁指功", "desc": "单次刮除面积+20%", "cost": 320, "prereq": ["G1A03"], "effect": "单次刮除面积+20%", "branch": "G1", "glyph": "铁", "pos": "刮力 · 阶段①", "impl": true, "seg": 0, "stage": 1, "wx": 268.8, "wy": -169.6},
  {"id": "G1A05", "name": "巧手", "desc": "刮卡无体力损耗", "cost": 480, "prereq": ["G1A04"], "effect": "刮卡无体力损耗", "branch": "G1", "glyph": "巧", "pos": "刮力 · 阶段①", "impl": false, "seg": 0, "stage": 1, "wx": 315.8, "wy": -199.9},
  {"id": "G1A06", "name": "刮刮乐达人", "desc": "刮除速度+15%", "cost": 680, "prereq": ["G1A05"], "effect": "刮除速度+15%", "branch": "G1", "glyph": "刮", "pos": "刮力 · 阶段①", "impl": true, "seg": 0, "stage": 1, "wx": 362.7, "wy": -230.4},
  {"id": "G1A07", "name": "猛刮", "desc": "笔刷半径+2", "cost": 920, "prereq": ["G1A06"], "effect": "笔刷半径+2", "branch": "G1", "glyph": "猛", "pos": "刮力 · 阶段①", "impl": true, "seg": 0, "stage": 1, "wx": 409.5, "wy": -261.0},
  {"id": "G1A08", "name": "一刮一片", "desc": "单次刮除一整行", "cost": 1200, "prereq": ["G1A07"], "effect": "单次刮除一整行", "branch": "G1", "glyph": "一", "pos": "刮力 · 阶段①", "impl": true, "seg": 0, "stage": 1, "wx": 456.2, "wy": -291.7},
  {"id": "G1A09", "name": "快手如风", "desc": "刮除速度+20%", "cost": 1550, "prereq": ["G1A08"], "effect": "刮除速度+20%", "branch": "G1", "glyph": "快", "pos": "刮力 · 阶段①", "impl": true, "seg": 0, "stage": 1, "wx": 502.9, "wy": -322.6},
  {"id": "G1A10", "name": "铁砂掌", "desc": "笔刷半径×1.2", "cost": 1950, "prereq": ["G1A09"], "effect": "笔刷半径×1.2", "branch": "G1", "glyph": "铁", "pos": "刮力 · 阶段①", "impl": false, "seg": 0, "stage": 1, "wx": 549.4, "wy": -353.6},
  {"id": "G1A11", "name": "连刮不断", "desc": "连续刮卡无减速", "cost": 2400, "prereq": ["G1A10"], "effect": "连续刮卡无减速", "branch": "G1", "glyph": "连", "pos": "刮力 · 阶段①", "impl": false, "seg": 0, "stage": 1, "wx": 595.9, "wy": -384.7},
  {"id": "G1A12", "name": "刮力初成", "desc": "笔刷+15% 速度+15%", "cost": 2900, "prereq": ["G1A11"], "effect": "笔刷+15% 速度+15%", "branch": "G1", "glyph": "刮", "pos": "刮力 · 阶段①", "impl": true, "seg": 0, "stage": 1, "wx": 642.3, "wy": -416.0},
  {"id": "G1B01", "name": "精准落点", "desc": "误刮减少", "cost": 3800, "prereq": ["M34", "G1A12"], "effect": "误刮减少", "branch": "G1", "glyph": "精", "pos": "刮力 · 阶段②", "impl": false, "seg": 1, "stage": 2, "wx": 688.6, "wy": -447.5},
  {"id": "G1B02", "name": "暴风刮手", "desc": "刮除速度+25%", "cost": 5000, "prereq": ["G1B01"], "effect": "刮除速度+25%", "branch": "G1", "glyph": "暴", "pos": "刮力 · 阶段②", "impl": true, "seg": 1, "stage": 2, "wx": 734.8, "wy": -479.0},
  {"id": "G1B03", "name": "巨刷", "desc": "笔刷半径×1.3", "cost": 6500, "prereq": ["G1B02"], "effect": "笔刷半径×1.3", "branch": "G1", "glyph": "巨", "pos": "刮力 · 阶段②", "impl": true, "seg": 1, "stage": 2, "wx": 780.9, "wy": -510.7},
  {"id": "G1B04", "name": "三连刮", "desc": "单次刮除三行", "cost": 8300, "prereq": ["G1B03"], "effect": "单次刮除三行", "branch": "G1", "glyph": "三", "pos": "刮力 · 阶段②", "impl": true, "seg": 1, "stage": 2, "wx": 826.9, "wy": -542.6},
  {"id": "G1B05", "name": "电光手", "desc": "刮除速度×1.3", "cost": 10500, "prereq": ["G1B04"], "effect": "刮除速度×1.3", "branch": "G1", "glyph": "电", "pos": "刮力 · 阶段②", "impl": true, "seg": 1, "stage": 2, "wx": 872.8, "wy": -574.5},
  {"id": "G1B06", "name": "透视眼Ⅰ", "desc": "买卡可看1格", "cost": 13000, "prereq": ["G1B05"], "effect": "买卡可看1格", "branch": "G1", "glyph": "透", "pos": "刮力 · 阶段②", "impl": true, "seg": 1, "stage": 2, "wx": 918.6, "wy": -606.6},
  {"id": "G1B07", "name": "半自动", "desc": "双击自动刮完半张", "cost": 16000, "prereq": ["G1B06"], "effect": "双击自动刮完半张", "branch": "G1", "glyph": "半", "pos": "刮力 · 阶段②", "impl": true, "seg": 1, "stage": 2, "wx": 964.3, "wy": -638.9},
  {"id": "G1B08", "name": "金手指", "desc": "刮过区域奖励+5%", "cost": 19500, "prereq": ["G1B07"], "effect": "刮过区域奖励+5%", "branch": "G1", "glyph": "金", "pos": "刮力 · 阶段②", "impl": true, "seg": 1, "stage": 2, "wx": 1010.0, "wy": -671.3},
  {"id": "G1B09", "name": "狂暴刮", "desc": "按住连续刮不中断", "cost": 23500, "prereq": ["G1B08"], "effect": "按住连续刮不中断", "branch": "G1", "glyph": "狂", "pos": "刮力 · 阶段②", "impl": false, "seg": 1, "stage": 2, "wx": 1055.5, "wy": -703.8},
  {"id": "G1B10", "name": "透视眼Ⅱ", "desc": "可看3格", "cost": 28000, "prereq": ["G1B09"], "effect": "可看3格", "branch": "G1", "glyph": "透", "pos": "刮力 · 阶段②", "impl": true, "seg": 1, "stage": 2, "wx": 1101.0, "wy": -736.5},
  {"id": "G1B11", "name": "一指禅", "desc": "点一下刮穿整格", "cost": 33000, "prereq": ["G1B10"], "effect": "点一下刮穿整格", "branch": "G1", "glyph": "一", "pos": "刮力 · 阶段②", "impl": true, "seg": 1, "stage": 2, "wx": 1146.3, "wy": -769.3},
  {"id": "G1B12", "name": "刮力精进", "desc": "速度×1.2 笔刷×1.2", "cost": 39000, "prereq": ["G1B11"], "effect": "速度×1.2 笔刷×1.2", "branch": "G1", "glyph": "刮", "pos": "刮力 · 阶段②", "impl": true, "seg": 1, "stage": 2, "wx": 1191.6, "wy": -802.2},
  {"id": "G1C01", "name": "自动跳卡", "desc": "刮完自动跳下一张", "cost": 47000, "prereq": ["M54", "G1B12"], "effect": "刮完自动跳下一张", "branch": "G1", "glyph": "自", "pos": "刮力 · 阶段③", "impl": true, "seg": 2, "stage": 3, "wx": 1236.7, "wy": -835.3},
  {"id": "G1C02", "name": "巨人之握", "desc": "笔刷半径×1.5", "cost": 56000, "prereq": ["G1C01"], "effect": "笔刷半径×1.5", "branch": "G1", "glyph": "巨", "pos": "刮力 · 阶段③", "impl": true, "seg": 2, "stage": 3, "wx": 1281.8, "wy": -868.5},
  {"id": "G1C03", "name": "时间压缩", "desc": "刮除动画速度×1.5", "cost": 66000, "prereq": ["G1C02"], "effect": "刮除动画速度×1.5", "branch": "G1", "glyph": "时", "pos": "刮力 · 阶段③", "impl": true, "seg": 2, "stage": 3, "wx": 1326.8, "wy": -901.8},
  {"id": "G1C04", "name": "透视眼Ⅲ", "desc": "可看半张卡", "cost": 78000, "prereq": ["G1C03"], "effect": "可看半张卡", "branch": "G1", "glyph": "透", "pos": "刮力 · 阶段③", "impl": true, "seg": 2, "stage": 3, "wx": 1371.7, "wy": -935.3},
  {"id": "G1C05", "name": "批量刮卡", "desc": "同时刮2张卡", "cost": 92000, "prereq": ["G1C04"], "effect": "同时刮2张卡", "branch": "G1", "glyph": "批", "pos": "刮力 · 阶段③", "impl": false, "seg": 2, "stage": 3, "wx": 1416.4, "wy": -968.9},
  {"id": "G1C06", "name": "刮卡机器", "desc": "刮除速度×1.8", "cost": 108000, "prereq": ["G1C05"], "effect": "刮除速度×1.8", "branch": "G1", "glyph": "刮", "pos": "刮力 · 阶段③", "impl": true, "seg": 2, "stage": 3, "wx": 1461.1, "wy": -1002.6},
  {"id": "G1C07", "name": "全知视界", "desc": "买卡直接看整张", "cost": 126000, "prereq": ["G1C06"], "effect": "买卡直接看整张", "branch": "G1", "glyph": "全", "pos": "刮力 · 阶段③", "impl": true, "seg": 2, "stage": 3, "wx": 1505.7, "wy": -1036.5},
  {"id": "G1C08", "name": "一键清行", "desc": "一键刮完当前行", "cost": 146000, "prereq": ["G1C07"], "effect": "一键刮完当前行", "branch": "G1", "glyph": "一", "pos": "刮力 · 阶段③", "impl": true, "seg": 2, "stage": 3, "wx": 1550.2, "wy": -1070.5},
  {"id": "G1C09", "name": "批量Ⅱ", "desc": "同时刮3张卡", "cost": 169000, "prereq": ["G1C08"], "effect": "同时刮3张卡", "branch": "G1", "glyph": "批", "pos": "刮力 · 阶段③", "impl": false, "seg": 2, "stage": 3, "wx": 1594.6, "wy": -1104.6},
  {"id": "G1C10", "name": "神速", "desc": "刮除速度×2", "cost": 195000, "prereq": ["G1C09"], "effect": "刮除速度×2", "branch": "G1", "glyph": "神", "pos": "刮力 · 阶段③", "impl": false, "seg": 2, "stage": 3, "wx": 1638.9, "wy": -1138.9},
  {"id": "G1C11", "name": "刮穿一切", "desc": "单次刮除整张卡", "cost": 224000, "prereq": ["G1C10"], "effect": "单次刮除整张卡", "branch": "G1", "glyph": "刮", "pos": "刮力 · 阶段③", "impl": false, "seg": 2, "stage": 3, "wx": 1683.1, "wy": -1173.3},
  {"id": "G1C12", "name": "刮力大成", "desc": "笔刷×1.3 速度×1.3 奖励+8%", "cost": 257000, "prereq": ["G1C11"], "effect": "笔刷×1.3 速度×1.3 奖励+8%", "branch": "G1", "glyph": "刮", "pos": "刮力 · 阶段③", "impl": true, "seg": 2, "stage": 3, "wx": 1727.2, "wy": -1207.9},
  {"id": "G1D01", "name": "自动兑换", "desc": "刮完自动拖去兑换", "cost": 300000, "prereq": ["M60", "G1C12"], "effect": "刮完自动拖去兑换", "branch": "G1", "glyph": "自", "pos": "刮力 · 阶段④", "impl": true, "seg": 3, "stage": 4, "wx": 1771.2, "wy": -1242.5},
  {"id": "G1D02", "name": "超巨刷", "desc": "笔刷半径×2", "cost": 350000, "prereq": ["G1D01"], "effect": "笔刷半径×2", "branch": "G1", "glyph": "超", "pos": "刮力 · 阶段④", "impl": true, "seg": 3, "stage": 4, "wx": 1815.1, "wy": -1277.3},
  {"id": "G1D03", "name": "瞬刮", "desc": "刮除无延迟", "cost": 405000, "prereq": ["G1D02"], "effect": "刮除无延迟", "branch": "G1", "glyph": "瞬", "pos": "刮力 · 阶段④", "impl": false, "seg": 3, "stage": 4, "wx": 1858.9, "wy": -1312.3},
  {"id": "G1D04", "name": "自动买卡", "desc": "桌位空了自动补", "cost": 465000, "prereq": ["G1D03"], "effect": "桌位空了自动补", "branch": "G1", "glyph": "自", "pos": "刮力 · 阶段④", "impl": true, "seg": 3, "stage": 4, "wx": 1902.6, "wy": -1347.4},
  {"id": "G1D05", "name": "永动雏形", "desc": "买→刮→兑换半自动", "cost": 530000, "prereq": ["G1D04"], "effect": "买→刮→兑换半自动", "branch": "G1", "glyph": "永", "pos": "刮力 · 阶段④", "impl": true, "seg": 3, "stage": 4, "wx": 1946.2, "wy": -1382.6},
  {"id": "G1D06", "name": "超频", "desc": "自动循环速度×1.3", "cost": 600000, "prereq": ["G1D05"], "effect": "自动循环速度×1.3", "branch": "G1", "glyph": "超", "pos": "刮力 · 阶段④", "impl": true, "seg": 3, "stage": 4, "wx": 1989.7, "wy": -1417.9},
  {"id": "G1D07", "name": "全屏一刮", "desc": "一键刮完桌上所有卡", "cost": 675000, "prereq": ["G1D06"], "effect": "一键刮完桌上所有卡", "branch": "G1", "glyph": "全", "pos": "刮力 · 阶段④", "impl": true, "seg": 3, "stage": 4, "wx": 2033.1, "wy": -1453.4},
  {"id": "G1D08", "name": "永动Ⅱ", "desc": "全自动无冷却", "cost": 755000, "prereq": ["G1D07"], "effect": "全自动无冷却", "branch": "G1", "glyph": "永", "pos": "刮力 · 阶段④", "impl": true, "seg": 3, "stage": 4, "wx": 2076.4, "wy": -1489.0},
  {"id": "G1D09", "name": "时间扭曲", "desc": "自动循环速度×1.5", "cost": 840000, "prereq": ["G1D08"], "effect": "自动循环速度×1.5", "branch": "G1", "glyph": "时", "pos": "刮力 · 阶段④", "impl": true, "seg": 3, "stage": 4, "wx": 2119.6, "wy": -1524.7},
  {"id": "G1D10", "name": "无限刷", "desc": "笔刷覆盖全屏", "cost": 930000, "prereq": ["G1D09"], "effect": "笔刷覆盖全屏", "branch": "G1", "glyph": "无", "pos": "刮力 · 阶段④", "impl": true, "seg": 3, "stage": 4, "wx": 2162.7, "wy": -1560.6},
  {"id": "G1D11", "name": "绝对自动化", "desc": "全自动+满速", "cost": 1025000, "prereq": ["G1D10"], "effect": "全自动+满速", "branch": "G1", "glyph": "绝", "pos": "刮力 · 阶段④", "impl": false, "seg": 3, "stage": 4, "wx": 2205.7, "wy": -1596.6},
  {"id": "G1D12", "name": "刮力巅峰", "desc": "全刮力效果×1.3", "cost": 1125000, "prereq": ["G1D11"], "effect": "全刮力效果×1.3", "branch": "G1", "glyph": "刮", "pos": "刮力 · 阶段④", "impl": true, "seg": 3, "stage": 4, "wx": 2248.6, "wy": -1632.7},
  {"id": "G1E01", "name": "神之手", "desc": "刮速与奖励挂钩，越快越多", "cost": 1250000, "prereq": ["M60", "G1D12"], "effect": "刮速与奖励挂钩，越快越多", "branch": "G1", "glyph": "神", "pos": "刮力 · 阶段⑤", "impl": true, "seg": 4, "stage": 5, "wx": 2291.4, "wy": -1668.9},
  {"id": "G1E02", "name": "超维刮", "desc": "无视格子直接全开", "cost": 1380000, "prereq": ["G1E01"], "effect": "无视格子直接全开", "branch": "G1", "glyph": "超", "pos": "刮力 · 阶段⑤", "impl": true, "seg": 4, "stage": 5, "wx": 2334.1, "wy": -1705.3},
  {"id": "G1E03", "name": "量子刮卡", "desc": "同时刮所有桌上卡", "cost": 1520000, "prereq": ["G1E02"], "effect": "同时刮所有桌上卡", "branch": "G1", "glyph": "量", "pos": "刮力 · 阶段⑤", "impl": false, "seg": 4, "stage": 5, "wx": 2376.7, "wy": -1741.8},
  {"id": "G1E04", "name": "永恒运转", "desc": "全自动无间隔", "cost": 1670000, "prereq": ["G1E03"], "effect": "全自动无间隔", "branch": "G1", "glyph": "永", "pos": "刮力 · 阶段⑤", "impl": true, "seg": 4, "stage": 5, "wx": 2419.2, "wy": -1778.5},
  {"id": "G1E05", "name": "刮力领域", "desc": "刮卡范围突破屏幕", "cost": 1830000, "prereq": ["G1E04"], "effect": "刮卡范围突破屏幕", "branch": "G1", "glyph": "刮", "pos": "刮力 · 阶段⑤", "impl": true, "seg": 4, "stage": 5, "wx": 2461.5, "wy": -1815.2},
  {"id": "G1E06", "name": "超频极限", "desc": "自动速度×2.5", "cost": 2000000, "prereq": ["G1E05"], "effect": "自动速度×2.5", "branch": "G1", "glyph": "超", "pos": "刮力 · 阶段⑤", "impl": false, "seg": 4, "stage": 5, "wx": 2503.8, "wy": -1852.1},
  {"id": "G1E07", "name": "一念刮穿", "desc": "点击即刮完所有卡", "cost": 2180000, "prereq": ["G1E06"], "effect": "点击即刮完所有卡", "branch": "G1", "glyph": "一", "pos": "刮力 · 阶段⑤", "impl": true, "seg": 4, "stage": 5, "wx": 2546.0, "wy": -1889.2},
  {"id": "G1E08", "name": "刮力神格", "desc": "刮卡奖励+30%", "cost": 2370000, "prereq": ["G1E07"], "effect": "刮卡奖励+30%", "branch": "G1", "glyph": "刮", "pos": "刮力 · 阶段⑤", "impl": true, "seg": 4, "stage": 5, "wx": 2588.1, "wy": -1926.3},
  {"id": "G1E09", "name": "无尽永动", "desc": "全自动+全屏+满速", "cost": 2570000, "prereq": ["G1E08"], "effect": "全自动+全屏+满速", "branch": "G1", "glyph": "无", "pos": "刮力 · 阶段⑤", "impl": false, "seg": 4, "stage": 5, "wx": 2630.0, "wy": -1963.6},
  {"id": "G1E10", "name": "万物可刮", "desc": "刮卡额外产出福气", "cost": 2780000, "prereq": ["G1E09"], "effect": "刮卡额外产出福气", "branch": "G1", "glyph": "万", "pos": "刮力 · 阶段⑤", "impl": false, "seg": 4, "stage": 5, "wx": 2671.9, "wy": -2001.0},
  {"id": "G1E11", "name": "终极刮手", "desc": "全刮力效果×1.5", "cost": 3000000, "prereq": ["G1E10"], "effect": "全刮力效果×1.5", "branch": "G1", "glyph": "终", "pos": "刮力 · 阶段⑤", "impl": true, "seg": 4, "stage": 5, "wx": 2713.6, "wy": -2038.6},
  {"id": "G1E12", "name": "刮力之神", "desc": "全自动+全屏+奖励×2", "cost": 3500000, "prereq": ["G1E11"], "effect": "全自动+全屏+奖励×2", "branch": "G1", "glyph": "刮", "pos": "刮力 · 阶段⑤", "impl": false, "seg": 4, "stage": 5, "wx": 2755.3, "wy": -2076.3},
  {"id": "G1P01", "name": "指尖微操", "desc": "笔刷半径+1", "cost": 300, "prereq": ["G1A01"], "effect": "笔刷半径+1", "branch": "G1", "glyph": "指", "pos": "刮力 · 阶段①", "impl": true, "seg": 0, "stage": 1, "wx": 350.8, "wy": -60.6},
  {"id": "G1P02", "name": "惯性", "desc": "刮除速度+8%", "cost": 700, "prereq": ["G1A02"], "effect": "刮除速度+8%", "branch": "G1", "glyph": "惯", "pos": "刮力 · 阶段①", "impl": true, "seg": 0, "stage": 1, "wx": 580.1, "wy": -96.0},
  {"id": "G1P03", "name": "横扫", "desc": "单次刮除两行", "cost": 2200, "prereq": ["G1A03"], "effect": "单次刮除两行", "branch": "G1", "glyph": "横", "pos": "刮力 · 阶段①", "impl": true, "seg": 0, "stage": 1, "wx": 809.9, "wy": -128.3},
  {"id": "G1P04", "name": "聚精会神", "desc": "连续刮卡精度+", "cost": 6000, "prereq": ["G1A04"], "effect": "连续刮卡精度+", "branch": "G1", "glyph": "聚", "pos": "刮力 · 阶段②", "impl": false, "seg": 1, "stage": 2, "wx": 1040.2, "wy": -157.3},
  {"id": "G1P05", "name": "余光", "desc": "可看邻格", "cost": 15000, "prereq": ["G1A05"], "effect": "可看邻格", "branch": "G1", "glyph": "余", "pos": "刮力 · 阶段②", "impl": true, "seg": 1, "stage": 2, "wx": 1270.9, "wy": -183.1},
  {"id": "G1P06", "name": "惯性Ⅱ", "desc": "刮除速度+15%", "cost": 36000, "prereq": ["G1A06"], "effect": "刮除速度+15%", "branch": "G1", "glyph": "惯", "pos": "刮力 · 阶段②", "impl": true, "seg": 1, "stage": 2, "wx": 1502.0, "wy": -205.7},
  {"id": "G1P07", "name": "并排刮", "desc": "同时刮2行", "cost": 78000, "prereq": ["G1A07"], "effect": "同时刮2行", "branch": "G1", "glyph": "并", "pos": "刮力 · 阶段③", "impl": true, "seg": 2, "stage": 3, "wx": 1733.4, "wy": -225.1},
  {"id": "G1P08", "name": "透视余韵", "desc": "可看额外1格", "cost": 145000, "prereq": ["G1A08"], "effect": "可看额外1格", "branch": "G1", "glyph": "透", "pos": "刮力 · 阶段③", "impl": false, "seg": 2, "stage": 3, "wx": 1965.2, "wy": -241.3},
  {"id": "G1P09", "name": "连携", "desc": "刮速越快收益越高", "cost": 250000, "prereq": ["G1A09"], "effect": "刮速越快收益越高", "branch": "G1", "glyph": "连", "pos": "刮力 · 阶段③", "impl": false, "seg": 2, "stage": 3, "wx": 2197.3, "wy": -254.2},
  {"id": "G1P10", "name": "极意", "desc": "刮除速度+20%", "cost": 430000, "prereq": ["G1A10"], "effect": "刮除速度+20%", "branch": "G1", "glyph": "极", "pos": "刮力 · 阶段④", "impl": true, "seg": 3, "stage": 4, "wx": 2429.7, "wy": -264.0},
  {"id": "G1P11", "name": "神速余韵", "desc": "自动循环速度+10%", "cost": 700000, "prereq": ["G1A11"], "effect": "自动循环速度+10%", "branch": "G1", "glyph": "神", "pos": "刮力 · 阶段④", "impl": false, "seg": 3, "stage": 4, "wx": 2662.3, "wy": -270.4},
  {"id": "G1P12", "name": "刮力之极", "desc": "全刮力效果+10%", "cost": 1100000, "prereq": ["G1A12"], "effect": "全刮力效果+10%", "branch": "G1", "glyph": "刮", "pos": "刮力 · 阶段④", "impl": false, "seg": 3, "stage": 4, "wx": 2895.1, "wy": -273.7},
  {"id": "G1R01", "name": "笔刷成长1", "desc": "笔刷半径+1/级，10级封顶", "cost": 600, "prereq": ["G1A12", "M12"], "effect": "笔刷半径+1/级，10级封顶", "branch": "G1", "glyph": "笔", "pos": "刮力 · 阶段①", "impl": true, "seg": 0, "stage": 1, "wx": 235.8, "wy": -244.2},
  {"id": "G1R02", "name": "笔刷成长2", "desc": "笔刷半径+1/级，10级封顶", "cost": 870, "prereq": ["G1R01"], "effect": "笔刷半径+1/级，10级封顶", "branch": "G1", "glyph": "笔", "pos": "刮力 · 阶段①", "impl": true, "seg": 0, "stage": 1, "wx": 290.5, "wy": -301.2},
  {"id": "G1R03", "name": "笔刷成长3", "desc": "笔刷半径+1/级，10级封顶", "cost": 1262, "prereq": ["G1R02"], "effect": "笔刷半径+1/级，10级封顶", "branch": "G1", "glyph": "笔", "pos": "刮力 · 阶段①", "impl": true, "seg": 0, "stage": 1, "wx": 345.1, "wy": -358.4},
  {"id": "G1R04", "name": "笔刷成长4", "desc": "笔刷半径+1/级，10级封顶", "cost": 1829, "prereq": ["G1R03"], "effect": "笔刷半径+1/级，10级封顶", "branch": "G1", "glyph": "笔", "pos": "刮力 · 阶段①", "impl": true, "seg": 0, "stage": 1, "wx": 399.5, "wy": -415.7},
  {"id": "G1R05", "name": "笔刷成长5", "desc": "笔刷半径+1/级，10级封顶", "cost": 2652, "prereq": ["G1R04"], "effect": "笔刷半径+1/级，10级封顶", "branch": "G1", "glyph": "笔", "pos": "刮力 · 阶段①", "impl": true, "seg": 0, "stage": 1, "wx": 453.7, "wy": -473.2},
  {"id": "G1R06", "name": "笔刷成长6", "desc": "笔刷半径+1/级，10级封顶", "cost": 3846, "prereq": ["G1R05"], "effect": "笔刷半径+1/级，10级封顶", "branch": "G1", "glyph": "笔", "pos": "刮力 · 阶段①", "impl": true, "seg": 0, "stage": 1, "wx": 507.6, "wy": -531.0},
  {"id": "G1R07", "name": "笔刷成长7", "desc": "笔刷半径+1/级，10级封顶", "cost": 5576, "prereq": ["G1R06"], "effect": "笔刷半径+1/级，10级封顶", "branch": "G1", "glyph": "笔", "pos": "刮力 · 阶段①", "impl": true, "seg": 0, "stage": 1, "wx": 561.3, "wy": -588.9},
  {"id": "G1R08", "name": "笔刷成长8", "desc": "笔刷半径+1/级，10级封顶", "cost": 8086, "prereq": ["G1R07"], "effect": "笔刷半径+1/级，10级封顶", "branch": "G1", "glyph": "笔", "pos": "刮力 · 阶段①", "impl": true, "seg": 0, "stage": 1, "wx": 614.7, "wy": -647.2},
  {"id": "G1R09", "name": "笔刷成长9", "desc": "笔刷半径+1/级，10级封顶", "cost": 11725, "prereq": ["G1R08"], "effect": "笔刷半径+1/级，10级封顶", "branch": "G1", "glyph": "笔", "pos": "刮力 · 阶段①", "impl": true, "seg": 0, "stage": 1, "wx": 667.9, "wy": -705.7},
  {"id": "G1R10", "name": "笔刷成长10", "desc": "笔刷半径+1/级，10级封顶", "cost": 17001, "prereq": ["G1R09"], "effect": "笔刷半径+1/级，10级封顶", "branch": "G1", "glyph": "笔", "pos": "刮力 · 阶段①", "impl": true, "seg": 0, "stage": 1, "wx": 720.7, "wy": -764.5},
  {"id": "G1R11", "name": "速度成长1", "desc": "刮除速度+8%/级，10级封顶", "cost": 600, "prereq": ["G1B12", "M12"], "effect": "刮除速度+8%/级，10级封顶", "branch": "G1", "glyph": "速", "pos": "刮力 · 阶段②", "impl": true, "seg": 1, "stage": 2, "wx": 773.2, "wy": -823.6},
  {"id": "G1R12", "name": "速度成长2", "desc": "刮除速度+8%/级，10级封顶", "cost": 870, "prereq": ["G1R11"], "effect": "刮除速度+8%/级，10级封顶", "branch": "G1", "glyph": "速", "pos": "刮力 · 阶段②", "impl": true, "seg": 1, "stage": 2, "wx": 825.3, "wy": -883.0},
  {"id": "G1R13", "name": "速度成长3", "desc": "刮除速度+8%/级，10级封顶", "cost": 1262, "prereq": ["G1R12"], "effect": "刮除速度+8%/级，10级封顶", "branch": "G1", "glyph": "速", "pos": "刮力 · 阶段②", "impl": true, "seg": 1, "stage": 2, "wx": 877.1, "wy": -942.8},
  {"id": "G1R14", "name": "速度成长4", "desc": "刮除速度+8%/级，10级封顶", "cost": 1829, "prereq": ["G1R13"], "effect": "刮除速度+8%/级，10级封顶", "branch": "G1", "glyph": "速", "pos": "刮力 · 阶段②", "impl": true, "seg": 1, "stage": 2, "wx": 928.4, "wy": -1002.9},
  {"id": "G1R15", "name": "速度成长5", "desc": "刮除速度+8%/级，10级封顶", "cost": 2652, "prereq": ["G1R14"], "effect": "刮除速度+8%/级，10级封顶", "branch": "G1", "glyph": "速", "pos": "刮力 · 阶段②", "impl": true, "seg": 1, "stage": 2, "wx": 979.4, "wy": -1063.4},
  {"id": "G1R16", "name": "速度成长6", "desc": "刮除速度+8%/级，10级封顶", "cost": 3846, "prereq": ["G1R15"], "effect": "刮除速度+8%/级，10级封顶", "branch": "G1", "glyph": "速", "pos": "刮力 · 阶段②", "impl": true, "seg": 1, "stage": 2, "wx": 1030.0, "wy": -1124.2},
  {"id": "G1R17", "name": "速度成长7", "desc": "刮除速度+8%/级，10级封顶", "cost": 5576, "prereq": ["G1R16"], "effect": "刮除速度+8%/级，10级封顶", "branch": "G1", "glyph": "速", "pos": "刮力 · 阶段②", "impl": true, "seg": 1, "stage": 2, "wx": 1080.1, "wy": -1185.5},
  {"id": "G1R18", "name": "速度成长8", "desc": "刮除速度+8%/级，10级封顶", "cost": 8086, "prereq": ["G1R17"], "effect": "刮除速度+8%/级，10级封顶", "branch": "G1", "glyph": "速", "pos": "刮力 · 阶段②", "impl": true, "seg": 1, "stage": 2, "wx": 1129.7, "wy": -1247.1},
  {"id": "G1R19", "name": "速度成长9", "desc": "刮除速度+8%/级，10级封顶", "cost": 11725, "prereq": ["G1R18"], "effect": "刮除速度+8%/级，10级封顶", "branch": "G1", "glyph": "速", "pos": "刮力 · 阶段②", "impl": true, "seg": 1, "stage": 2, "wx": 1178.9, "wy": -1309.2},
  {"id": "G1R20", "name": "速度成长10", "desc": "刮除速度+8%/级，10级封顶", "cost": 17001, "prereq": ["G1R19"], "effect": "刮除速度+8%/级，10级封顶", "branch": "G1", "glyph": "速", "pos": "刮力 · 阶段②", "impl": true, "seg": 1, "stage": 2, "wx": 1227.5, "wy": -1371.7},
  {"id": "G1R21", "name": "批量成长1", "desc": "同时刮卡数+1/级，10级封顶", "cost": 600, "prereq": ["G1C12", "M12"], "effect": "同时刮卡数+1/级，10级封顶", "branch": "G1", "glyph": "批", "pos": "刮力 · 阶段③", "impl": false, "seg": 2, "stage": 3, "wx": 1275.7, "wy": -1434.6},
  {"id": "G1R22", "name": "批量成长2", "desc": "同时刮卡数+1/级，10级封顶", "cost": 870, "prereq": ["G1R21"], "effect": "同时刮卡数+1/级，10级封顶", "branch": "G1", "glyph": "批", "pos": "刮力 · 阶段③", "impl": false, "seg": 2, "stage": 3, "wx": 1323.3, "wy": -1497.9},
  {"id": "G1R23", "name": "批量成长3", "desc": "同时刮卡数+1/级，10级封顶", "cost": 1262, "prereq": ["G1R22"], "effect": "同时刮卡数+1/级，10级封顶", "branch": "G1", "glyph": "批", "pos": "刮力 · 阶段③", "impl": false, "seg": 2, "stage": 3, "wx": 1370.4, "wy": -1561.8},
  {"id": "G1R24", "name": "批量成长4", "desc": "同时刮卡数+1/级，10级封顶", "cost": 1829, "prereq": ["G1R23"], "effect": "同时刮卡数+1/级，10级封顶", "branch": "G1", "glyph": "批", "pos": "刮力 · 阶段③", "impl": false, "seg": 2, "stage": 3, "wx": 1417.0, "wy": -1626.0},
  {"id": "G1R25", "name": "批量成长5", "desc": "同时刮卡数+1/级，10级封顶", "cost": 2652, "prereq": ["G1R24"], "effect": "同时刮卡数+1/级，10级封顶", "branch": "G1", "glyph": "批", "pos": "刮力 · 阶段③", "impl": false, "seg": 2, "stage": 3, "wx": 1462.9, "wy": -1690.8},
  {"id": "G1R26", "name": "批量成长6", "desc": "同时刮卡数+1/级，10级封顶", "cost": 3846, "prereq": ["G1R25"], "effect": "同时刮卡数+1/级，10级封顶", "branch": "G1", "glyph": "批", "pos": "刮力 · 阶段③", "impl": false, "seg": 2, "stage": 3, "wx": 1508.3, "wy": -1756.0},
  {"id": "G1R27", "name": "批量成长7", "desc": "同时刮卡数+1/级，10级封顶", "cost": 5576, "prereq": ["G1R26"], "effect": "同时刮卡数+1/级，10级封顶", "branch": "G1", "glyph": "批", "pos": "刮力 · 阶段③", "impl": false, "seg": 2, "stage": 3, "wx": 1553.0, "wy": -1821.7},
  {"id": "G1R28", "name": "批量成长8", "desc": "同时刮卡数+1/级，10级封顶", "cost": 8086, "prereq": ["G1R27"], "effect": "同时刮卡数+1/级，10级封顶", "branch": "G1", "glyph": "批", "pos": "刮力 · 阶段③", "impl": false, "seg": 2, "stage": 3, "wx": 1597.2, "wy": -1887.9},
  {"id": "G1R29", "name": "批量成长9", "desc": "同时刮卡数+1/级，10级封顶", "cost": 11725, "prereq": ["G1R28"], "effect": "同时刮卡数+1/级，10级封顶", "branch": "G1", "glyph": "批", "pos": "刮力 · 阶段③", "impl": false, "seg": 2, "stage": 3, "wx": 1640.7, "wy": -1954.5},
  {"id": "G1R30", "name": "批量成长10", "desc": "同时刮卡数+1/级，10级封顶", "cost": 17001, "prereq": ["G1R29"], "effect": "同时刮卡数+1/级，10级封顶", "branch": "G1", "glyph": "批", "pos": "刮力 · 阶段③", "impl": false, "seg": 2, "stage": 3, "wx": 1683.5, "wy": -2021.7},
  {"id": "G1R31", "name": "循环成长1", "desc": "自动循环速度×1.1/级，10级封顶", "cost": 600, "prereq": ["G1D12", "M12"], "effect": "自动循环速度×1.1/级，10级封顶", "branch": "G1", "glyph": "循", "pos": "刮力 · 阶段④", "impl": true, "seg": 3, "stage": 4, "wx": 1725.6, "wy": -2089.4},
  {"id": "G1R32", "name": "循环成长2", "desc": "自动循环速度×1.1/级，10级封顶", "cost": 870, "prereq": ["G1R31"], "effect": "自动循环速度×1.1/级，10级封顶", "branch": "G1", "glyph": "循", "pos": "刮力 · 阶段④", "impl": true, "seg": 3, "stage": 4, "wx": 1767.1, "wy": -2157.6},
  {"id": "G1R33", "name": "循环成长3", "desc": "自动循环速度×1.1/级，10级封顶", "cost": 1262, "prereq": ["G1R32"], "effect": "自动循环速度×1.1/级，10级封顶", "branch": "G1", "glyph": "循", "pos": "刮力 · 阶段④", "impl": true, "seg": 3, "stage": 4, "wx": 1807.8, "wy": -2226.3},
  {"id": "G1R34", "name": "循环成长4", "desc": "自动循环速度×1.1/级，10级封顶", "cost": 1829, "prereq": ["G1R33"], "effect": "自动循环速度×1.1/级，10级封顶", "branch": "G1", "glyph": "循", "pos": "刮力 · 阶段④", "impl": true, "seg": 3, "stage": 4, "wx": 1847.9, "wy": -2295.6},
  {"id": "G1R35", "name": "循环成长5", "desc": "自动循环速度×1.1/级，10级封顶", "cost": 2652, "prereq": ["G1R34"], "effect": "自动循环速度×1.1/级，10级封顶", "branch": "G1", "glyph": "循", "pos": "刮力 · 阶段④", "impl": true, "seg": 3, "stage": 4, "wx": 1887.2, "wy": -2365.4},
  {"id": "G1R36", "name": "循环成长6", "desc": "自动循环速度×1.1/级，10级封顶", "cost": 3846, "prereq": ["G1R35"], "effect": "自动循环速度×1.1/级，10级封顶", "branch": "G1", "glyph": "循", "pos": "刮力 · 阶段④", "impl": true, "seg": 3, "stage": 4, "wx": 1925.7, "wy": -2435.7},
  {"id": "G1R37", "name": "循环成长7", "desc": "自动循环速度×1.1/级，10级封顶", "cost": 5576, "prereq": ["G1R36"], "effect": "自动循环速度×1.1/级，10级封顶", "branch": "G1", "glyph": "循", "pos": "刮力 · 阶段④", "impl": true, "seg": 3, "stage": 4, "wx": 1963.4, "wy": -2506.5},
  {"id": "G1R38", "name": "循环成长8", "desc": "自动循环速度×1.1/级，10级封顶", "cost": 8086, "prereq": ["G1R37"], "effect": "自动循环速度×1.1/级，10级封顶", "branch": "G1", "glyph": "循", "pos": "刮力 · 阶段④", "impl": true, "seg": 3, "stage": 4, "wx": 2000.4, "wy": -2577.9},
  {"id": "G1R39", "name": "循环成长9", "desc": "自动循环速度×1.1/级，10级封顶", "cost": 11725, "prereq": ["G1R38"], "effect": "自动循环速度×1.1/级，10级封顶", "branch": "G1", "glyph": "循", "pos": "刮力 · 阶段④", "impl": true, "seg": 3, "stage": 4, "wx": 2036.5, "wy": -2649.8},
  {"id": "G1R40", "name": "循环成长10", "desc": "自动循环速度×1.1/级，10级封顶", "cost": 17001, "prereq": ["G1R39"], "effect": "自动循环速度×1.1/级，10级封顶", "branch": "G1", "glyph": "循", "pos": "刮力 · 阶段④", "impl": true, "seg": 3, "stage": 4, "wx": 2071.9, "wy": -2722.2},
  {"id": "R1A01", "name": "小钱生钱", "desc": "中奖金额+5%", "cost": 50, "prereq": ["M24"], "effect": "中奖金额+5%", "branch": "R1", "glyph": "小", "pos": "进财 · 阶段①", "impl": true, "seg": 0, "stage": 1, "wx": 127.2, "wy": 79.5},
  {"id": "R1A02", "name": "铜钱增值", "desc": "铜钱奖励×1.1", "cost": 100, "prereq": ["R1A01"], "effect": "铜钱奖励×1.1", "branch": "R1", "glyph": "铜", "pos": "进财 · 阶段①", "impl": true, "seg": 0, "stage": 1, "wx": 174.8, "wy": 108.9},
  {"id": "R1A03", "name": "勤俭", "desc": "买卡价-3%", "cost": 180, "prereq": ["R1A02"], "effect": "买卡价-3%", "branch": "R1", "glyph": "勤", "pos": "进财 · 阶段①", "impl": true, "seg": 0, "stage": 1, "wx": 222.5, "wy": 138.1},
  {"id": "R1A04", "name": "银两生辉", "desc": "银锭奖励×1.1", "cost": 280, "prereq": ["R1A03"], "effect": "银锭奖励×1.1", "branch": "R1", "glyph": "银", "pos": "进财 · 阶段①", "impl": true, "seg": 0, "stage": 1, "wx": 270.3, "wy": 167.2},
  {"id": "R1A05", "name": "利滚利", "desc": "中奖金额+8%", "cost": 400, "prereq": ["R1A04"], "effect": "中奖金额+8%", "branch": "R1", "glyph": "利", "pos": "进财 · 阶段①", "impl": true, "seg": 0, "stage": 1, "wx": 318.1, "wy": 196.2},
  {"id": "R1A06", "name": "铜板叮当", "desc": "兑换额外+2元", "cost": 550, "prereq": ["R1A05"], "effect": "兑换额外+2元", "branch": "R1", "glyph": "铜", "pos": "进财 · 阶段①", "impl": true, "seg": 0, "stage": 1, "wx": 366.0, "wy": 225.0},
  {"id": "R1A07", "name": "元宝增值", "desc": "元宝奖励×1.15", "cost": 750, "prereq": ["R1A06"], "effect": "元宝奖励×1.15", "branch": "R1", "glyph": "元", "pos": "进财 · 阶段①", "impl": true, "seg": 0, "stage": 1, "wx": 414.1, "wy": 253.7},
  {"id": "R1A08", "name": "红包加成", "desc": "红包奖励×1.15", "cost": 1000, "prereq": ["R1A07"], "effect": "红包奖励×1.15", "branch": "R1", "glyph": "红", "pos": "进财 · 阶段①", "impl": true, "seg": 0, "stage": 1, "wx": 462.2, "wy": 282.2},
  {"id": "R1A09", "name": "买卡返利", "desc": "买卡返还3%", "cost": 1300, "prereq": ["R1A08"], "effect": "买卡返还3%", "branch": "R1", "glyph": "买", "pos": "进财 · 阶段①", "impl": true, "seg": 0, "stage": 1, "wx": 510.4, "wy": 310.6},
  {"id": "R1A10", "name": "金条溢价", "desc": "金条奖励×1.2", "cost": 1700, "prereq": ["R1A09"], "effect": "金条奖励×1.2", "branch": "R1", "glyph": "金", "pos": "进财 · 阶段①", "impl": true, "seg": 0, "stage": 1, "wx": 558.7, "wy": 338.8},
  {"id": "R1A11", "name": "收益微增", "desc": "中奖金额+10%", "cost": 2200, "prereq": ["R1A10"], "effect": "中奖金额+10%", "branch": "R1", "glyph": "收", "pos": "进财 · 阶段②", "impl": true, "seg": 1, "stage": 2, "wx": 607.0, "wy": 366.9},
  {"id": "R1A12", "name": "进财初成", "desc": "收益+8% 买卡-3%", "cost": 2800, "prereq": ["R1A11"], "effect": "收益+8% 买卡-3%", "branch": "R1", "glyph": "进", "pos": "进财 · 阶段②", "impl": true, "seg": 1, "stage": 2, "wx": 655.5, "wy": 394.9},
  {"id": "R1B01", "name": "收益提升", "desc": "中奖金额+12%", "cost": 3800, "prereq": ["M44", "R1A12"], "effect": "中奖金额+12%", "branch": "R1", "glyph": "收", "pos": "进财 · 阶段①", "impl": true, "seg": 0, "stage": 1, "wx": 704.0, "wy": 422.7},
  {"id": "R1B02", "name": "铜钱满溢", "desc": "铜钱奖励×1.2", "cost": 5000, "prereq": ["R1B01"], "effect": "铜钱奖励×1.2", "branch": "R1", "glyph": "铜", "pos": "进财 · 阶段①", "impl": true, "seg": 0, "stage": 1, "wx": 752.6, "wy": 450.4},
  {"id": "R1B03", "name": "会过日子", "desc": "买卡价-5%", "cost": 6500, "prereq": ["R1B02"], "effect": "买卡价-5%", "branch": "R1", "glyph": "会", "pos": "进财 · 阶段①", "impl": true, "seg": 0, "stage": 1, "wx": 801.3, "wy": 478.0},
  {"id": "R1B04", "name": "银两满仓", "desc": "银锭奖励×1.2", "cost": 8300, "prereq": ["R1B03"], "effect": "银锭奖励×1.2", "branch": "R1", "glyph": "银", "pos": "进财 · 阶段①", "impl": true, "seg": 0, "stage": 1, "wx": 850.1, "wy": 505.3},
  {"id": "R1B05", "name": "返利卡", "desc": "买卡返还8%", "cost": 10500, "prereq": ["R1B04"], "effect": "买卡返还8%", "branch": "R1", "glyph": "返", "pos": "进财 · 阶段①", "impl": true, "seg": 0, "stage": 1, "wx": 899.0, "wy": 532.6},
  {"id": "R1B06", "name": "元宝满溢", "desc": "元宝奖励×1.3", "cost": 13000, "prereq": ["R1B05"], "effect": "元宝奖励×1.3", "branch": "R1", "glyph": "元", "pos": "进财 · 阶段①", "impl": true, "seg": 0, "stage": 1, "wx": 947.9, "wy": 559.7},
  {"id": "R1B07", "name": "红包满溢", "desc": "红包奖励×1.3", "cost": 16000, "prereq": ["R1B06"], "effect": "红包奖励×1.3", "branch": "R1", "glyph": "红", "pos": "进财 · 阶段①", "impl": true, "seg": 0, "stage": 1, "wx": 997.0, "wy": 586.7},
  {"id": "R1B08", "name": "金条满溢", "desc": "金条奖励×1.35", "cost": 19500, "prereq": ["R1B07"], "effect": "金条奖励×1.35", "branch": "R1", "glyph": "金", "pos": "进财 · 阶段①", "impl": true, "seg": 0, "stage": 1, "wx": 1046.1, "wy": 613.5},
  {"id": "R1B09", "name": "利上加利", "desc": "中奖金额+18%", "cost": 23500, "prereq": ["R1B08"], "effect": "中奖金额+18%", "branch": "R1", "glyph": "利", "pos": "进财 · 阶段①", "impl": true, "seg": 0, "stage": 1, "wx": 1095.3, "wy": 640.2},
  {"id": "R1B10", "name": "返利升级", "desc": "买卡返还10%", "cost": 28000, "prereq": ["R1B09"], "effect": "买卡返还10%", "branch": "R1", "glyph": "返", "pos": "进财 · 阶段①", "impl": true, "seg": 0, "stage": 1, "wx": 1144.6, "wy": 666.7},
  {"id": "R1B11", "name": "财路亨通", "desc": "所有奖励+10%", "cost": 33000, "prereq": ["R1B10"], "effect": "所有奖励+10%", "branch": "R1", "glyph": "财", "pos": "进财 · 阶段②", "impl": true, "seg": 1, "stage": 2, "wx": 1193.9, "wy": 693.1},
  {"id": "R1B12", "name": "进财精进", "desc": "大奖奖金×1.3 买卡-8%", "cost": 39000, "prereq": ["R1B11"], "effect": "大奖奖金×1.3 买卡-8%", "branch": "R1", "glyph": "进", "pos": "进财 · 阶段②", "impl": true, "seg": 1, "stage": 2, "wx": 1243.4, "wy": 719.3},
  {"id": "R1C01", "name": "收益跃升", "desc": "中奖金额+15%", "cost": 47000, "prereq": ["M60", "R1B12"], "effect": "中奖金额+15%", "branch": "R1", "glyph": "收", "pos": "进财 · 阶段①", "impl": true, "seg": 0, "stage": 1, "wx": 1292.9, "wy": 745.4},
  {"id": "R1C02", "name": "铜钱如山", "desc": "铜钱奖励×1.4", "cost": 56000, "prereq": ["R1C01"], "effect": "铜钱奖励×1.4", "branch": "R1", "glyph": "铜", "pos": "进财 · 阶段①", "impl": true, "seg": 0, "stage": 1, "wx": 1342.5, "wy": 771.4},
  {"id": "R1C03", "name": "精打细算", "desc": "买卡价-10%", "cost": 66000, "prereq": ["R1C02"], "effect": "买卡价-10%", "branch": "R1", "glyph": "精", "pos": "进财 · 阶段①", "impl": true, "seg": 0, "stage": 1, "wx": 1392.1, "wy": 797.2},
  {"id": "R1C04", "name": "银两如山", "desc": "银锭奖励×1.4", "cost": 78000, "prereq": ["R1C03"], "effect": "银锭奖励×1.4", "branch": "R1", "glyph": "银", "pos": "进财 · 阶段①", "impl": true, "seg": 0, "stage": 1, "wx": 1441.9, "wy": 822.8},
  {"id": "R1C05", "name": "返利大师", "desc": "买卡返还12%", "cost": 92000, "prereq": ["R1C04"], "effect": "买卡返还12%", "branch": "R1", "glyph": "返", "pos": "进财 · 阶段①", "impl": true, "seg": 0, "stage": 1, "wx": 1491.7, "wy": 848.4},
  {"id": "R1C06", "name": "元宝如山", "desc": "元宝奖励×1.5", "cost": 108000, "prereq": ["R1C05"], "effect": "元宝奖励×1.5", "branch": "R1", "glyph": "元", "pos": "进财 · 阶段①", "impl": true, "seg": 0, "stage": 1, "wx": 1541.7, "wy": 873.7},
  {"id": "R1C07", "name": "红包如山", "desc": "红包奖励×1.5", "cost": 126000, "prereq": ["R1C06"], "effect": "红包奖励×1.5", "branch": "R1", "glyph": "红", "pos": "进财 · 阶段①", "impl": true, "seg": 0, "stage": 1, "wx": 1591.6, "wy": 899.0},
  {"id": "R1C08", "name": "金条如山", "desc": "金条奖励×1.6", "cost": 146000, "prereq": ["R1C07"], "effect": "金条奖励×1.6", "branch": "R1", "glyph": "金", "pos": "进财 · 阶段①", "impl": true, "seg": 0, "stage": 1, "wx": 1641.7, "wy": 924.0},
  {"id": "R1C09", "name": "暴利模式", "desc": "中奖金额+25%", "cost": 169000, "prereq": ["R1C08"], "effect": "中奖金额+25%", "branch": "R1", "glyph": "暴", "pos": "进财 · 阶段①", "impl": true, "seg": 0, "stage": 1, "wx": 1691.9, "wy": 949.0},
  {"id": "R1C10", "name": "返利宗师", "desc": "买卡返还15%", "cost": 195000, "prereq": ["R1C09"], "effect": "买卡返还15%", "branch": "R1", "glyph": "返", "pos": "进财 · 阶段①", "impl": true, "seg": 0, "stage": 1, "wx": 1742.1, "wy": 973.8},
  {"id": "R1C11", "name": "财路大成", "desc": "所有奖励+20%", "cost": 224000, "prereq": ["R1C10"], "effect": "所有奖励+20%", "branch": "R1", "glyph": "财", "pos": "进财 · 阶段②", "impl": true, "seg": 1, "stage": 2, "wx": 1792.4, "wy": 998.4},
  {"id": "R1C12", "name": "进财大成", "desc": "大奖奖金×1.8 买卡-12%", "cost": 257000, "prereq": ["R1C11"], "effect": "大奖奖金×1.8 买卡-12%", "branch": "R1", "glyph": "进", "pos": "进财 · 阶段②", "impl": true, "seg": 1, "stage": 2, "wx": 1842.8, "wy": 1022.9},
  {"id": "R1D01", "name": "收益爆发", "desc": "中奖金额+20%", "cost": 300000, "prereq": ["M60", "R1C12"], "effect": "中奖金额+20%", "branch": "R1", "glyph": "收", "pos": "进财 · 阶段①", "impl": true, "seg": 0, "stage": 1, "wx": 1893.2, "wy": 1047.2},
  {"id": "R1D02", "name": "铜钱金山", "desc": "铜钱奖励×1.8", "cost": 350000, "prereq": ["R1D01"], "effect": "铜钱奖励×1.8", "branch": "R1", "glyph": "铜", "pos": "进财 · 阶段①", "impl": true, "seg": 0, "stage": 1, "wx": 1943.8, "wy": 1071.4},
  {"id": "R1D03", "name": "买卡半价", "desc": "买卡价-15%", "cost": 405000, "prereq": ["R1D02"], "effect": "买卡价-15%", "branch": "R1", "glyph": "买", "pos": "进财 · 阶段①", "impl": true, "seg": 0, "stage": 1, "wx": 1994.4, "wy": 1095.5},
  {"id": "R1D04", "name": "银两金山", "desc": "银锭奖励×1.8", "cost": 465000, "prereq": ["R1D03"], "effect": "银锭奖励×1.8", "branch": "R1", "glyph": "银", "pos": "进财 · 阶段①", "impl": true, "seg": 0, "stage": 1, "wx": 2045.0, "wy": 1119.4},
  {"id": "R1D05", "name": "返利之王", "desc": "买卡返还20%", "cost": 530000, "prereq": ["R1D04"], "effect": "买卡返还20%", "branch": "R1", "glyph": "返", "pos": "进财 · 阶段①", "impl": true, "seg": 0, "stage": 1, "wx": 2095.8, "wy": 1143.1},
  {"id": "R1D06", "name": "元宝金山", "desc": "元宝奖励×2", "cost": 600000, "prereq": ["R1D05"], "effect": "元宝奖励×2", "branch": "R1", "glyph": "元", "pos": "进财 · 阶段①", "impl": true, "seg": 0, "stage": 1, "wx": 2146.6, "wy": 1166.8},
  {"id": "R1D07", "name": "红包金山", "desc": "红包奖励×2", "cost": 675000, "prereq": ["R1D06"], "effect": "红包奖励×2", "branch": "R1", "glyph": "红", "pos": "进财 · 阶段①", "impl": true, "seg": 0, "stage": 1, "wx": 2197.5, "wy": 1190.2},
  {"id": "R1D08", "name": "金条金山", "desc": "金条奖励×2.5", "cost": 755000, "prereq": ["R1D07"], "effect": "金条奖励×2.5", "branch": "R1", "glyph": "金", "pos": "进财 · 阶段①", "impl": true, "seg": 0, "stage": 1, "wx": 2248.5, "wy": 1213.5},
  {"id": "R1D09", "name": "暴利之王", "desc": "中奖金额+30%", "cost": 840000, "prereq": ["R1D08"], "effect": "中奖金额+30%", "branch": "R1", "glyph": "暴", "pos": "进财 · 阶段①", "impl": true, "seg": 0, "stage": 1, "wx": 2299.6, "wy": 1236.7},
  {"id": "R1D10", "name": "返利帝王", "desc": "买卡返还25%", "cost": 930000, "prereq": ["R1D09"], "effect": "买卡返还25%", "branch": "R1", "glyph": "返", "pos": "进财 · 阶段①", "impl": true, "seg": 0, "stage": 1, "wx": 2350.7, "wy": 1259.7},
  {"id": "R1D11", "name": "财路之巅", "desc": "所有奖励+30%", "cost": 1025000, "prereq": ["R1D10"], "effect": "所有奖励+30%", "branch": "R1", "glyph": "财", "pos": "进财 · 阶段②", "impl": true, "seg": 1, "stage": 2, "wx": 2401.9, "wy": 1282.6},
  {"id": "R1D12", "name": "进财巅峰", "desc": "大奖奖金×2.5 买卡-18%", "cost": 1125000, "prereq": ["R1D11"], "effect": "大奖奖金×2.5 买卡-18%", "branch": "R1", "glyph": "进", "pos": "进财 · 阶段②", "impl": true, "seg": 1, "stage": 2, "wx": 2453.2, "wy": 1305.3},
  {"id": "R1E01", "name": "收益神话", "desc": "中奖金额+40%", "cost": 1250000, "prereq": ["M60", "R1D12"], "effect": "中奖金额+40%", "branch": "R1", "glyph": "收", "pos": "进财 · 阶段①", "impl": true, "seg": 0, "stage": 1, "wx": 2504.5, "wy": 1327.9},
  {"id": "R1E02", "name": "铜钱成河", "desc": "铜钱奖励×3", "cost": 1380000, "prereq": ["R1E01"], "effect": "铜钱奖励×3", "branch": "R1", "glyph": "铜", "pos": "进财 · 阶段①", "impl": true, "seg": 0, "stage": 1, "wx": 2555.9, "wy": 1350.3},
  {"id": "R1E03", "name": "免费买卡", "desc": "买卡价格归零", "cost": 1520000, "prereq": ["R1E02"], "effect": "买卡价格归零", "branch": "R1", "glyph": "免", "pos": "进财 · 阶段①", "impl": true, "seg": 0, "stage": 1, "wx": 2607.4, "wy": 1372.6},
  {"id": "R1E04", "name": "银两成河", "desc": "银锭奖励×3", "cost": 1670000, "prereq": ["R1E03"], "effect": "银锭奖励×3", "branch": "R1", "glyph": "银", "pos": "进财 · 阶段①", "impl": true, "seg": 0, "stage": 1, "wx": 2659.0, "wy": 1394.7},
  {"id": "R1E05", "name": "返利极致", "desc": "买卡返还30%", "cost": 1830000, "prereq": ["R1E04"], "effect": "买卡返还30%", "branch": "R1", "glyph": "返", "pos": "进财 · 阶段①", "impl": true, "seg": 0, "stage": 1, "wx": 2710.6, "wy": 1416.7},
  {"id": "R1E06", "name": "元宝成河", "desc": "元宝奖励×4", "cost": 2000000, "prereq": ["R1E05"], "effect": "元宝奖励×4", "branch": "R1", "glyph": "元", "pos": "进财 · 阶段①", "impl": true, "seg": 0, "stage": 1, "wx": 2762.3, "wy": 1438.5},
  {"id": "R1E07", "name": "红包成河", "desc": "红包奖励×4", "cost": 2180000, "prereq": ["R1E06"], "effect": "红包奖励×4", "branch": "R1", "glyph": "红", "pos": "进财 · 阶段①", "impl": true, "seg": 0, "stage": 1, "wx": 2814.1, "wy": 1460.2},
  {"id": "R1E08", "name": "金条成河", "desc": "金条奖励×5", "cost": 2370000, "prereq": ["R1E07"], "effect": "金条奖励×5", "branch": "R1", "glyph": "金", "pos": "进财 · 阶段①", "impl": true, "seg": 0, "stage": 1, "wx": 2865.9, "wy": 1481.7},
  {"id": "R1E09", "name": "点石成金", "desc": "所有奖励×1.8", "cost": 2570000, "prereq": ["R1E08"], "effect": "所有奖励×1.8", "branch": "R1", "glyph": "点", "pos": "进财 · 阶段①", "impl": true, "seg": 0, "stage": 1, "wx": 2917.8, "wy": 1503.1},
  {"id": "R1E10", "name": "暴利之神", "desc": "大奖奖金×4", "cost": 2780000, "prereq": ["R1E09"], "effect": "大奖奖金×4", "branch": "R1", "glyph": "暴", "pos": "进财 · 阶段①", "impl": true, "seg": 0, "stage": 1, "wx": 2969.8, "wy": 1524.3},
  {"id": "R1E11", "name": "财路之神", "desc": "所有收益×2.5", "cost": 3000000, "prereq": ["R1E10"], "effect": "所有收益×2.5", "branch": "R1", "glyph": "财", "pos": "进财 · 阶段②", "impl": true, "seg": 1, "stage": 2, "wx": 3021.9, "wy": 1545.3},
  {"id": "R1E12", "name": "财神本尊", "desc": "所有奖励×3 买卡免费 大奖×5", "cost": 3500000, "prereq": ["R1E11"], "effect": "所有奖励×3 买卡免费 大奖×5", "branch": "R1", "glyph": "财", "pos": "进财 · 阶段②", "impl": true, "seg": 1, "stage": 2, "wx": 3074.0, "wy": 1566.3},
  {"id": "R1P01", "name": "零钱", "desc": "中奖金额+3%", "cost": 300, "prereq": ["R1A01"], "effect": "中奖金额+3%", "branch": "R1", "glyph": "零", "pos": "进财 · 阶段①", "impl": true, "seg": 0, "stage": 1, "wx": 208.2, "wy": 288.7},
  {"id": "R1P02", "name": "铜钱微增", "desc": "铜钱奖励×1.05", "cost": 700, "prereq": ["R1A02"], "effect": "铜钱奖励×1.05", "branch": "R1", "glyph": "铜", "pos": "进财 · 阶段①", "impl": false, "seg": 0, "stage": 1, "wx": 340.6, "wy": 479.3},
  {"id": "R1P03", "name": "省一分", "desc": "买卡价-2%", "cost": 2200, "prereq": ["R1A03"], "effect": "买卡价-2%", "branch": "R1", "glyph": "省", "pos": "进财 · 阶段①", "impl": true, "seg": 0, "stage": 1, "wx": 470.3, "wy": 671.7},
  {"id": "R1P04", "name": "银两微增", "desc": "银锭奖励×1.05", "cost": 6000, "prereq": ["R1A04"], "effect": "银锭奖励×1.05", "branch": "R1", "glyph": "银", "pos": "进财 · 阶段②", "impl": false, "seg": 1, "stage": 2, "wx": 597.4, "wy": 865.9},
  {"id": "R1P05", "name": "返利微光", "desc": "买卡返还2%", "cost": 15000, "prereq": ["R1A05"], "effect": "买卡返还2%", "branch": "R1", "glyph": "返", "pos": "进财 · 阶段②", "impl": true, "seg": 1, "stage": 2, "wx": 721.7, "wy": 1062.0},
  {"id": "R1P06", "name": "元宝微增", "desc": "元宝奖励×1.05", "cost": 36000, "prereq": ["R1A06"], "effect": "元宝奖励×1.05", "branch": "R1", "glyph": "元", "pos": "进财 · 阶段②", "impl": false, "seg": 1, "stage": 2, "wx": 843.3, "wy": 1259.8},
  {"id": "R1P07", "name": "红包微增", "desc": "红包奖励×1.05", "cost": 78000, "prereq": ["R1A07"], "effect": "红包奖励×1.05", "branch": "R1", "glyph": "红", "pos": "进财 · 阶段③", "impl": false, "seg": 2, "stage": 3, "wx": 962.2, "wy": 1459.3},
  {"id": "R1P08", "name": "金条微增", "desc": "金条奖励×1.1", "cost": 145000, "prereq": ["R1A08"], "effect": "金条奖励×1.1", "branch": "R1", "glyph": "金", "pos": "进财 · 阶段③", "impl": false, "seg": 2, "stage": 3, "wx": 1078.4, "wy": 1660.6},
  {"id": "R1P09", "name": "通胀对冲", "desc": "卡价通胀-10%", "cost": 250000, "prereq": ["R1A09"], "effect": "卡价通胀-10%", "branch": "R1", "glyph": "通", "pos": "进财 · 阶段③", "impl": true, "seg": 2, "stage": 3, "wx": 1191.8, "wy": 1863.5},
  {"id": "R1P10", "name": "收益余韵", "desc": "中奖金额+10%", "cost": 430000, "prereq": ["R1A10"], "effect": "中奖金额+10%", "branch": "R1", "glyph": "收", "pos": "进财 · 阶段④", "impl": true, "seg": 3, "stage": 4, "wx": 1302.3, "wy": 2068.1},
  {"id": "R1P11", "name": "返利余韵", "desc": "买卡返还5%", "cost": 700000, "prereq": ["R1A11"], "effect": "买卡返还5%", "branch": "R1", "glyph": "返", "pos": "进财 · 阶段④", "impl": true, "seg": 3, "stage": 4, "wx": 1410.1, "wy": 2274.3},
  {"id": "R1P12", "name": "进财之极", "desc": "所有收益+10%", "cost": 1100000, "prereq": ["R1A12"], "effect": "所有收益+10%", "branch": "R1", "glyph": "进", "pos": "进财 · 阶段④", "impl": true, "seg": 3, "stage": 4, "wx": 1515.1, "wy": 2482.1},
  {"id": "R1R01", "name": "收益成长1", "desc": "中奖金额+5%/级，10级封顶", "cost": 600, "prereq": ["R1A12", "M24"], "effect": "中奖金额+5%/级，10级封顶", "branch": "R1", "glyph": "收", "pos": "进财 · 阶段①", "impl": true, "seg": 0, "stage": 1, "wx": 322.9, "wy": 104.9},
  {"id": "R1R02", "name": "收益成长2", "desc": "中奖金额+5%/级，10级封顶", "cost": 870, "prereq": ["R1R01"], "effect": "中奖金额+5%/级，10级封顶", "branch": "R1", "glyph": "收", "pos": "进财 · 阶段①", "impl": true, "seg": 0, "stage": 1, "wx": 398.1, "wy": 129.1},
  {"id": "R1R03", "name": "收益成长3", "desc": "中奖金额+5%/级，10级封顶", "cost": 1262, "prereq": ["R1R02"], "effect": "中奖金额+5%/级，10级封顶", "branch": "R1", "glyph": "收", "pos": "进财 · 阶段①", "impl": true, "seg": 0, "stage": 1, "wx": 473.4, "wy": 153.1},
  {"id": "R1R04", "name": "收益成长4", "desc": "中奖金额+5%/级，10级封顶", "cost": 1829, "prereq": ["R1R03"], "effect": "中奖金额+5%/级，10级封顶", "branch": "R1", "glyph": "收", "pos": "进财 · 阶段①", "impl": true, "seg": 0, "stage": 1, "wx": 548.8, "wy": 176.8},
  {"id": "R1R05", "name": "收益成长5", "desc": "中奖金额+5%/级，10级封顶", "cost": 2652, "prereq": ["R1R04"], "effect": "中奖金额+5%/级，10级封顶", "branch": "R1", "glyph": "收", "pos": "进财 · 阶段①", "impl": true, "seg": 0, "stage": 1, "wx": 624.2, "wy": 200.3},
  {"id": "R1R06", "name": "收益成长6", "desc": "中奖金额+5%/级，10级封顶", "cost": 3846, "prereq": ["R1R05"], "effect": "中奖金额+5%/级，10级封顶", "branch": "R1", "glyph": "收", "pos": "进财 · 阶段①", "impl": true, "seg": 0, "stage": 1, "wx": 699.7, "wy": 223.5},
  {"id": "R1R07", "name": "收益成长7", "desc": "中奖金额+5%/级，10级封顶", "cost": 5576, "prereq": ["R1R06"], "effect": "中奖金额+5%/级，10级封顶", "branch": "R1", "glyph": "收", "pos": "进财 · 阶段①", "impl": true, "seg": 0, "stage": 1, "wx": 775.4, "wy": 246.3},
  {"id": "R1R08", "name": "收益成长8", "desc": "中奖金额+5%/级，10级封顶", "cost": 8086, "prereq": ["R1R07"], "effect": "中奖金额+5%/级，10级封顶", "branch": "R1", "glyph": "收", "pos": "进财 · 阶段①", "impl": true, "seg": 0, "stage": 1, "wx": 851.1, "wy": 268.8},
  {"id": "R1R09", "name": "收益成长9", "desc": "中奖金额+5%/级，10级封顶", "cost": 11725, "prereq": ["R1R08"], "effect": "中奖金额+5%/级，10级封顶", "branch": "R1", "glyph": "收", "pos": "进财 · 阶段①", "impl": true, "seg": 0, "stage": 1, "wx": 927.0, "wy": 290.9},
  {"id": "R1R10", "name": "收益成长10", "desc": "中奖金额+5%/级，10级封顶", "cost": 17001, "prereq": ["R1R09"], "effect": "中奖金额+5%/级，10级封顶", "branch": "R1", "glyph": "收", "pos": "进财 · 阶段①", "impl": true, "seg": 0, "stage": 1, "wx": 1003.0, "wy": 312.6},
  {"id": "R1R11", "name": "返利成长1", "desc": "买卡返还+2%/级，10级封顶", "cost": 600, "prereq": ["R1B12", "M24"], "effect": "买卡返还+2%/级，10级封顶", "branch": "R1", "glyph": "返", "pos": "进财 · 阶段②", "impl": false, "seg": 1, "stage": 2, "wx": 1079.2, "wy": 333.9},
  {"id": "R1R12", "name": "返利成长2", "desc": "买卡返还+2%/级，10级封顶", "cost": 870, "prereq": ["R1R11"], "effect": "买卡返还+2%/级，10级封顶", "branch": "R1", "glyph": "返", "pos": "进财 · 阶段②", "impl": false, "seg": 1, "stage": 2, "wx": 1155.4, "wy": 354.7},
  {"id": "R1R13", "name": "返利成长3", "desc": "买卡返还+2%/级，10级封顶", "cost": 1262, "prereq": ["R1R12"], "effect": "买卡返还+2%/级，10级封顶", "branch": "R1", "glyph": "返", "pos": "进财 · 阶段②", "impl": false, "seg": 1, "stage": 2, "wx": 1231.8, "wy": 375.0},
  {"id": "R1R14", "name": "返利成长4", "desc": "买卡返还+2%/级，10级封顶", "cost": 1829, "prereq": ["R1R13"], "effect": "买卡返还+2%/级，10级封顶", "branch": "R1", "glyph": "返", "pos": "进财 · 阶段②", "impl": false, "seg": 1, "stage": 2, "wx": 1308.4, "wy": 394.9},
  {"id": "R1R15", "name": "返利成长5", "desc": "买卡返还+2%/级，10级封顶", "cost": 2652, "prereq": ["R1R14"], "effect": "买卡返还+2%/级，10级封顶", "branch": "R1", "glyph": "返", "pos": "进财 · 阶段②", "impl": false, "seg": 1, "stage": 2, "wx": 1385.1, "wy": 414.1},
  {"id": "R1R16", "name": "返利成长6", "desc": "买卡返还+2%/级，10级封顶", "cost": 3846, "prereq": ["R1R15"], "effect": "买卡返还+2%/级，10级封顶", "branch": "R1", "glyph": "返", "pos": "进财 · 阶段②", "impl": false, "seg": 1, "stage": 2, "wx": 1461.9, "wy": 432.9},
  {"id": "R1R17", "name": "返利成长7", "desc": "买卡返还+2%/级，10级封顶", "cost": 5576, "prereq": ["R1R16"], "effect": "买卡返还+2%/级，10级封顶", "branch": "R1", "glyph": "返", "pos": "进财 · 阶段②", "impl": false, "seg": 1, "stage": 2, "wx": 1539.0, "wy": 451.1},
  {"id": "R1R18", "name": "返利成长8", "desc": "买卡返还+2%/级，10级封顶", "cost": 8086, "prereq": ["R1R17"], "effect": "买卡返还+2%/级，10级封顶", "branch": "R1", "glyph": "返", "pos": "进财 · 阶段②", "impl": false, "seg": 1, "stage": 2, "wx": 1616.1, "wy": 468.7},
  {"id": "R1R19", "name": "返利成长9", "desc": "买卡返还+2%/级，10级封顶", "cost": 11725, "prereq": ["R1R18"], "effect": "买卡返还+2%/级，10级封顶", "branch": "R1", "glyph": "返", "pos": "进财 · 阶段②", "impl": false, "seg": 1, "stage": 2, "wx": 1693.5, "wy": 485.7},
  {"id": "R1R20", "name": "返利成长10", "desc": "买卡返还+2%/级，10级封顶", "cost": 17001, "prereq": ["R1R19"], "effect": "买卡返还+2%/级，10级封顶", "branch": "R1", "glyph": "返", "pos": "进财 · 阶段②", "impl": false, "seg": 1, "stage": 2, "wx": 1771.0, "wy": 502.0},
  {"id": "R1R21", "name": "奖金成长1", "desc": "大奖奖金×1.1/级，10级封顶", "cost": 600, "prereq": ["R1C12", "M24"], "effect": "大奖奖金×1.1/级，10级封顶", "branch": "R1", "glyph": "奖", "pos": "进财 · 阶段③", "impl": false, "seg": 2, "stage": 3, "wx": 1848.6, "wy": 517.7},
  {"id": "R1R22", "name": "奖金成长2", "desc": "大奖奖金×1.1/级，10级封顶", "cost": 870, "prereq": ["R1R21"], "effect": "大奖奖金×1.1/级，10级封顶", "branch": "R1", "glyph": "奖", "pos": "进财 · 阶段③", "impl": false, "seg": 2, "stage": 3, "wx": 1926.5, "wy": 532.8},
  {"id": "R1R23", "name": "奖金成长3", "desc": "大奖奖金×1.1/级，10级封顶", "cost": 1262, "prereq": ["R1R22"], "effect": "大奖奖金×1.1/级，10级封顶", "branch": "R1", "glyph": "奖", "pos": "进财 · 阶段③", "impl": false, "seg": 2, "stage": 3, "wx": 2004.5, "wy": 547.1},
  {"id": "R1R24", "name": "奖金成长4", "desc": "大奖奖金×1.1/级，10级封顶", "cost": 1829, "prereq": ["R1R23"], "effect": "大奖奖金×1.1/级，10级封顶", "branch": "R1", "glyph": "奖", "pos": "进财 · 阶段③", "impl": false, "seg": 2, "stage": 3, "wx": 2082.6, "wy": 560.8},
  {"id": "R1R25", "name": "奖金成长5", "desc": "大奖奖金×1.1/级，10级封顶", "cost": 2652, "prereq": ["R1R24"], "effect": "大奖奖金×1.1/级，10级封顶", "branch": "R1", "glyph": "奖", "pos": "进财 · 阶段③", "impl": false, "seg": 2, "stage": 3, "wx": 2160.9, "wy": 573.7},
  {"id": "R1R26", "name": "奖金成长6", "desc": "大奖奖金×1.1/级，10级封顶", "cost": 3846, "prereq": ["R1R25"], "effect": "大奖奖金×1.1/级，10级封顶", "branch": "R1", "glyph": "奖", "pos": "进财 · 阶段③", "impl": false, "seg": 2, "stage": 3, "wx": 2239.4, "wy": 585.9},
  {"id": "R1R27", "name": "奖金成长7", "desc": "大奖奖金×1.1/级，10级封顶", "cost": 5576, "prereq": ["R1R26"], "effect": "大奖奖金×1.1/级，10级封顶", "branch": "R1", "glyph": "奖", "pos": "进财 · 阶段③", "impl": false, "seg": 2, "stage": 3, "wx": 2318.1, "wy": 597.3},
  {"id": "R1R28", "name": "奖金成长8", "desc": "大奖奖金×1.1/级，10级封顶", "cost": 8086, "prereq": ["R1R27"], "effect": "大奖奖金×1.1/级，10级封顶", "branch": "R1", "glyph": "奖", "pos": "进财 · 阶段③", "impl": false, "seg": 2, "stage": 3, "wx": 2396.9, "wy": 607.9},
  {"id": "R1R29", "name": "奖金成长9", "desc": "大奖奖金×1.1/级，10级封顶", "cost": 11725, "prereq": ["R1R28"], "effect": "大奖奖金×1.1/级，10级封顶", "branch": "R1", "glyph": "奖", "pos": "进财 · 阶段③", "impl": false, "seg": 2, "stage": 3, "wx": 2475.9, "wy": 617.8},
  {"id": "R1R30", "name": "奖金成长10", "desc": "大奖奖金×1.1/级，10级封顶", "cost": 17001, "prereq": ["R1R29"], "effect": "大奖奖金×1.1/级，10级封顶", "branch": "R1", "glyph": "奖", "pos": "进财 · 阶段③", "impl": false, "seg": 2, "stage": 3, "wx": 2555.1, "wy": 626.8},
  {"id": "R1R31", "name": "资产成长1", "desc": "总资产产出+5%/级，10级封顶", "cost": 600, "prereq": ["R1D12", "M24"], "effect": "总资产产出+5%/级，10级封顶", "branch": "R1", "glyph": "资", "pos": "进财 · 阶段④", "impl": true, "seg": 3, "stage": 4, "wx": 2634.4, "wy": 635.1},
  {"id": "R1R32", "name": "资产成长2", "desc": "总资产产出+5%/级，10级封顶", "cost": 870, "prereq": ["R1R31"], "effect": "总资产产出+5%/级，10级封顶", "branch": "R1", "glyph": "资", "pos": "进财 · 阶段④", "impl": true, "seg": 3, "stage": 4, "wx": 2713.9, "wy": 642.4},
  {"id": "R1R33", "name": "资产成长3", "desc": "总资产产出+5%/级，10级封顶", "cost": 1262, "prereq": ["R1R32"], "effect": "总资产产出+5%/级，10级封顶", "branch": "R1", "glyph": "资", "pos": "进财 · 阶段④", "impl": true, "seg": 3, "stage": 4, "wx": 2793.5, "wy": 648.9},
  {"id": "R1R34", "name": "资产成长4", "desc": "总资产产出+5%/级，10级封顶", "cost": 1829, "prereq": ["R1R33"], "effect": "总资产产出+5%/级，10级封顶", "branch": "R1", "glyph": "资", "pos": "进财 · 阶段④", "impl": true, "seg": 3, "stage": 4, "wx": 2873.3, "wy": 654.5},
  {"id": "R1R35", "name": "资产成长5", "desc": "总资产产出+5%/级，10级封顶", "cost": 2652, "prereq": ["R1R34"], "effect": "总资产产出+5%/级，10级封顶", "branch": "R1", "glyph": "资", "pos": "进财 · 阶段④", "impl": true, "seg": 3, "stage": 4, "wx": 2953.2, "wy": 659.3},
  {"id": "R1R36", "name": "资产成长6", "desc": "总资产产出+5%/级，10级封顶", "cost": 3846, "prereq": ["R1R35"], "effect": "总资产产出+5%/级，10级封顶", "branch": "R1", "glyph": "资", "pos": "进财 · 阶段④", "impl": true, "seg": 3, "stage": 4, "wx": 3033.3, "wy": 663.1},
  {"id": "R1R37", "name": "资产成长7", "desc": "总资产产出+5%/级，10级封顶", "cost": 5576, "prereq": ["R1R36"], "effect": "总资产产出+5%/级，10级封顶", "branch": "R1", "glyph": "资", "pos": "进财 · 阶段④", "impl": true, "seg": 3, "stage": 4, "wx": 3113.5, "wy": 665.9},
  {"id": "R1R38", "name": "资产成长8", "desc": "总资产产出+5%/级，10级封顶", "cost": 8086, "prereq": ["R1R37"], "effect": "总资产产出+5%/级，10级封顶", "branch": "R1", "glyph": "资", "pos": "进财 · 阶段④", "impl": true, "seg": 3, "stage": 4, "wx": 3193.9, "wy": 667.9},
  {"id": "R1R39", "name": "资产成长9", "desc": "总资产产出+5%/级，10级封顶", "cost": 11725, "prereq": ["R1R38"], "effect": "总资产产出+5%/级，10级封顶", "branch": "R1", "glyph": "资", "pos": "进财 · 阶段④", "impl": true, "seg": 3, "stage": 4, "wx": 3274.4, "wy": 668.8},
  {"id": "R1R40", "name": "资产成长10", "desc": "总资产产出+5%/级，10级封顶", "cost": 17001, "prereq": ["R1R39"], "effect": "总资产产出+5%/级，10级封顶", "branch": "R1", "glyph": "资", "pos": "进财 · 阶段④", "impl": true, "seg": 3, "stage": 4, "wx": 3355.0, "wy": 668.8},
  {"id": "L2A01", "name": "小运初开", "desc": "小奖概率+3%", "cost": 80, "prereq": ["M20"], "effect": "小奖概率+3%", "branch": "L2", "glyph": "小", "pos": "手气 · 阶段①", "impl": true, "seg": 0, "stage": 1, "wx": -127.2, "wy": -79.5},
  {"id": "L2A02", "name": "手感热了", "desc": "中奖概率+3%", "cost": 150, "prereq": ["L2A01"], "effect": "中奖概率+3%", "branch": "L2", "glyph": "手", "pos": "手气 · 阶段①", "impl": true, "seg": 0, "stage": 1, "wx": -174.8, "wy": -108.9},
  {"id": "L2A03", "name": "铜钱护体", "desc": "铜钱权重+8%", "cost": 250, "prereq": ["L2A02"], "effect": "铜钱权重+8%", "branch": "L2", "glyph": "铜", "pos": "手气 · 阶段①", "impl": true, "seg": 0, "stage": 1, "wx": -222.5, "wy": -138.1},
  {"id": "L2A04", "name": "小财不断", "desc": "小奖金额+8%", "cost": 400, "prereq": ["L2A03"], "effect": "小奖金额+8%", "branch": "L2", "glyph": "小", "pos": "手气 · 阶段①", "impl": true, "seg": 0, "stage": 1, "wx": -270.3, "wy": -167.2},
  {"id": "L2A05", "name": "银光乍现", "desc": "银锭权重+8%", "cost": 600, "prereq": ["L2A04"], "effect": "银锭权重+8%", "branch": "L2", "glyph": "银", "pos": "手气 · 阶段①", "impl": true, "seg": 0, "stage": 1, "wx": -318.1, "wy": -196.2},
  {"id": "L2A06", "name": "锦鲤上身", "desc": "空奖概率-5%", "cost": 850, "prereq": ["L2A05"], "effect": "空奖概率-5%", "branch": "L2", "glyph": "锦", "pos": "手气 · 阶段①", "impl": true, "seg": 0, "stage": 1, "wx": -366.0, "wy": -225.0},
  {"id": "L2A07", "name": "元宝初现", "desc": "元宝权重+8%", "cost": 1200, "prereq": ["L2A06"], "effect": "元宝权重+8%", "branch": "L2", "glyph": "元", "pos": "手气 · 阶段①", "impl": true, "seg": 0, "stage": 1, "wx": -414.1, "wy": -253.7},
  {"id": "L2A08", "name": "红包装满", "desc": "红包权重+8%", "cost": 1600, "prereq": ["L2A07"], "effect": "红包权重+8%", "branch": "L2", "glyph": "红", "pos": "手气 · 阶段①", "impl": true, "seg": 0, "stage": 1, "wx": -462.2, "wy": -282.2},
  {"id": "L2A09", "name": "小富即安", "desc": "小奖升级中奖率10%", "cost": 2100, "prereq": ["L2A08"], "effect": "小奖升级中奖率10%", "branch": "L2", "glyph": "小", "pos": "手气 · 阶段①", "impl": false, "seg": 0, "stage": 1, "wx": -510.4, "wy": -310.6},
  {"id": "L2A10", "name": "金光一闪", "desc": "金条权重+5%", "cost": 2700, "prereq": ["L2A09"], "effect": "金条权重+5%", "branch": "L2", "glyph": "金", "pos": "手气 · 阶段①", "impl": true, "seg": 0, "stage": 1, "wx": -558.7, "wy": -338.8},
  {"id": "L2A11", "name": "转运珠", "desc": "空奖概率-8%", "cost": 3400, "prereq": ["L2A10"], "effect": "空奖概率-8%", "branch": "L2", "glyph": "转", "pos": "手气 · 阶段①", "impl": true, "seg": 0, "stage": 1, "wx": -607.0, "wy": -366.9},
  {"id": "L2A12", "name": "小运圆满", "desc": "小奖概率+8% 小奖权重+10%", "cost": 4200, "prereq": ["L2A11"], "effect": "小奖概率+8% 小奖权重+10%", "branch": "L2", "glyph": "小", "pos": "手气 · 阶段①", "impl": true, "seg": 0, "stage": 1, "wx": -655.5, "wy": -394.9},
  {"id": "L2B01", "name": "运气加身", "desc": "中奖概率+5%", "cost": 5500, "prereq": ["M40", "L2A12"], "effect": "中奖概率+5%", "branch": "L2", "glyph": "运", "pos": "手气 · 阶段②", "impl": true, "seg": 1, "stage": 2, "wx": -704.0, "wy": -422.7},
  {"id": "L2B02", "name": "铜钱雨", "desc": "铜钱权重+12%", "cost": 7200, "prereq": ["L2B01"], "effect": "铜钱权重+12%", "branch": "L2", "glyph": "铜", "pos": "手气 · 阶段②", "impl": true, "seg": 1, "stage": 2, "wx": -752.6, "wy": -450.4},
  {"id": "L2B03", "name": "银锭满仓", "desc": "银锭权重+12%", "cost": 9200, "prereq": ["L2B02"], "effect": "银锭权重+12%", "branch": "L2", "glyph": "银", "pos": "手气 · 阶段②", "impl": true, "seg": 1, "stage": 2, "wx": -801.3, "wy": -478.0},
  {"id": "L2B04", "name": "空奖绝缘", "desc": "空奖概率-10%", "cost": 11800, "prereq": ["L2B03"], "effect": "空奖概率-10%", "branch": "L2", "glyph": "空", "pos": "手气 · 阶段②", "impl": true, "seg": 1, "stage": 2, "wx": -850.1, "wy": -505.3},
  {"id": "L2B05", "name": "红包连连", "desc": "红包权重+12%", "cost": 14800, "prereq": ["L2B04"], "effect": "红包权重+12%", "branch": "L2", "glyph": "红", "pos": "手气 · 阶段②", "impl": true, "seg": 1, "stage": 2, "wx": -899.0, "wy": -532.6},
  {"id": "L2B06", "name": "元宝潮涌", "desc": "元宝权重+12%", "cost": 18300, "prereq": ["L2B05"], "effect": "元宝权重+12%", "branch": "L2", "glyph": "元", "pos": "手气 · 阶段②", "impl": true, "seg": 1, "stage": 2, "wx": -947.9, "wy": -559.7},
  {"id": "L2B07", "name": "金条微光", "desc": "金条权重+10%", "cost": 22300, "prereq": ["L2B06"], "effect": "金条权重+10%", "branch": "L2", "glyph": "金", "pos": "手气 · 阶段②", "impl": true, "seg": 1, "stage": 2, "wx": -997.0, "wy": -586.7},
  {"id": "L2B08", "name": "小奖专家", "desc": "小奖金额+15%", "cost": 27000, "prereq": ["L2B07"], "effect": "小奖金额+15%", "branch": "L2", "glyph": "小", "pos": "手气 · 阶段②", "impl": true, "seg": 1, "stage": 2, "wx": -1046.1, "wy": -613.5},
  {"id": "L2B09", "name": "锦鲤王", "desc": "空奖概率-12%", "cost": 32500, "prereq": ["L2B08"], "effect": "空奖概率-12%", "branch": "L2", "glyph": "锦", "pos": "手气 · 阶段②", "impl": true, "seg": 1, "stage": 2, "wx": -1095.3, "wy": -640.2},
  {"id": "L2B10", "name": "财星小照", "desc": "所有奖励权重+5%", "cost": 38800, "prereq": ["L2B09"], "effect": "所有奖励权重+5%", "branch": "L2", "glyph": "财", "pos": "手气 · 阶段②", "impl": true, "seg": 1, "stage": 2, "wx": -1144.6, "wy": -666.7},
  {"id": "L2B11", "name": "连中三元", "desc": "连续中奖概率+10%", "cost": 46000, "prereq": ["L2B10"], "effect": "连续中奖概率+10%", "branch": "L2", "glyph": "连", "pos": "手气 · 阶段②", "impl": true, "seg": 1, "stage": 2, "wx": -1193.9, "wy": -693.1},
  {"id": "L2B12", "name": "小运大成", "desc": "小奖概率+10% 空奖概率-8%", "cost": 54000, "prereq": ["L2B11"], "effect": "小奖概率+10% 空奖概率-8%", "branch": "L2", "glyph": "小", "pos": "手气 · 阶段②", "impl": true, "seg": 1, "stage": 2, "wx": -1243.4, "wy": -719.3},
  {"id": "L2C01", "name": "气运初显", "desc": "中奖概率+8%", "cost": 65000, "prereq": ["M60", "L2B12"], "effect": "中奖概率+8%", "branch": "L2", "glyph": "气", "pos": "手气 · 阶段③", "impl": true, "seg": 2, "stage": 3, "wx": -1292.9, "wy": -745.4},
  {"id": "L2C02", "name": "铜钱瀑布", "desc": "铜钱权重+15%", "cost": 78000, "prereq": ["L2C01"], "effect": "铜钱权重+15%", "branch": "L2", "glyph": "铜", "pos": "手气 · 阶段③", "impl": true, "seg": 2, "stage": 3, "wx": -1342.5, "wy": -771.4},
  {"id": "L2C03", "name": "银光普照", "desc": "银锭权重+15%", "cost": 92000, "prereq": ["L2C02"], "effect": "银锭权重+15%", "branch": "L2", "glyph": "银", "pos": "手气 · 阶段③", "impl": true, "seg": 2, "stage": 3, "wx": -1392.1, "wy": -797.2},
  {"id": "L2C04", "name": "空奖驱逐", "desc": "空奖概率-15%", "cost": 108000, "prereq": ["L2C03"], "effect": "空奖概率-15%", "branch": "L2", "glyph": "空", "pos": "手气 · 阶段③", "impl": true, "seg": 2, "stage": 3, "wx": -1441.9, "wy": -822.8},
  {"id": "L2C05", "name": "红包风暴", "desc": "红包权重+15%", "cost": 126000, "prereq": ["L2C04"], "effect": "红包权重+15%", "branch": "L2", "glyph": "红", "pos": "手气 · 阶段③", "impl": true, "seg": 2, "stage": 3, "wx": -1491.7, "wy": -848.4},
  {"id": "L2C06", "name": "元宝洪流", "desc": "元宝权重+15%", "cost": 146000, "prereq": ["L2C05"], "effect": "元宝权重+15%", "branch": "L2", "glyph": "元", "pos": "手气 · 阶段③", "impl": true, "seg": 2, "stage": 3, "wx": -1541.7, "wy": -873.7},
  {"id": "L2C07", "name": "金条闪耀", "desc": "金条权重+12%", "cost": 168000, "prereq": ["L2C06"], "effect": "金条权重+12%", "branch": "L2", "glyph": "金", "pos": "手气 · 阶段③", "impl": true, "seg": 2, "stage": 3, "wx": -1591.6, "wy": -899.0},
  {"id": "L2C08", "name": "小奖之王", "desc": "小奖金额+20%", "cost": 193000, "prereq": ["L2C07"], "effect": "小奖金额+20%", "branch": "L2", "glyph": "小", "pos": "手气 · 阶段③", "impl": true, "seg": 2, "stage": 3, "wx": -1641.7, "wy": -924.0},
  {"id": "L2C09", "name": "锦鲤神", "desc": "空奖概率-18%", "cost": 221000, "prereq": ["L2C08"], "effect": "空奖概率-18%", "branch": "L2", "glyph": "锦", "pos": "手气 · 阶段③", "impl": true, "seg": 2, "stage": 3, "wx": -1691.9, "wy": -949.0},
  {"id": "L2C10", "name": "财星高悬", "desc": "所有奖励权重+10%", "cost": 252000, "prereq": ["L2C09"], "effect": "所有奖励权重+10%", "branch": "L2", "glyph": "财", "pos": "手气 · 阶段③", "impl": true, "seg": 2, "stage": 3, "wx": -1742.1, "wy": -973.8},
  {"id": "L2C11", "name": "逢刮小中", "desc": "每次刮卡至少出1小奖", "cost": 286000, "prereq": ["L2C10"], "effect": "每次刮卡至少出1小奖", "branch": "L2", "glyph": "逢", "pos": "手气 · 阶段③", "impl": false, "seg": 2, "stage": 3, "wx": -1792.4, "wy": -998.4},
  {"id": "L2C12", "name": "小运通天", "desc": "小奖概率+15% 空奖概率-10%", "cost": 324000, "prereq": ["L2C11"], "effect": "小奖概率+15% 空奖概率-10%", "branch": "L2", "glyph": "小", "pos": "手气 · 阶段③", "impl": true, "seg": 2, "stage": 3, "wx": -1842.8, "wy": -1022.9},
  {"id": "L2D01", "name": "气运缠身", "desc": "中奖概率+10%", "cost": 370000, "prereq": ["M60", "L2C12"], "effect": "中奖概率+10%", "branch": "L2", "glyph": "气", "pos": "手气 · 阶段④", "impl": true, "seg": 3, "stage": 4, "wx": -1893.2, "wy": -1047.2},
  {"id": "L2D02", "name": "铜钱漫天", "desc": "铜钱权重+18%", "cost": 420000, "prereq": ["L2D01"], "effect": "铜钱权重+18%", "branch": "L2", "glyph": "铜", "pos": "手气 · 阶段④", "impl": true, "seg": 3, "stage": 4, "wx": -1943.8, "wy": -1071.4},
  {"id": "L2D03", "name": "银锭如山", "desc": "银锭权重+18%", "cost": 475000, "prereq": ["L2D02"], "effect": "银锭权重+18%", "branch": "L2", "glyph": "银", "pos": "手气 · 阶段④", "impl": true, "seg": 3, "stage": 4, "wx": -1994.4, "wy": -1095.5},
  {"id": "L2D04", "name": "空奖灭绝", "desc": "空奖概率-20%", "cost": 535000, "prereq": ["L2D03"], "effect": "空奖概率-20%", "branch": "L2", "glyph": "空", "pos": "手气 · 阶段④", "impl": true, "seg": 3, "stage": 4, "wx": -2045.0, "wy": -1119.4},
  {"id": "L2D05", "name": "红包海啸", "desc": "红包权重+18%", "cost": 600000, "prereq": ["L2D04"], "effect": "红包权重+18%", "branch": "L2", "glyph": "红", "pos": "手气 · 阶段④", "impl": true, "seg": 3, "stage": 4, "wx": -2095.8, "wy": -1143.1},
  {"id": "L2D06", "name": "元宝天降", "desc": "元宝权重+18%", "cost": 670000, "prereq": ["L2D05"], "effect": "元宝权重+18%", "branch": "L2", "glyph": "元", "pos": "手气 · 阶段④", "impl": true, "seg": 3, "stage": 4, "wx": -2146.6, "wy": -1166.8},
  {"id": "L2D07", "name": "金条耀世", "desc": "金条权重+15%", "cost": 745000, "prereq": ["L2D06"], "effect": "金条权重+15%", "branch": "L2", "glyph": "金", "pos": "手气 · 阶段④", "impl": true, "seg": 3, "stage": 4, "wx": -2197.5, "wy": -1190.2},
  {"id": "L2D08", "name": "小奖之神", "desc": "小奖金额+25%", "cost": 825000, "prereq": ["L2D07"], "effect": "小奖金额+25%", "branch": "L2", "glyph": "小", "pos": "手气 · 阶段④", "impl": true, "seg": 3, "stage": 4, "wx": -2248.5, "wy": -1213.5},
  {"id": "L2D09", "name": "绝对锦鲤", "desc": "空奖概率-25%", "cost": 910000, "prereq": ["L2D08"], "effect": "空奖概率-25%", "branch": "L2", "glyph": "绝", "pos": "手气 · 阶段④", "impl": true, "seg": 3, "stage": 4, "wx": -2299.6, "wy": -1236.7},
  {"id": "L2D10", "name": "财星临世", "desc": "所有奖励权重+12%", "cost": 1000000, "prereq": ["L2D09"], "effect": "所有奖励权重+12%", "branch": "L2", "glyph": "财", "pos": "手气 · 阶段④", "impl": true, "seg": 3, "stage": 4, "wx": -2350.7, "wy": -1259.7},
  {"id": "L2D11", "name": "必中领域", "desc": "连续3次空奖必出大奖", "cost": 1120000, "prereq": ["L2D10"], "effect": "连续3次空奖必出大奖", "branch": "L2", "glyph": "必", "pos": "手气 · 阶段④", "impl": true, "seg": 3, "stage": 4, "wx": -2401.9, "wy": -1282.6},
  {"id": "L2D12", "name": "手气大成", "desc": "大奖概率+10% 大奖权重+15%", "cost": 1250000, "prereq": ["L2D11"], "effect": "大奖概率+10% 大奖权重+15%", "branch": "L2", "glyph": "手", "pos": "手气 · 阶段④", "impl": true, "seg": 3, "stage": 4, "wx": -2453.2, "wy": -1305.3},
  {"id": "L2E01", "name": "大奖征兆", "desc": "大奖出现率+15%", "cost": 1400000, "prereq": ["M60", "L2D12"], "effect": "大奖出现率+15%", "branch": "L2", "glyph": "大", "pos": "手气 · 阶段⑤", "impl": true, "seg": 4, "stage": 5, "wx": -2504.5, "wy": -1327.9},
  {"id": "L2E02", "name": "空奖归零", "desc": "空奖概率归零", "cost": 1570000, "prereq": ["L2E01"], "effect": "空奖概率归零", "branch": "L2", "glyph": "空", "pos": "手气 · 阶段⑤", "impl": true, "seg": 4, "stage": 5, "wx": -2555.9, "wy": -1350.3},
  {"id": "L2E03", "name": "大奖翻倍", "desc": "大奖奖金×2", "cost": 1750000, "prereq": ["L2E02"], "effect": "大奖奖金×2", "branch": "L2", "glyph": "大", "pos": "手气 · 阶段⑤", "impl": true, "seg": 4, "stage": 5, "wx": -2607.4, "wy": -1372.6},
  {"id": "L2E04", "name": "张张有奖", "desc": "每张卡至少中1大奖", "cost": 1950000, "prereq": ["L2E03"], "effect": "每张卡至少中1大奖", "branch": "L2", "glyph": "张", "pos": "手气 · 阶段⑤", "impl": true, "seg": 4, "stage": 5, "wx": -2659.0, "wy": -1394.7},
  {"id": "L2E05", "name": "中奖跃迁", "desc": "中奖等级+1档", "cost": 2170000, "prereq": ["L2E04"], "effect": "中奖等级+1档", "branch": "L2", "glyph": "中", "pos": "手气 · 阶段⑤", "impl": true, "seg": 4, "stage": 5, "wx": -2710.6, "wy": -1416.7},
  {"id": "L2E06", "name": "大奖风暴", "desc": "大奖概率×1.5", "cost": 2410000, "prereq": ["L2E05"], "effect": "大奖概率×1.5", "branch": "L2", "glyph": "大", "pos": "手气 · 阶段⑤", "impl": true, "seg": 4, "stage": 5, "wx": -2762.3, "wy": -1438.5},
  {"id": "L2E07", "name": "气运洪流", "desc": "所有中奖率×1.3", "cost": 2670000, "prereq": ["L2E06"], "effect": "所有中奖率×1.3", "branch": "L2", "glyph": "气", "pos": "手气 · 阶段⑤", "impl": true, "seg": 4, "stage": 5, "wx": -2814.1, "wy": -1460.2},
  {"id": "L2E08", "name": "极品权重", "desc": "大奖权重+30%", "cost": 2950000, "prereq": ["L2E07"], "effect": "大奖权重+30%", "branch": "L2", "glyph": "极", "pos": "手气 · 阶段⑤", "impl": true, "seg": 4, "stage": 5, "wx": -2865.9, "wy": -1481.7},
  {"id": "L2E09", "name": "天选之卡", "desc": "每5张必出满额大奖", "cost": 3250000, "prereq": ["L2E08"], "effect": "每5张必出满额大奖", "branch": "L2", "glyph": "天", "pos": "手气 · 阶段⑤", "impl": false, "seg": 4, "stage": 5, "wx": -2917.8, "wy": -1503.1},
  {"id": "L2E10", "name": "大奖之潮", "desc": "大奖奖金×3", "cost": 3570000, "prereq": ["L2E09"], "effect": "大奖奖金×3", "branch": "L2", "glyph": "大", "pos": "手气 · 阶段⑤", "impl": true, "seg": 4, "stage": 5, "wx": -2969.8, "wy": -1524.3},
  {"id": "L2E11", "name": "手气之神", "desc": "所有中奖效果×1.5", "cost": 3920000, "prereq": ["L2E10"], "effect": "所有中奖效果×1.5", "branch": "L2", "glyph": "手", "pos": "手气 · 阶段⑤", "impl": false, "seg": 4, "stage": 5, "wx": -3021.9, "wy": -1545.3},
  {"id": "L2E12", "name": "天命所归", "desc": "每张卡必出至少2个大奖", "cost": 4500000, "prereq": ["L2E11"], "effect": "每张卡必出至少2个大奖", "branch": "L2", "glyph": "天", "pos": "手气 · 阶段⑤", "impl": true, "seg": 4, "stage": 5, "wx": -3074.0, "wy": -1566.3},
  {"id": "L2P01", "name": "小运微光", "desc": "小奖概率+2%", "cost": 400, "prereq": ["L2A01"], "effect": "小奖概率+2%", "branch": "L2", "glyph": "小", "pos": "手气 · 阶段①", "impl": true, "seg": 0, "stage": 1, "wx": -208.2, "wy": -288.7},
  {"id": "L2P02", "name": "手气一瞬", "desc": "中奖概率+2%", "cost": 900, "prereq": ["L2A02"], "effect": "中奖概率+2%", "branch": "L2", "glyph": "手", "pos": "手气 · 阶段①", "impl": true, "seg": 0, "stage": 1, "wx": -340.6, "wy": -479.3},
  {"id": "L2P03", "name": "铜钱缘", "desc": "铜钱权重+5%", "cost": 2600, "prereq": ["L2A03"], "effect": "铜钱权重+5%", "branch": "L2", "glyph": "铜", "pos": "手气 · 阶段①", "impl": true, "seg": 0, "stage": 1, "wx": -470.3, "wy": -671.7},
  {"id": "L2P04", "name": "银缘", "desc": "银锭权重+5%", "cost": 6800, "prereq": ["L2A04"], "effect": "银锭权重+5%", "branch": "L2", "glyph": "银", "pos": "手气 · 阶段②", "impl": true, "seg": 1, "stage": 2, "wx": -597.4, "wy": -865.9},
  {"id": "L2P05", "name": "红包缘", "desc": "红包权重+5%", "cost": 16000, "prereq": ["L2A05"], "effect": "红包权重+5%", "branch": "L2", "glyph": "红", "pos": "手气 · 阶段②", "impl": true, "seg": 1, "stage": 2, "wx": -721.7, "wy": -1062.0},
  {"id": "L2P06", "name": "元宝缘", "desc": "元宝权重+5%", "cost": 36000, "prereq": ["L2A06"], "effect": "元宝权重+5%", "branch": "L2", "glyph": "元", "pos": "手气 · 阶段②", "impl": true, "seg": 1, "stage": 2, "wx": -843.3, "wy": -1259.8},
  {"id": "L2P07", "name": "金条缘", "desc": "金条权重+5%", "cost": 78000, "prereq": ["L2A07"], "effect": "金条权重+5%", "branch": "L2", "glyph": "金", "pos": "手气 · 阶段③", "impl": true, "seg": 2, "stage": 3, "wx": -962.2, "wy": -1459.3},
  {"id": "L2P08", "name": "空奖薄", "desc": "空奖概率-3%", "cost": 145000, "prereq": ["L2A08"], "effect": "空奖概率-3%", "branch": "L2", "glyph": "空", "pos": "手气 · 阶段③", "impl": true, "seg": 2, "stage": 3, "wx": -1078.4, "wy": -1660.6},
  {"id": "L2P09", "name": "连中微运", "desc": "连续中奖+5%", "cost": 250000, "prereq": ["L2A09"], "effect": "连续中奖+5%", "branch": "L2", "glyph": "连", "pos": "手气 · 阶段③", "impl": false, "seg": 2, "stage": 3, "wx": -1191.8, "wy": -1863.5},
  {"id": "L2P10", "name": "大奖微光", "desc": "大奖权重+5%", "cost": 430000, "prereq": ["L2A10"], "effect": "大奖权重+5%", "branch": "L2", "glyph": "大", "pos": "手气 · 阶段④", "impl": true, "seg": 3, "stage": 4, "wx": -1302.3, "wy": -2068.1},
  {"id": "L2P11", "name": "必中余韵", "desc": "保底计数-1", "cost": 700000, "prereq": ["L2A11"], "effect": "保底计数-1", "branch": "L2", "glyph": "必", "pos": "手气 · 阶段④", "impl": true, "seg": 3, "stage": 4, "wx": -1410.1, "wy": -2274.3},
  {"id": "L2P12", "name": "手气之极", "desc": "所有中奖效果+10%", "cost": 1100000, "prereq": ["L2A12"], "effect": "所有中奖效果+10%", "branch": "L2", "glyph": "手", "pos": "手气 · 阶段④", "impl": false, "seg": 3, "stage": 4, "wx": -1515.1, "wy": -2482.1},
  {"id": "L2R01", "name": "中奖成长1", "desc": "中奖概率+2%/级，10级封顶", "cost": 600, "prereq": ["L2A12", "M20"], "effect": "中奖概率+2%/级，10级封顶", "branch": "L2", "glyph": "中", "pos": "手气 · 阶段①", "impl": true, "seg": 0, "stage": 1, "wx": -322.9, "wy": -104.9},
  {"id": "L2R02", "name": "中奖成长2", "desc": "中奖概率+2%/级，10级封顶", "cost": 870, "prereq": ["L2R01"], "effect": "中奖概率+2%/级，10级封顶", "branch": "L2", "glyph": "中", "pos": "手气 · 阶段①", "impl": true, "seg": 0, "stage": 1, "wx": -398.1, "wy": -129.1},
  {"id": "L2R03", "name": "中奖成长3", "desc": "中奖概率+2%/级，10级封顶", "cost": 1262, "prereq": ["L2R02"], "effect": "中奖概率+2%/级，10级封顶", "branch": "L2", "glyph": "中", "pos": "手气 · 阶段①", "impl": true, "seg": 0, "stage": 1, "wx": -473.4, "wy": -153.1},
  {"id": "L2R04", "name": "中奖成长4", "desc": "中奖概率+2%/级，10级封顶", "cost": 1829, "prereq": ["L2R03"], "effect": "中奖概率+2%/级，10级封顶", "branch": "L2", "glyph": "中", "pos": "手气 · 阶段①", "impl": true, "seg": 0, "stage": 1, "wx": -548.8, "wy": -176.8},
  {"id": "L2R05", "name": "中奖成长5", "desc": "中奖概率+2%/级，10级封顶", "cost": 2652, "prereq": ["L2R04"], "effect": "中奖概率+2%/级，10级封顶", "branch": "L2", "glyph": "中", "pos": "手气 · 阶段①", "impl": true, "seg": 0, "stage": 1, "wx": -624.2, "wy": -200.3},
  {"id": "L2R06", "name": "中奖成长6", "desc": "中奖概率+2%/级，10级封顶", "cost": 3846, "prereq": ["L2R05"], "effect": "中奖概率+2%/级，10级封顶", "branch": "L2", "glyph": "中", "pos": "手气 · 阶段①", "impl": true, "seg": 0, "stage": 1, "wx": -699.7, "wy": -223.5},
  {"id": "L2R07", "name": "中奖成长7", "desc": "中奖概率+2%/级，10级封顶", "cost": 5576, "prereq": ["L2R06"], "effect": "中奖概率+2%/级，10级封顶", "branch": "L2", "glyph": "中", "pos": "手气 · 阶段①", "impl": true, "seg": 0, "stage": 1, "wx": -775.4, "wy": -246.3},
  {"id": "L2R08", "name": "中奖成长8", "desc": "中奖概率+2%/级，10级封顶", "cost": 8086, "prereq": ["L2R07"], "effect": "中奖概率+2%/级，10级封顶", "branch": "L2", "glyph": "中", "pos": "手气 · 阶段①", "impl": true, "seg": 0, "stage": 1, "wx": -851.1, "wy": -268.8},
  {"id": "L2R09", "name": "中奖成长9", "desc": "中奖概率+2%/级，10级封顶", "cost": 11725, "prereq": ["L2R08"], "effect": "中奖概率+2%/级，10级封顶", "branch": "L2", "glyph": "中", "pos": "手气 · 阶段①", "impl": true, "seg": 0, "stage": 1, "wx": -927.0, "wy": -290.9},
  {"id": "L2R10", "name": "中奖成长10", "desc": "中奖概率+2%/级，10级封顶", "cost": 17001, "prereq": ["L2R09"], "effect": "中奖概率+2%/级，10级封顶", "branch": "L2", "glyph": "中", "pos": "手气 · 阶段①", "impl": true, "seg": 0, "stage": 1, "wx": -1003.0, "wy": -312.6},
  {"id": "L2R11", "name": "绝缘成长1", "desc": "空奖概率-3%/级，10级封顶", "cost": 600, "prereq": ["L2B12", "M20"], "effect": "空奖概率-3%/级，10级封顶", "branch": "L2", "glyph": "绝", "pos": "手气 · 阶段②", "impl": true, "seg": 1, "stage": 2, "wx": -1079.2, "wy": -333.9},
  {"id": "L2R12", "name": "绝缘成长2", "desc": "空奖概率-3%/级，10级封顶", "cost": 870, "prereq": ["L2R11"], "effect": "空奖概率-3%/级，10级封顶", "branch": "L2", "glyph": "绝", "pos": "手气 · 阶段②", "impl": true, "seg": 1, "stage": 2, "wx": -1155.4, "wy": -354.7},
  {"id": "L2R13", "name": "绝缘成长3", "desc": "空奖概率-3%/级，10级封顶", "cost": 1262, "prereq": ["L2R12"], "effect": "空奖概率-3%/级，10级封顶", "branch": "L2", "glyph": "绝", "pos": "手气 · 阶段②", "impl": true, "seg": 1, "stage": 2, "wx": -1231.8, "wy": -375.0},
  {"id": "L2R14", "name": "绝缘成长4", "desc": "空奖概率-3%/级，10级封顶", "cost": 1829, "prereq": ["L2R13"], "effect": "空奖概率-3%/级，10级封顶", "branch": "L2", "glyph": "绝", "pos": "手气 · 阶段②", "impl": true, "seg": 1, "stage": 2, "wx": -1308.4, "wy": -394.9},
  {"id": "L2R15", "name": "绝缘成长5", "desc": "空奖概率-3%/级，10级封顶", "cost": 2652, "prereq": ["L2R14"], "effect": "空奖概率-3%/级，10级封顶", "branch": "L2", "glyph": "绝", "pos": "手气 · 阶段②", "impl": true, "seg": 1, "stage": 2, "wx": -1385.1, "wy": -414.1},
  {"id": "L2R16", "name": "绝缘成长6", "desc": "空奖概率-3%/级，10级封顶", "cost": 3846, "prereq": ["L2R15"], "effect": "空奖概率-3%/级，10级封顶", "branch": "L2", "glyph": "绝", "pos": "手气 · 阶段②", "impl": true, "seg": 1, "stage": 2, "wx": -1461.9, "wy": -432.9},
  {"id": "L2R17", "name": "绝缘成长7", "desc": "空奖概率-3%/级，10级封顶", "cost": 5576, "prereq": ["L2R16"], "effect": "空奖概率-3%/级，10级封顶", "branch": "L2", "glyph": "绝", "pos": "手气 · 阶段②", "impl": true, "seg": 1, "stage": 2, "wx": -1539.0, "wy": -451.1},
  {"id": "L2R18", "name": "绝缘成长8", "desc": "空奖概率-3%/级，10级封顶", "cost": 8086, "prereq": ["L2R17"], "effect": "空奖概率-3%/级，10级封顶", "branch": "L2", "glyph": "绝", "pos": "手气 · 阶段②", "impl": true, "seg": 1, "stage": 2, "wx": -1616.1, "wy": -468.7},
  {"id": "L2R19", "name": "绝缘成长9", "desc": "空奖概率-3%/级，10级封顶", "cost": 11725, "prereq": ["L2R18"], "effect": "空奖概率-3%/级，10级封顶", "branch": "L2", "glyph": "绝", "pos": "手气 · 阶段②", "impl": true, "seg": 1, "stage": 2, "wx": -1693.5, "wy": -485.7},
  {"id": "L2R20", "name": "绝缘成长10", "desc": "空奖概率-3%/级，10级封顶", "cost": 17001, "prereq": ["L2R19"], "effect": "空奖概率-3%/级，10级封顶", "branch": "L2", "glyph": "绝", "pos": "手气 · 阶段②", "impl": true, "seg": 1, "stage": 2, "wx": -1771.0, "wy": -502.0},
  {"id": "L2R21", "name": "大奖成长1", "desc": "大奖权重+5%/级，10级封顶", "cost": 600, "prereq": ["L2C12", "M20"], "effect": "大奖权重+5%/级，10级封顶", "branch": "L2", "glyph": "大", "pos": "手气 · 阶段③", "impl": true, "seg": 2, "stage": 3, "wx": -1848.6, "wy": -517.7},
  {"id": "L2R22", "name": "大奖成长2", "desc": "大奖权重+5%/级，10级封顶", "cost": 870, "prereq": ["L2R21"], "effect": "大奖权重+5%/级，10级封顶", "branch": "L2", "glyph": "大", "pos": "手气 · 阶段③", "impl": true, "seg": 2, "stage": 3, "wx": -1926.5, "wy": -532.8},
  {"id": "L2R23", "name": "大奖成长3", "desc": "大奖权重+5%/级，10级封顶", "cost": 1262, "prereq": ["L2R22"], "effect": "大奖权重+5%/级，10级封顶", "branch": "L2", "glyph": "大", "pos": "手气 · 阶段③", "impl": true, "seg": 2, "stage": 3, "wx": -2004.5, "wy": -547.1},
  {"id": "L2R24", "name": "大奖成长4", "desc": "大奖权重+5%/级，10级封顶", "cost": 1829, "prereq": ["L2R23"], "effect": "大奖权重+5%/级，10级封顶", "branch": "L2", "glyph": "大", "pos": "手气 · 阶段③", "impl": true, "seg": 2, "stage": 3, "wx": -2082.6, "wy": -560.8},
  {"id": "L2R25", "name": "大奖成长5", "desc": "大奖权重+5%/级，10级封顶", "cost": 2652, "prereq": ["L2R24"], "effect": "大奖权重+5%/级，10级封顶", "branch": "L2", "glyph": "大", "pos": "手气 · 阶段③", "impl": true, "seg": 2, "stage": 3, "wx": -2160.9, "wy": -573.7},
  {"id": "L2R26", "name": "大奖成长6", "desc": "大奖权重+5%/级，10级封顶", "cost": 3846, "prereq": ["L2R25"], "effect": "大奖权重+5%/级，10级封顶", "branch": "L2", "glyph": "大", "pos": "手气 · 阶段③", "impl": true, "seg": 2, "stage": 3, "wx": -2239.4, "wy": -585.9},
  {"id": "L2R27", "name": "大奖成长7", "desc": "大奖权重+5%/级，10级封顶", "cost": 5576, "prereq": ["L2R26"], "effect": "大奖权重+5%/级，10级封顶", "branch": "L2", "glyph": "大", "pos": "手气 · 阶段③", "impl": true, "seg": 2, "stage": 3, "wx": -2318.1, "wy": -597.3},
  {"id": "L2R28", "name": "大奖成长8", "desc": "大奖权重+5%/级，10级封顶", "cost": 8086, "prereq": ["L2R27"], "effect": "大奖权重+5%/级，10级封顶", "branch": "L2", "glyph": "大", "pos": "手气 · 阶段③", "impl": true, "seg": 2, "stage": 3, "wx": -2396.9, "wy": -607.9},
  {"id": "L2R29", "name": "大奖成长9", "desc": "大奖权重+5%/级，10级封顶", "cost": 11725, "prereq": ["L2R28"], "effect": "大奖权重+5%/级，10级封顶", "branch": "L2", "glyph": "大", "pos": "手气 · 阶段③", "impl": true, "seg": 2, "stage": 3, "wx": -2475.9, "wy": -617.8},
  {"id": "L2R30", "name": "大奖成长10", "desc": "大奖权重+5%/级，10级封顶", "cost": 17001, "prereq": ["L2R29"], "effect": "大奖权重+5%/级，10级封顶", "branch": "L2", "glyph": "大", "pos": "手气 · 阶段③", "impl": true, "seg": 2, "stage": 3, "wx": -2555.1, "wy": -626.8},
  {"id": "L2R31", "name": "小奖成长1", "desc": "小奖金额+8%/级，10级封顶", "cost": 600, "prereq": ["L2D12", "M20"], "effect": "小奖金额+8%/级，10级封顶", "branch": "L2", "glyph": "小", "pos": "手气 · 阶段④", "impl": true, "seg": 3, "stage": 4, "wx": -2634.4, "wy": -635.1},
  {"id": "L2R32", "name": "小奖成长2", "desc": "小奖金额+8%/级，10级封顶", "cost": 870, "prereq": ["L2R31"], "effect": "小奖金额+8%/级，10级封顶", "branch": "L2", "glyph": "小", "pos": "手气 · 阶段④", "impl": true, "seg": 3, "stage": 4, "wx": -2713.9, "wy": -642.4},
  {"id": "L2R33", "name": "小奖成长3", "desc": "小奖金额+8%/级，10级封顶", "cost": 1262, "prereq": ["L2R32"], "effect": "小奖金额+8%/级，10级封顶", "branch": "L2", "glyph": "小", "pos": "手气 · 阶段④", "impl": true, "seg": 3, "stage": 4, "wx": -2793.5, "wy": -648.9},
  {"id": "L2R34", "name": "小奖成长4", "desc": "小奖金额+8%/级，10级封顶", "cost": 1829, "prereq": ["L2R33"], "effect": "小奖金额+8%/级，10级封顶", "branch": "L2", "glyph": "小", "pos": "手气 · 阶段④", "impl": true, "seg": 3, "stage": 4, "wx": -2873.3, "wy": -654.5},
  {"id": "L2R35", "name": "小奖成长5", "desc": "小奖金额+8%/级，10级封顶", "cost": 2652, "prereq": ["L2R34"], "effect": "小奖金额+8%/级，10级封顶", "branch": "L2", "glyph": "小", "pos": "手气 · 阶段④", "impl": true, "seg": 3, "stage": 4, "wx": -2953.2, "wy": -659.3},
  {"id": "L2R36", "name": "小奖成长6", "desc": "小奖金额+8%/级，10级封顶", "cost": 3846, "prereq": ["L2R35"], "effect": "小奖金额+8%/级，10级封顶", "branch": "L2", "glyph": "小", "pos": "手气 · 阶段④", "impl": true, "seg": 3, "stage": 4, "wx": -3033.3, "wy": -663.1},
  {"id": "L2R37", "name": "小奖成长7", "desc": "小奖金额+8%/级，10级封顶", "cost": 5576, "prereq": ["L2R36"], "effect": "小奖金额+8%/级，10级封顶", "branch": "L2", "glyph": "小", "pos": "手气 · 阶段④", "impl": true, "seg": 3, "stage": 4, "wx": -3113.5, "wy": -665.9},
  {"id": "L2R38", "name": "小奖成长8", "desc": "小奖金额+8%/级，10级封顶", "cost": 8086, "prereq": ["L2R37"], "effect": "小奖金额+8%/级，10级封顶", "branch": "L2", "glyph": "小", "pos": "手气 · 阶段④", "impl": true, "seg": 3, "stage": 4, "wx": -3193.9, "wy": -667.9},
  {"id": "L2R39", "name": "小奖成长9", "desc": "小奖金额+8%/级，10级封顶", "cost": 11725, "prereq": ["L2R38"], "effect": "小奖金额+8%/级，10级封顶", "branch": "L2", "glyph": "小", "pos": "手气 · 阶段④", "impl": true, "seg": 3, "stage": 4, "wx": -3274.4, "wy": -668.8},
  {"id": "L2R40", "name": "小奖成长10", "desc": "小奖金额+8%/级，10级封顶", "cost": 17001, "prereq": ["L2R39"], "effect": "小奖金额+8%/级，10级封顶", "branch": "L2", "glyph": "小", "pos": "手气 · 阶段④", "impl": true, "seg": 3, "stage": 4, "wx": -3355.0, "wy": -668.8},
  {"id": "R2A01", "name": "铜板叮当", "desc": "兑换额外+2元", "cost": 70, "prereq": ["M30"], "effect": "兑换额外+2元", "branch": "R2", "glyph": "铜", "pos": "聚宝 · 阶段①", "impl": true, "seg": 0, "stage": 1, "wx": -127.2, "wy": 79.5},
  {"id": "R2A02", "name": "卡价稳定", "desc": "卡价通胀-3%", "cost": 140, "prereq": ["R2A01"], "effect": "卡价通胀-3%", "branch": "R2", "glyph": "卡", "pos": "聚宝 · 阶段①", "impl": true, "seg": 0, "stage": 1, "wx": -174.5, "wy": 109.4},
  {"id": "R2A03", "name": "红利", "desc": "兑换额外+3元", "cost": 230, "prereq": ["R2A02"], "effect": "兑换额外+3元", "branch": "R2", "glyph": "红", "pos": "聚宝 · 阶段①", "impl": true, "seg": 0, "stage": 1, "wx": -221.7, "wy": 139.4},
  {"id": "R2A04", "name": "通胀缓和", "desc": "卡价通胀-5%", "cost": 350, "prereq": ["R2A03"], "effect": "卡价通胀-5%", "branch": "R2", "glyph": "通", "pos": "聚宝 · 阶段①", "impl": true, "seg": 0, "stage": 1, "wx": -268.8, "wy": 169.6},
  {"id": "R2A05", "name": "资产微息", "desc": "兑换额外+1%总资产", "cost": 500, "prereq": ["R2A04"], "effect": "兑换额外+1%总资产", "branch": "R2", "glyph": "资", "pos": "聚宝 · 阶段①", "impl": true, "seg": 0, "stage": 1, "wx": -315.8, "wy": 199.9},
  {"id": "R2A06", "name": "通胀抑制", "desc": "卡价通胀-8%", "cost": 680, "prereq": ["R2A05"], "effect": "卡价通胀-8%", "branch": "R2", "glyph": "通", "pos": "聚宝 · 阶段①", "impl": true, "seg": 0, "stage": 1, "wx": -362.7, "wy": 230.4},
  {"id": "R2A07", "name": "兑换加成", "desc": "兑换额外+2%总资产", "cost": 900, "prereq": ["R2A06"], "effect": "兑换额外+2%总资产", "branch": "R2", "glyph": "兑", "pos": "聚宝 · 阶段①", "impl": true, "seg": 0, "stage": 1, "wx": -409.5, "wy": 261.0},
  {"id": "R2A08", "name": "卡价冻结", "desc": "卡价不再上涨", "cost": 1200, "prereq": ["R2A07"], "effect": "卡价不再上涨", "branch": "R2", "glyph": "卡", "pos": "聚宝 · 阶段①", "impl": false, "seg": 0, "stage": 1, "wx": -456.2, "wy": 291.7},
  {"id": "R2A09", "name": "被动萌芽", "desc": "被动收益+3%", "cost": 1550, "prereq": ["R2A08"], "effect": "被动收益+3%", "branch": "R2", "glyph": "被", "pos": "聚宝 · 阶段①", "impl": true, "seg": 0, "stage": 1, "wx": -502.9, "wy": 322.6},
  {"id": "R2A10", "name": "通胀归零", "desc": "卡价通胀-10%", "cost": 1950, "prereq": ["R2A09"], "effect": "卡价通胀-10%", "branch": "R2", "glyph": "通", "pos": "聚宝 · 阶段①", "impl": true, "seg": 0, "stage": 1, "wx": -549.4, "wy": 353.6},
  {"id": "R2A11", "name": "兑换红利", "desc": "兑换额外+3%总资产", "cost": 2400, "prereq": ["R2A10"], "effect": "兑换额外+3%总资产", "branch": "R2", "glyph": "兑", "pos": "聚宝 · 阶段②", "impl": true, "seg": 1, "stage": 2, "wx": -595.9, "wy": 384.7},
  {"id": "R2A12", "name": "聚宝初成", "desc": "兑换+3%总资产 通胀-8%", "cost": 2900, "prereq": ["R2A11"], "effect": "兑换+3%总资产 通胀-8%", "branch": "R2", "glyph": "聚", "pos": "聚宝 · 阶段②", "impl": false, "seg": 1, "stage": 2, "wx": -642.3, "wy": 416.0},
  {"id": "R2B01", "name": "资产微息Ⅱ", "desc": "兑换额外+3%总资产", "cost": 4000, "prereq": ["M50", "R2A12"], "effect": "兑换额外+3%总资产", "branch": "R2", "glyph": "资", "pos": "聚宝 · 阶段①", "impl": true, "seg": 0, "stage": 1, "wx": -688.6, "wy": 447.5},
  {"id": "R2B02", "name": "通胀压制", "desc": "卡价通胀-10%", "cost": 5500, "prereq": ["R2B01"], "effect": "卡价通胀-10%", "branch": "R2", "glyph": "通", "pos": "聚宝 · 阶段①", "impl": true, "seg": 0, "stage": 1, "wx": -734.8, "wy": 479.0},
  {"id": "R2B03", "name": "兑换红利Ⅱ", "desc": "兑换额外+5%总资产", "cost": 7200, "prereq": ["R2B02"], "effect": "兑换额外+5%总资产", "branch": "R2", "glyph": "兑", "pos": "聚宝 · 阶段①", "impl": true, "seg": 0, "stage": 1, "wx": -780.9, "wy": 510.7},
  {"id": "R2B04", "name": "通胀封锁", "desc": "卡价通胀-12%", "cost": 9200, "prereq": ["R2B03"], "effect": "卡价通胀-12%", "branch": "R2", "glyph": "通", "pos": "聚宝 · 阶段①", "impl": true, "seg": 0, "stage": 1, "wx": -826.9, "wy": 542.6},
  {"id": "R2B05", "name": "资产微息Ⅲ", "desc": "兑换额外+8%总资产", "cost": 11800, "prereq": ["R2B04"], "effect": "兑换额外+8%总资产", "branch": "R2", "glyph": "资", "pos": "聚宝 · 阶段①", "impl": true, "seg": 0, "stage": 1, "wx": -872.8, "wy": 574.5},
  {"id": "R2B06", "name": "通胀禁区", "desc": "卡价不再上涨", "cost": 14800, "prereq": ["R2B05"], "effect": "卡价不再上涨", "branch": "R2", "glyph": "通", "pos": "聚宝 · 阶段①", "impl": false, "seg": 0, "stage": 1, "wx": -918.6, "wy": 606.6},
  {"id": "R2B07", "name": "兑换红利Ⅲ", "desc": "兑换额外+10%总资产", "cost": 18300, "prereq": ["R2B06"], "effect": "兑换额外+10%总资产", "branch": "R2", "glyph": "兑", "pos": "聚宝 · 阶段①", "impl": true, "seg": 0, "stage": 1, "wx": -964.3, "wy": 638.9},
  {"id": "R2B08", "name": "通胀绝境", "desc": "卡价开始下降", "cost": 22300, "prereq": ["R2B07"], "effect": "卡价开始下降", "branch": "R2", "glyph": "通", "pos": "聚宝 · 阶段①", "impl": true, "seg": 0, "stage": 1, "wx": -1010.0, "wy": 671.3},
  {"id": "R2B09", "name": "被动生长", "desc": "被动收益+5%", "cost": 27000, "prereq": ["R2B08"], "effect": "被动收益+5%", "branch": "R2", "glyph": "被", "pos": "聚宝 · 阶段①", "impl": true, "seg": 0, "stage": 1, "wx": -1055.5, "wy": 703.8},
  {"id": "R2B10", "name": "卡价下跌", "desc": "卡价通胀-15%", "cost": 32500, "prereq": ["R2B09"], "effect": "卡价通胀-15%", "branch": "R2", "glyph": "卡", "pos": "聚宝 · 阶段①", "impl": true, "seg": 0, "stage": 1, "wx": -1101.0, "wy": 736.5},
  {"id": "R2B11", "name": "兑换红利Ⅳ", "desc": "兑换额外+15%总资产", "cost": 38800, "prereq": ["R2B10"], "effect": "兑换额外+15%总资产", "branch": "R2", "glyph": "兑", "pos": "聚宝 · 阶段②", "impl": true, "seg": 1, "stage": 2, "wx": -1146.3, "wy": 769.3},
  {"id": "R2B12", "name": "聚宝精进", "desc": "兑换+15%总资产 通胀归零", "cost": 46000, "prereq": ["R2B11"], "effect": "兑换+15%总资产 通胀归零", "branch": "R2", "glyph": "聚", "pos": "聚宝 · 阶段②", "impl": false, "seg": 1, "stage": 2, "wx": -1191.6, "wy": 802.2},
  {"id": "R2C01", "name": "资产利息", "desc": "兑换额外+10%总资产", "cost": 56000, "prereq": ["M60", "R2B12"], "effect": "兑换额外+10%总资产", "branch": "R2", "glyph": "资", "pos": "聚宝 · 阶段①", "impl": true, "seg": 0, "stage": 1, "wx": -1236.7, "wy": 835.3},
  {"id": "R2C02", "name": "福气产出", "desc": "每次兑换额外掉1福气", "cost": 66000, "prereq": ["R2C01"], "effect": "每次兑换额外掉1福气", "branch": "R2", "glyph": "福", "pos": "聚宝 · 阶段①", "impl": false, "seg": 0, "stage": 1, "wx": -1281.8, "wy": 868.5},
  {"id": "R2C03", "name": "兑换红利Ⅴ", "desc": "兑换额外+15%总资产", "cost": 78000, "prereq": ["R2C02"], "effect": "兑换额外+15%总资产", "branch": "R2", "glyph": "兑", "pos": "聚宝 · 阶段①", "impl": true, "seg": 0, "stage": 1, "wx": -1326.8, "wy": 901.8},
  {"id": "R2C04", "name": "福气兑换", "desc": "福气按1:5元兑换", "cost": 92000, "prereq": ["R2C03"], "effect": "福气按1:5元兑换", "branch": "R2", "glyph": "福", "pos": "聚宝 · 阶段①", "impl": true, "seg": 0, "stage": 1, "wx": -1371.7, "wy": 935.3},
  {"id": "R2C05", "name": "资产利息Ⅱ", "desc": "兑换额外+20%总资产", "cost": 108000, "prereq": ["R2C04"], "effect": "兑换额外+20%总资产", "branch": "R2", "glyph": "资", "pos": "聚宝 · 阶段①", "impl": true, "seg": 0, "stage": 1, "wx": -1416.4, "wy": 968.9},
  {"id": "R2C06", "name": "免费补给", "desc": "每10次兑换送1张免费卡", "cost": 126000, "prereq": ["R2C05"], "effect": "每10次兑换送1张免费卡", "branch": "R2", "glyph": "免", "pos": "聚宝 · 阶段①", "impl": true, "seg": 0, "stage": 1, "wx": -1461.1, "wy": 1002.6},
  {"id": "R2C07", "name": "兑换红利Ⅵ", "desc": "兑换额外+25%总资产", "cost": 146000, "prereq": ["R2C06"], "effect": "兑换额外+25%总资产", "branch": "R2", "glyph": "兑", "pos": "聚宝 · 阶段①", "impl": true, "seg": 0, "stage": 1, "wx": -1505.7, "wy": 1036.5},
  {"id": "R2C08", "name": "福气增值", "desc": "福气兑换1:10", "cost": 169000, "prereq": ["R2C07"], "effect": "福气兑换1:10", "branch": "R2", "glyph": "福", "pos": "聚宝 · 阶段①", "impl": true, "seg": 0, "stage": 1, "wx": -1550.2, "wy": 1070.5},
  {"id": "R2C09", "name": "资产利息Ⅲ", "desc": "兑换额外+30%总资产", "cost": 195000, "prereq": ["R2C08"], "effect": "兑换额外+30%总资产", "branch": "R2", "glyph": "资", "pos": "聚宝 · 阶段①", "impl": true, "seg": 0, "stage": 1, "wx": -1594.6, "wy": 1104.6},
  {"id": "R2C10", "name": "大奖预兆", "desc": "每5次兑换大奖概率+10%", "cost": 224000, "prereq": ["R2C09"], "effect": "每5次兑换大奖概率+10%", "branch": "R2", "glyph": "大", "pos": "聚宝 · 阶段①", "impl": true, "seg": 0, "stage": 1, "wx": -1638.9, "wy": 1138.9},
  {"id": "R2C11", "name": "兑换红利Ⅶ", "desc": "兑换额外+35%总资产", "cost": 257000, "prereq": ["R2C10"], "effect": "兑换额外+35%总资产", "branch": "R2", "glyph": "兑", "pos": "聚宝 · 阶段②", "impl": true, "seg": 1, "stage": 2, "wx": -1683.1, "wy": 1173.3},
  {"id": "R2C12", "name": "聚宝大成", "desc": "兑换+30%总资产 福气×2", "cost": 295000, "prereq": ["R2C11"], "effect": "兑换+30%总资产 福气×2", "branch": "R2", "glyph": "聚", "pos": "聚宝 · 阶段②", "impl": false, "seg": 1, "stage": 2, "wx": -1727.2, "wy": 1207.9},
  {"id": "R2D01", "name": "资产利息Ⅳ", "desc": "兑换额外+20%总资产", "cost": 340000, "prereq": ["M60", "R2C12"], "effect": "兑换额外+20%总资产", "branch": "R2", "glyph": "资", "pos": "聚宝 · 阶段①", "impl": true, "seg": 0, "stage": 1, "wx": -1771.2, "wy": 1242.5},
  {"id": "R2D02", "name": "福气丰收", "desc": "福气兑换1:20", "cost": 395000, "prereq": ["R2D01"], "effect": "福气兑换1:20", "branch": "R2", "glyph": "福", "pos": "聚宝 · 阶段①", "impl": true, "seg": 0, "stage": 1, "wx": -1815.1, "wy": 1277.3},
  {"id": "R2D03", "name": "兑换红利Ⅷ", "desc": "兑换额外+25%总资产", "cost": 455000, "prereq": ["R2D02"], "effect": "兑换额外+25%总资产", "branch": "R2", "glyph": "兑", "pos": "聚宝 · 阶段①", "impl": true, "seg": 0, "stage": 1, "wx": -1858.9, "wy": 1312.3},
  {"id": "R2D04", "name": "双倍兑换", "desc": "兑换有10%概率双倍", "cost": 520000, "prereq": ["R2D03"], "effect": "兑换有10%概率双倍", "branch": "R2", "glyph": "双", "pos": "聚宝 · 阶段①", "impl": false, "seg": 0, "stage": 1, "wx": -1902.6, "wy": 1347.4},
  {"id": "R2D05", "name": "资产利息Ⅴ", "desc": "兑换额外+30%总资产", "cost": 595000, "prereq": ["R2D04"], "effect": "兑换额外+30%总资产", "branch": "R2", "glyph": "资", "pos": "聚宝 · 阶段①", "impl": true, "seg": 0, "stage": 1, "wx": -1946.2, "wy": 1382.6},
  {"id": "R2D06", "name": "福气满仓", "desc": "福气兑换1:50", "cost": 675000, "prereq": ["R2D05"], "effect": "福气兑换1:50", "branch": "R2", "glyph": "福", "pos": "聚宝 · 阶段①", "impl": true, "seg": 0, "stage": 1, "wx": -1989.7, "wy": 1417.9},
  {"id": "R2D07", "name": "兑换红利Ⅸ", "desc": "兑换额外+35%总资产", "cost": 760000, "prereq": ["R2D06"], "effect": "兑换额外+35%总资产", "branch": "R2", "glyph": "兑", "pos": "聚宝 · 阶段①", "impl": true, "seg": 0, "stage": 1, "wx": -2033.1, "wy": 1453.4},
  {"id": "R2D08", "name": "双倍升级", "desc": "双倍兑换概率+20%", "cost": 850000, "prereq": ["R2D07"], "effect": "双倍兑换概率+20%", "branch": "R2", "glyph": "双", "pos": "聚宝 · 阶段①", "impl": true, "seg": 0, "stage": 1, "wx": -2076.4, "wy": 1489.0},
  {"id": "R2D09", "name": "资产利息Ⅵ", "desc": "兑换额外+40%总资产", "cost": 950000, "prereq": ["R2D08"], "effect": "兑换额外+40%总资产", "branch": "R2", "glyph": "资", "pos": "聚宝 · 阶段①", "impl": true, "seg": 0, "stage": 1, "wx": -2119.6, "wy": 1524.7},
  {"id": "R2D10", "name": "福气金山", "desc": "福气兑换1:100", "cost": 1060000, "prereq": ["R2D09"], "effect": "福气兑换1:100", "branch": "R2", "glyph": "福", "pos": "聚宝 · 阶段①", "impl": true, "seg": 0, "stage": 1, "wx": -2162.7, "wy": 1560.6},
  {"id": "R2D11", "name": "兑换红利Ⅹ", "desc": "兑换额外+50%总资产", "cost": 1180000, "prereq": ["R2D10"], "effect": "兑换额外+50%总资产", "branch": "R2", "glyph": "兑", "pos": "聚宝 · 阶段②", "impl": true, "seg": 1, "stage": 2, "wx": -2205.7, "wy": 1596.6},
  {"id": "R2D12", "name": "聚宝巅峰", "desc": "兑换+50%总资产 双倍+25%", "cost": 1310000, "prereq": ["R2D11"], "effect": "兑换+50%总资产 双倍+25%", "branch": "R2", "glyph": "聚", "pos": "聚宝 · 阶段②", "impl": false, "seg": 1, "stage": 2, "wx": -2248.6, "wy": 1632.7},
  {"id": "R2E01", "name": "资产利息Ⅶ", "desc": "兑换额外+30%总资产", "cost": 1450000, "prereq": ["M60", "R2D12"], "effect": "兑换额外+30%总资产", "branch": "R2", "glyph": "资", "pos": "聚宝 · 阶段①", "impl": true, "seg": 0, "stage": 1, "wx": -2291.4, "wy": 1668.9},
  {"id": "R2E02", "name": "福气泉涌", "desc": "福气兑换1:200", "cost": 1600000, "prereq": ["R2E01"], "effect": "福气兑换1:200", "branch": "R2", "glyph": "福", "pos": "聚宝 · 阶段①", "impl": true, "seg": 0, "stage": 1, "wx": -2334.1, "wy": 1705.3},
  {"id": "R2E03", "name": "免费补给Ⅱ", "desc": "兑换15%概率送免费卡", "cost": 1760000, "prereq": ["R2E02"], "effect": "兑换15%概率送免费卡", "branch": "R2", "glyph": "免", "pos": "聚宝 · 阶段①", "impl": true, "seg": 0, "stage": 1, "wx": -2376.7, "wy": 1741.8},
  {"id": "R2E04", "name": "资产利息Ⅷ", "desc": "兑换额外+40%总资产", "cost": 1930000, "prereq": ["R2E03"], "effect": "兑换额外+40%总资产", "branch": "R2", "glyph": "资", "pos": "聚宝 · 阶段①", "impl": true, "seg": 0, "stage": 1, "wx": -2419.2, "wy": 1778.5},
  {"id": "R2E05", "name": "双倍精通", "desc": "双倍兑换概率+30%", "cost": 2110000, "prereq": ["R2E04"], "effect": "双倍兑换概率+30%", "branch": "R2", "glyph": "双", "pos": "聚宝 · 阶段①", "impl": true, "seg": 0, "stage": 1, "wx": -2461.5, "wy": 1815.2},
  {"id": "R2E06", "name": "福气成河", "desc": "福气兑换1:500", "cost": 2300000, "prereq": ["R2E05"], "effect": "福气兑换1:500", "branch": "R2", "glyph": "福", "pos": "聚宝 · 阶段①", "impl": true, "seg": 0, "stage": 1, "wx": -2503.8, "wy": 1852.1},
  {"id": "R2E07", "name": "兑换红利Ⅺ", "desc": "兑换额外+50%总资产", "cost": 2500000, "prereq": ["R2E06"], "effect": "兑换额外+50%总资产", "branch": "R2", "glyph": "兑", "pos": "聚宝 · 阶段①", "impl": true, "seg": 0, "stage": 1, "wx": -2546.0, "wy": 1889.2},
  {"id": "R2E08", "name": "大奖共鸣", "desc": "每次兑换大奖权重+30%", "cost": 2720000, "prereq": ["R2E07"], "effect": "每次兑换大奖权重+30%", "branch": "R2", "glyph": "大", "pos": "聚宝 · 阶段①", "impl": true, "seg": 0, "stage": 1, "wx": -2588.1, "wy": 1926.3},
  {"id": "R2E09", "name": "资产利息Ⅸ", "desc": "兑换额外+60%总资产", "cost": 2950000, "prereq": ["R2E08"], "effect": "兑换额外+60%总资产", "branch": "R2", "glyph": "资", "pos": "聚宝 · 阶段①", "impl": true, "seg": 0, "stage": 1, "wx": -2630.0, "wy": 1963.6},
  {"id": "R2E10", "name": "福气通天", "desc": "福气兑换1:1000", "cost": 3200000, "prereq": ["R2E09"], "effect": "福气兑换1:1000", "branch": "R2", "glyph": "福", "pos": "聚宝 · 阶段①", "impl": true, "seg": 0, "stage": 1, "wx": -2671.9, "wy": 2001.0},
  {"id": "R2E11", "name": "聚宝之神", "desc": "所有兑换效果×1.5", "cost": 3500000, "prereq": ["R2E10"], "effect": "所有兑换效果×1.5", "branch": "R2", "glyph": "聚", "pos": "聚宝 · 阶段②", "impl": true, "seg": 1, "stage": 2, "wx": -2713.6, "wy": 2038.6},
  {"id": "R2E12", "name": "万金归宗", "desc": "兑换+100%总资产 双倍50% 福气1:2000", "cost": 4000000, "prereq": ["R2E11"], "effect": "兑换+100%总资产 双倍50% 福气1:2000", "branch": "R2", "glyph": "万", "pos": "聚宝 · 阶段②", "impl": false, "seg": 1, "stage": 2, "wx": -2755.3, "wy": 2076.3},
  {"id": "R2P01", "name": "铜板", "desc": "兑换额外+1元", "cost": 300, "prereq": ["R2A01"], "effect": "兑换额外+1元", "branch": "R2", "glyph": "铜", "pos": "聚宝 · 阶段①", "impl": true, "seg": 0, "stage": 1, "wx": -350.8, "wy": 60.6},
  {"id": "R2P02", "name": "通胀微缓", "desc": "卡价通胀-2%", "cost": 700, "prereq": ["R2A02"], "effect": "卡价通胀-2%", "branch": "R2", "glyph": "通", "pos": "聚宝 · 阶段①", "impl": true, "seg": 0, "stage": 1, "wx": -580.1, "wy": 96.0},
  {"id": "R2P03", "name": "红利微光", "desc": "兑换额外+1%总资产", "cost": 2200, "prereq": ["R2A03"], "effect": "兑换额外+1%总资产", "branch": "R2", "glyph": "红", "pos": "聚宝 · 阶段①", "impl": true, "seg": 0, "stage": 1, "wx": -809.9, "wy": 128.3},
  {"id": "R2P04", "name": "通胀微压", "desc": "卡价通胀-3%", "cost": 6000, "prereq": ["R2A04"], "effect": "卡价通胀-3%", "branch": "R2", "glyph": "通", "pos": "聚宝 · 阶段②", "impl": true, "seg": 1, "stage": 2, "wx": -1040.2, "wy": 157.3},
  {"id": "R2P05", "name": "被动微光", "desc": "被动收益+2%", "cost": 15000, "prereq": ["R2A05"], "effect": "被动收益+2%", "branch": "R2", "glyph": "被", "pos": "聚宝 · 阶段②", "impl": true, "seg": 1, "stage": 2, "wx": -1270.9, "wy": 183.1},
  {"id": "R2P06", "name": "福气微光", "desc": "兑换额外掉0.5福气", "cost": 36000, "prereq": ["R2A06"], "effect": "兑换额外掉0.5福气", "branch": "R2", "glyph": "福", "pos": "聚宝 · 阶段②", "impl": false, "seg": 1, "stage": 2, "wx": -1502.0, "wy": 205.7},
  {"id": "R2P07", "name": "兑换微增", "desc": "兑换额外+5%总资产", "cost": 78000, "prereq": ["R2A07"], "effect": "兑换额外+5%总资产", "branch": "R2", "glyph": "兑", "pos": "聚宝 · 阶段③", "impl": true, "seg": 2, "stage": 3, "wx": -1733.4, "wy": 225.1},
  {"id": "R2P08", "name": "福气储蓄", "desc": "福气上限+", "cost": 145000, "prereq": ["R2A08"], "effect": "福气上限+", "branch": "R2", "glyph": "福", "pos": "聚宝 · 阶段③", "impl": false, "seg": 2, "stage": 3, "wx": -1965.2, "wy": 241.3},
  {"id": "R2P09", "name": "双倍微光", "desc": "双倍概率+5%", "cost": 250000, "prereq": ["R2A09"], "effect": "双倍概率+5%", "branch": "R2", "glyph": "双", "pos": "聚宝 · 阶段③", "impl": false, "seg": 2, "stage": 3, "wx": -2197.3, "wy": 254.2},
  {"id": "R2P10", "name": "资产余韵", "desc": "兑换额外+10%总资产", "cost": 430000, "prereq": ["R2A10"], "effect": "兑换额外+10%总资产", "branch": "R2", "glyph": "资", "pos": "聚宝 · 阶段④", "impl": true, "seg": 3, "stage": 4, "wx": -2429.7, "wy": 264.0},
  {"id": "R2P11", "name": "福气余韵", "desc": "福气兑换+20%", "cost": 700000, "prereq": ["R2A11"], "effect": "福气兑换+20%", "branch": "R2", "glyph": "福", "pos": "聚宝 · 阶段④", "impl": false, "seg": 3, "stage": 4, "wx": -2662.3, "wy": 270.4},
  {"id": "R2P12", "name": "聚宝之极", "desc": "所有兑换效果+10%", "cost": 1100000, "prereq": ["R2A12"], "effect": "所有兑换效果+10%", "branch": "R2", "glyph": "聚", "pos": "聚宝 · 阶段④", "impl": false, "seg": 3, "stage": 4, "wx": -2895.1, "wy": 273.7},
  {"id": "R2R01", "name": "被动成长1", "desc": "被动收益+5%/级，10级封顶", "cost": 600, "prereq": ["R2A12", "M30"], "effect": "被动收益+5%/级，10级封顶", "branch": "R2", "glyph": "被", "pos": "聚宝 · 阶段①", "impl": true, "seg": 0, "stage": 1, "wx": -235.8, "wy": 244.2},
  {"id": "R2R02", "name": "被动成长2", "desc": "被动收益+5%/级，10级封顶", "cost": 870, "prereq": ["R2R01"], "effect": "被动收益+5%/级，10级封顶", "branch": "R2", "glyph": "被", "pos": "聚宝 · 阶段①", "impl": true, "seg": 0, "stage": 1, "wx": -290.5, "wy": 301.2},
  {"id": "R2R03", "name": "被动成长3", "desc": "被动收益+5%/级，10级封顶", "cost": 1262, "prereq": ["R2R02"], "effect": "被动收益+5%/级，10级封顶", "branch": "R2", "glyph": "被", "pos": "聚宝 · 阶段①", "impl": true, "seg": 0, "stage": 1, "wx": -345.1, "wy": 358.4},
  {"id": "R2R04", "name": "被动成长4", "desc": "被动收益+5%/级，10级封顶", "cost": 1829, "prereq": ["R2R03"], "effect": "被动收益+5%/级，10级封顶", "branch": "R2", "glyph": "被", "pos": "聚宝 · 阶段①", "impl": true, "seg": 0, "stage": 1, "wx": -399.5, "wy": 415.7},
  {"id": "R2R05", "name": "被动成长5", "desc": "被动收益+5%/级，10级封顶", "cost": 2652, "prereq": ["R2R04"], "effect": "被动收益+5%/级，10级封顶", "branch": "R2", "glyph": "被", "pos": "聚宝 · 阶段①", "impl": true, "seg": 0, "stage": 1, "wx": -453.7, "wy": 473.2},
  {"id": "R2R06", "name": "被动成长6", "desc": "被动收益+5%/级，10级封顶", "cost": 3846, "prereq": ["R2R05"], "effect": "被动收益+5%/级，10级封顶", "branch": "R2", "glyph": "被", "pos": "聚宝 · 阶段①", "impl": true, "seg": 0, "stage": 1, "wx": -507.6, "wy": 531.0},
  {"id": "R2R07", "name": "被动成长7", "desc": "被动收益+5%/级，10级封顶", "cost": 5576, "prereq": ["R2R06"], "effect": "被动收益+5%/级，10级封顶", "branch": "R2", "glyph": "被", "pos": "聚宝 · 阶段①", "impl": true, "seg": 0, "stage": 1, "wx": -561.3, "wy": 588.9},
  {"id": "R2R08", "name": "被动成长8", "desc": "被动收益+5%/级，10级封顶", "cost": 8086, "prereq": ["R2R07"], "effect": "被动收益+5%/级，10级封顶", "branch": "R2", "glyph": "被", "pos": "聚宝 · 阶段①", "impl": true, "seg": 0, "stage": 1, "wx": -614.7, "wy": 647.2},
  {"id": "R2R09", "name": "被动成长9", "desc": "被动收益+5%/级，10级封顶", "cost": 11725, "prereq": ["R2R08"], "effect": "被动收益+5%/级，10级封顶", "branch": "R2", "glyph": "被", "pos": "聚宝 · 阶段①", "impl": true, "seg": 0, "stage": 1, "wx": -667.9, "wy": 705.7},
  {"id": "R2R10", "name": "被动成长10", "desc": "被动收益+5%/级，10级封顶", "cost": 17001, "prereq": ["R2R09"], "effect": "被动收益+5%/级，10级封顶", "branch": "R2", "glyph": "被", "pos": "聚宝 · 阶段①", "impl": true, "seg": 0, "stage": 1, "wx": -720.7, "wy": 764.5},
  {"id": "R2R11", "name": "福气成长1", "desc": "福气兑换比例+20%/级，10级封顶", "cost": 600, "prereq": ["R2B12", "M30"], "effect": "福气兑换比例+20%/级，10级封顶", "branch": "R2", "glyph": "福", "pos": "聚宝 · 阶段②", "impl": false, "seg": 1, "stage": 2, "wx": -773.2, "wy": 823.6},
  {"id": "R2R12", "name": "福气成长2", "desc": "福气兑换比例+20%/级，10级封顶", "cost": 870, "prereq": ["R2R11"], "effect": "福气兑换比例+20%/级，10级封顶", "branch": "R2", "glyph": "福", "pos": "聚宝 · 阶段②", "impl": false, "seg": 1, "stage": 2, "wx": -825.3, "wy": 883.0},
  {"id": "R2R13", "name": "福气成长3", "desc": "福气兑换比例+20%/级，10级封顶", "cost": 1262, "prereq": ["R2R12"], "effect": "福气兑换比例+20%/级，10级封顶", "branch": "R2", "glyph": "福", "pos": "聚宝 · 阶段②", "impl": false, "seg": 1, "stage": 2, "wx": -877.1, "wy": 942.8},
  {"id": "R2R14", "name": "福气成长4", "desc": "福气兑换比例+20%/级，10级封顶", "cost": 1829, "prereq": ["R2R13"], "effect": "福气兑换比例+20%/级，10级封顶", "branch": "R2", "glyph": "福", "pos": "聚宝 · 阶段②", "impl": false, "seg": 1, "stage": 2, "wx": -928.4, "wy": 1002.9},
  {"id": "R2R15", "name": "福气成长5", "desc": "福气兑换比例+20%/级，10级封顶", "cost": 2652, "prereq": ["R2R14"], "effect": "福气兑换比例+20%/级，10级封顶", "branch": "R2", "glyph": "福", "pos": "聚宝 · 阶段②", "impl": false, "seg": 1, "stage": 2, "wx": -979.4, "wy": 1063.4},
  {"id": "R2R16", "name": "福气成长6", "desc": "福气兑换比例+20%/级，10级封顶", "cost": 3846, "prereq": ["R2R15"], "effect": "福气兑换比例+20%/级，10级封顶", "branch": "R2", "glyph": "福", "pos": "聚宝 · 阶段②", "impl": false, "seg": 1, "stage": 2, "wx": -1030.0, "wy": 1124.2},
  {"id": "R2R17", "name": "福气成长7", "desc": "福气兑换比例+20%/级，10级封顶", "cost": 5576, "prereq": ["R2R16"], "effect": "福气兑换比例+20%/级，10级封顶", "branch": "R2", "glyph": "福", "pos": "聚宝 · 阶段②", "impl": false, "seg": 1, "stage": 2, "wx": -1080.1, "wy": 1185.5},
  {"id": "R2R18", "name": "福气成长8", "desc": "福气兑换比例+20%/级，10级封顶", "cost": 8086, "prereq": ["R2R17"], "effect": "福气兑换比例+20%/级，10级封顶", "branch": "R2", "glyph": "福", "pos": "聚宝 · 阶段②", "impl": false, "seg": 1, "stage": 2, "wx": -1129.7, "wy": 1247.1},
  {"id": "R2R19", "name": "福气成长9", "desc": "福气兑换比例+20%/级，10级封顶", "cost": 11725, "prereq": ["R2R18"], "effect": "福气兑换比例+20%/级，10级封顶", "branch": "R2", "glyph": "福", "pos": "聚宝 · 阶段②", "impl": false, "seg": 1, "stage": 2, "wx": -1178.9, "wy": 1309.2},
  {"id": "R2R20", "name": "福气成长10", "desc": "福气兑换比例+20%/级，10级封顶", "cost": 17001, "prereq": ["R2R19"], "effect": "福气兑换比例+20%/级，10级封顶", "branch": "R2", "glyph": "福", "pos": "聚宝 · 阶段②", "impl": false, "seg": 1, "stage": 2, "wx": -1227.5, "wy": 1371.7},
  {"id": "R2R21", "name": "双倍成长1", "desc": "双倍兑换概率+5%/级，10级封顶", "cost": 600, "prereq": ["R2C12", "M30"], "effect": "双倍兑换概率+5%/级，10级封顶", "branch": "R2", "glyph": "双", "pos": "聚宝 · 阶段③", "impl": true, "seg": 2, "stage": 3, "wx": -1275.7, "wy": 1434.6},
  {"id": "R2R22", "name": "双倍成长2", "desc": "双倍兑换概率+5%/级，10级封顶", "cost": 870, "prereq": ["R2R21"], "effect": "双倍兑换概率+5%/级，10级封顶", "branch": "R2", "glyph": "双", "pos": "聚宝 · 阶段③", "impl": true, "seg": 2, "stage": 3, "wx": -1323.3, "wy": 1497.9},
  {"id": "R2R23", "name": "双倍成长3", "desc": "双倍兑换概率+5%/级，10级封顶", "cost": 1262, "prereq": ["R2R22"], "effect": "双倍兑换概率+5%/级，10级封顶", "branch": "R2", "glyph": "双", "pos": "聚宝 · 阶段③", "impl": true, "seg": 2, "stage": 3, "wx": -1370.4, "wy": 1561.8},
  {"id": "R2R24", "name": "双倍成长4", "desc": "双倍兑换概率+5%/级，10级封顶", "cost": 1829, "prereq": ["R2R23"], "effect": "双倍兑换概率+5%/级，10级封顶", "branch": "R2", "glyph": "双", "pos": "聚宝 · 阶段③", "impl": true, "seg": 2, "stage": 3, "wx": -1417.0, "wy": 1626.0},
  {"id": "R2R25", "name": "双倍成长5", "desc": "双倍兑换概率+5%/级，10级封顶", "cost": 2652, "prereq": ["R2R24"], "effect": "双倍兑换概率+5%/级，10级封顶", "branch": "R2", "glyph": "双", "pos": "聚宝 · 阶段③", "impl": true, "seg": 2, "stage": 3, "wx": -1462.9, "wy": 1690.8},
  {"id": "R2R26", "name": "双倍成长6", "desc": "双倍兑换概率+5%/级，10级封顶", "cost": 3846, "prereq": ["R2R25"], "effect": "双倍兑换概率+5%/级，10级封顶", "branch": "R2", "glyph": "双", "pos": "聚宝 · 阶段③", "impl": true, "seg": 2, "stage": 3, "wx": -1508.3, "wy": 1756.0},
  {"id": "R2R27", "name": "双倍成长7", "desc": "双倍兑换概率+5%/级，10级封顶", "cost": 5576, "prereq": ["R2R26"], "effect": "双倍兑换概率+5%/级，10级封顶", "branch": "R2", "glyph": "双", "pos": "聚宝 · 阶段③", "impl": true, "seg": 2, "stage": 3, "wx": -1553.0, "wy": 1821.7},
  {"id": "R2R28", "name": "双倍成长8", "desc": "双倍兑换概率+5%/级，10级封顶", "cost": 8086, "prereq": ["R2R27"], "effect": "双倍兑换概率+5%/级，10级封顶", "branch": "R2", "glyph": "双", "pos": "聚宝 · 阶段③", "impl": true, "seg": 2, "stage": 3, "wx": -1597.2, "wy": 1887.9},
  {"id": "R2R29", "name": "双倍成长9", "desc": "双倍兑换概率+5%/级，10级封顶", "cost": 11725, "prereq": ["R2R28"], "effect": "双倍兑换概率+5%/级，10级封顶", "branch": "R2", "glyph": "双", "pos": "聚宝 · 阶段③", "impl": true, "seg": 2, "stage": 3, "wx": -1640.7, "wy": 1954.5},
  {"id": "R2R30", "name": "双倍成长10", "desc": "双倍兑换概率+5%/级，10级封顶", "cost": 17001, "prereq": ["R2R29"], "effect": "双倍兑换概率+5%/级，10级封顶", "branch": "R2", "glyph": "双", "pos": "聚宝 · 阶段③", "impl": true, "seg": 2, "stage": 3, "wx": -1683.5, "wy": 2021.7},
  {"id": "R2R31", "name": "资产成长1", "desc": "兑换额外+5%总资产/级，10级封顶", "cost": 600, "prereq": ["R2D12", "M30"], "effect": "兑换额外+5%总资产/级，10级封顶", "branch": "R2", "glyph": "资", "pos": "聚宝 · 阶段④", "impl": true, "seg": 3, "stage": 4, "wx": -1725.6, "wy": 2089.4},
  {"id": "R2R32", "name": "资产成长2", "desc": "兑换额外+5%总资产/级，10级封顶", "cost": 870, "prereq": ["R2R31"], "effect": "兑换额外+5%总资产/级，10级封顶", "branch": "R2", "glyph": "资", "pos": "聚宝 · 阶段④", "impl": true, "seg": 3, "stage": 4, "wx": -1767.1, "wy": 2157.6},
  {"id": "R2R33", "name": "资产成长3", "desc": "兑换额外+5%总资产/级，10级封顶", "cost": 1262, "prereq": ["R2R32"], "effect": "兑换额外+5%总资产/级，10级封顶", "branch": "R2", "glyph": "资", "pos": "聚宝 · 阶段④", "impl": true, "seg": 3, "stage": 4, "wx": -1807.8, "wy": 2226.3},
  {"id": "R2R34", "name": "资产成长4", "desc": "兑换额外+5%总资产/级，10级封顶", "cost": 1829, "prereq": ["R2R33"], "effect": "兑换额外+5%总资产/级，10级封顶", "branch": "R2", "glyph": "资", "pos": "聚宝 · 阶段④", "impl": true, "seg": 3, "stage": 4, "wx": -1847.9, "wy": 2295.6},
  {"id": "R2R35", "name": "资产成长5", "desc": "兑换额外+5%总资产/级，10级封顶", "cost": 2652, "prereq": ["R2R34"], "effect": "兑换额外+5%总资产/级，10级封顶", "branch": "R2", "glyph": "资", "pos": "聚宝 · 阶段④", "impl": true, "seg": 3, "stage": 4, "wx": -1887.2, "wy": 2365.4},
  {"id": "R2R36", "name": "资产成长6", "desc": "兑换额外+5%总资产/级，10级封顶", "cost": 3846, "prereq": ["R2R35"], "effect": "兑换额外+5%总资产/级，10级封顶", "branch": "R2", "glyph": "资", "pos": "聚宝 · 阶段④", "impl": true, "seg": 3, "stage": 4, "wx": -1925.7, "wy": 2435.7},
  {"id": "R2R37", "name": "资产成长7", "desc": "兑换额外+5%总资产/级，10级封顶", "cost": 5576, "prereq": ["R2R36"], "effect": "兑换额外+5%总资产/级，10级封顶", "branch": "R2", "glyph": "资", "pos": "聚宝 · 阶段④", "impl": true, "seg": 3, "stage": 4, "wx": -1963.4, "wy": 2506.5},
  {"id": "R2R38", "name": "资产成长8", "desc": "兑换额外+5%总资产/级，10级封顶", "cost": 8086, "prereq": ["R2R37"], "effect": "兑换额外+5%总资产/级，10级封顶", "branch": "R2", "glyph": "资", "pos": "聚宝 · 阶段④", "impl": true, "seg": 3, "stage": 4, "wx": -2000.4, "wy": 2577.9},
  {"id": "R2R39", "name": "资产成长9", "desc": "兑换额外+5%总资产/级，10级封顶", "cost": 11725, "prereq": ["R2R38"], "effect": "兑换额外+5%总资产/级，10级封顶", "branch": "R2", "glyph": "资", "pos": "聚宝 · 阶段④", "impl": true, "seg": 3, "stage": 4, "wx": -2036.5, "wy": 2649.8},
  {"id": "R2R40", "name": "资产成长10", "desc": "兑换额外+5%总资产/级，10级封顶", "cost": 17001, "prereq": ["R2R39"], "effect": "兑换额外+5%总资产/级，10级封顶", "branch": "R2", "glyph": "资", "pos": "聚宝 · 阶段④", "impl": true, "seg": 3, "stage": 4, "wx": -2071.9, "wy": 2722.2},
  {"id": "X01", "name": "跨界微光", "desc": "笔刷+1 中奖+1%", "cost": 2500, "prereq": ["M12", "G1A06"], "effect": "笔刷+1 中奖+1%", "branch": "X", "glyph": "跨", "pos": "枢纽 · 阶段⑤", "impl": false, "seg": 4, "stage": 5, "wx": 80.3, "wy": 247.3},
  {"id": "X02", "name": "刮运交汇", "desc": "刮速+8% 小奖+5%", "cost": 6800, "prereq": ["G1A06"], "effect": "刮速+8% 小奖+5%", "branch": "X", "glyph": "刮", "pos": "枢纽 · 阶段⑤", "impl": false, "seg": 4, "stage": 5, "wx": 100.1, "wy": 301.8},
  {"id": "X03", "name": "刮财交汇", "desc": "笔刷+2 收益+5%", "cost": 18000, "prereq": ["L2A06"], "effect": "笔刷+2 收益+5%", "branch": "X", "glyph": "刮", "pos": "枢纽 · 阶段⑤", "impl": true, "seg": 4, "stage": 5, "wx": 120.6, "wy": 356.1},
  {"id": "X04", "name": "刮宝交汇", "desc": "刮速+10% 兑换+3%", "cost": 48000, "prereq": ["R1A06"], "effect": "刮速+10% 兑换+3%", "branch": "X", "glyph": "刮", "pos": "枢纽 · 阶段⑤", "impl": false, "seg": 4, "stage": 5, "wx": 141.7, "wy": 410.2},
  {"id": "X05", "name": "运财小径", "desc": "中奖+5% 收益+5%", "cost": 120000, "prereq": ["M12", "G1A06"], "effect": "中奖+5% 收益+5%", "branch": "X", "glyph": "运", "pos": "枢纽 · 阶段⑤", "impl": true, "seg": 4, "stage": 5, "wx": 163.5, "wy": 464.0},
  {"id": "X06", "name": "运宝小径", "desc": "空奖-5% 兑换+5%", "cost": 320000, "prereq": ["G1A06"], "effect": "空奖-5% 兑换+5%", "branch": "X", "glyph": "运", "pos": "枢纽 · 阶段⑤", "impl": false, "seg": 4, "stage": 5, "wx": 186.0, "wy": 517.6},
  {"id": "X07", "name": "财宝小径", "desc": "返利+5% 双倍+5%", "cost": 820000, "prereq": ["L2A06"], "effect": "返利+5% 双倍+5%", "branch": "X", "glyph": "财", "pos": "枢纽 · 阶段⑤", "impl": false, "seg": 4, "stage": 5, "wx": 209.1, "wy": 570.9},
  {"id": "X08", "name": "运刮小径", "desc": "大奖+5% 自动+10%", "cost": 2200000, "prereq": ["R1A06"], "effect": "大奖+5% 自动+10%", "branch": "X", "glyph": "运", "pos": "枢纽 · 阶段⑤", "impl": false, "seg": 4, "stage": 5, "wx": 232.9, "wy": 623.9},
  {"id": "X09", "name": "财刮小径", "desc": "收益+10% 笔刷+3", "cost": 2500000, "prereq": ["M12", "G1A06"], "effect": "收益+10% 笔刷+3", "branch": "X", "glyph": "财", "pos": "枢纽 · 阶段⑤", "impl": true, "seg": 4, "stage": 5, "wx": 257.4, "wy": 676.7},
  {"id": "X10", "name": "三枝共鸣", "desc": "三枝效果+5%", "cost": 580000, "prereq": ["G1A06"], "effect": "三枝效果+5%", "branch": "X", "glyph": "三", "pos": "枢纽 · 阶段⑤", "impl": false, "seg": 4, "stage": 5, "wx": 282.5, "wy": 729.2},
  {"id": "X11", "name": "三枝共振", "desc": "三枝效果+8%", "cost": 1500000, "prereq": ["L2A06"], "effect": "三枝效果+8%", "branch": "X", "glyph": "三", "pos": "枢纽 · 阶段⑤", "impl": false, "seg": 4, "stage": 5, "wx": 308.3, "wy": 781.4},
  {"id": "X12", "name": "四枝交汇", "desc": "四枝效果+10%", "cost": 3800000, "prereq": ["R1A06"], "effect": "四枝效果+10%", "branch": "X", "glyph": "四", "pos": "枢纽 · 阶段⑤", "impl": false, "seg": 4, "stage": 5, "wx": 334.7, "wy": 833.3},
  {"id": "X13", "name": "终局捷径", "desc": "直接解锁G1第4段", "cost": 850000, "prereq": ["M12", "G1A06"], "effect": "直接解锁G1第4段", "branch": "X", "glyph": "终", "pos": "枢纽 · 阶段⑤", "impl": false, "seg": 4, "stage": 5, "wx": 361.8, "wy": 884.9},
  {"id": "X14", "name": "终局捷径Ⅱ", "desc": "直接解锁L2第4段", "cost": 2100000, "prereq": ["G1A06"], "effect": "直接解锁L2第4段", "branch": "X", "glyph": "终", "pos": "枢纽 · 阶段⑤", "impl": false, "seg": 4, "stage": 5, "wx": 389.5, "wy": 936.2},
  {"id": "X15", "name": "终局捷径Ⅲ", "desc": "直接解锁R1第4段", "cost": 5200000, "prereq": ["L2A06"], "effect": "直接解锁R1第4段", "branch": "X", "glyph": "终", "pos": "枢纽 · 阶段⑤", "impl": false, "seg": 4, "stage": 5, "wx": 417.9, "wy": 987.2},
  {"id": "X16", "name": "终局捷径Ⅳ", "desc": "直接解锁R2第4段", "cost": 12000000, "prereq": ["R1A06"], "effect": "直接解锁R2第4段", "branch": "X", "glyph": "终", "pos": "枢纽 · 阶段⑤", "impl": false, "seg": 4, "stage": 5, "wx": 446.9, "wy": 1037.9},
  {"id": "X17", "name": "万物交汇", "desc": "全属性+15%", "cost": 28000000, "prereq": ["M12", "G1A06"], "effect": "全属性+15%", "branch": "X", "glyph": "万", "pos": "枢纽 · 阶段⑤", "impl": true, "seg": 4, "stage": 5, "wx": 476.5, "wy": 1088.2},
  {"id": "X18", "name": "轮回之眼", "desc": "全枝效果×1.2", "cost": 65000000, "prereq": ["G1A06"], "effect": "全枝效果×1.2", "branch": "X", "glyph": "轮", "pos": "枢纽 · 阶段⑤", "impl": false, "seg": 4, "stage": 5, "wx": 506.8, "wy": 1138.3},
  {"id": "∞01", "name": "刮力永续·笔刷", "desc": "笔刷半径+1", "cost": 500000, "prereq": ["G1E12", "M60"], "effect": "笔刷半径+1", "branch": "INF", "glyph": "刮", "pos": "无限池 · 阶段⑤", "impl": true, "seg": 4, "stage": 5, "wx": -4582.5, "wy": -400.9},
  {"id": "∞02", "name": "刮力永续·速度", "desc": "刮除速度+5%", "cost": 800000, "prereq": ["G1E12", "M60"], "effect": "刮除速度+5%", "branch": "INF", "glyph": "刮", "pos": "无限池 · 阶段⑤", "impl": true, "seg": 4, "stage": 5, "wx": -4249.8, "wy": -1760.3},
  {"id": "∞03", "name": "刮力永续·循环", "desc": "自动循环速度×1.05", "cost": 1200000, "prereq": ["G1E12", "M60"], "effect": "自动循环速度×1.05", "branch": "INF", "glyph": "刮", "pos": "无限池 · 阶段⑤", "impl": true, "seg": 4, "stage": 5, "wx": -3523.8, "wy": -2956.8},
  {"id": "∞04", "name": "刮力永续·批量", "desc": "同时刮卡数+1", "cost": 1800000, "prereq": ["G1E12", "M60"], "effect": "同时刮卡数+1", "branch": "INF", "glyph": "刮", "pos": "无限池 · 阶段⑤", "impl": false, "seg": 4, "stage": 5, "wx": -2471.6, "wy": -3879.6},
  {"id": "∞05", "name": "刮力永续·奖励", "desc": "刮卡奖励+5%", "cost": 2500000, "prereq": ["G1E12", "M60"], "effect": "刮卡奖励+5%", "branch": "INF", "glyph": "刮", "pos": "无限池 · 阶段⑤", "impl": true, "seg": 4, "stage": 5, "wx": -1190.6, "wy": -4443.3},
  {"id": "∞06", "name": "手气永续·中奖", "desc": "中奖概率+1%", "cost": 500000, "prereq": ["L2E12", "M60"], "effect": "中奖概率+1%", "branch": "INF", "glyph": "手", "pos": "无限池 · 阶段⑤", "impl": true, "seg": 4, "stage": 5, "wx": 200.6, "wy": -4595.6},
  {"id": "∞07", "name": "手气永续·空奖", "desc": "空奖概率-1%", "cost": 800000, "prereq": ["L2E12", "M60"], "effect": "空奖概率-1%", "branch": "INF", "glyph": "手", "pos": "无限池 · 阶段⑤", "impl": true, "seg": 4, "stage": 5, "wx": 1573.3, "wy": -4322.6},
  {"id": "∞08", "name": "手气永续·大奖", "desc": "大奖权重+3%", "cost": 1200000, "prereq": ["L2E12", "M60"], "effect": "大奖权重+3%", "branch": "INF", "glyph": "手", "pos": "无限池 · 阶段⑤", "impl": true, "seg": 4, "stage": 5, "wx": 2800.3, "wy": -3649.4},
  {"id": "∞09", "name": "手气永续·小奖", "desc": "小奖金额+5%", "cost": 1800000, "prereq": ["L2E12", "M60"], "effect": "小奖金额+5%", "branch": "INF", "glyph": "手", "pos": "无限池 · 阶段⑤", "impl": true, "seg": 4, "stage": 5, "wx": 3768.1, "wy": -2638.5},
  {"id": "∞10", "name": "手气永续·等级", "desc": "中奖等级+1", "cost": 2500000, "prereq": ["L2E12", "M60"], "effect": "中奖等级+1", "branch": "INF", "glyph": "手", "pos": "无限池 · 阶段⑤", "impl": true, "seg": 4, "stage": 5, "wx": 4387.1, "wy": -1383.2},
  {"id": "∞11", "name": "进财永续·收益", "desc": "中奖金额+3%", "cost": 500000, "prereq": ["R1E12", "M60"], "effect": "中奖金额+3%", "branch": "INF", "glyph": "进", "pos": "无限池 · 阶段⑤", "impl": true, "seg": 4, "stage": 5, "wx": 4600.0, "wy": 0.0},
  {"id": "∞12", "name": "进财永续·返利", "desc": "买卡返还+1%", "cost": 800000, "prereq": ["R1E12", "M60"], "effect": "买卡返还+1%", "branch": "INF", "glyph": "进", "pos": "无限池 · 阶段⑤", "impl": false, "seg": 4, "stage": 5, "wx": 4387.1, "wy": 1383.2},
  {"id": "∞13", "name": "进财永续·大奖", "desc": "大奖奖金×1.05", "cost": 1200000, "prereq": ["R1E12", "M60"], "effect": "大奖奖金×1.05", "branch": "INF", "glyph": "进", "pos": "无限池 · 阶段⑤", "impl": false, "seg": 4, "stage": 5, "wx": 3768.1, "wy": 2638.5},
  {"id": "∞14", "name": "进财永续·资产", "desc": "总资产产出+3%", "cost": 1800000, "prereq": ["R1E12", "M60"], "effect": "总资产产出+3%", "branch": "INF", "glyph": "进", "pos": "无限池 · 阶段⑤", "impl": true, "seg": 4, "stage": 5, "wx": 2800.3, "wy": 3649.4},
  {"id": "∞15", "name": "进财永续·免费", "desc": "每级+0.5%概率免费卡", "cost": 2500000, "prereq": ["R1E12", "M60"], "effect": "每级+0.5%概率免费卡", "branch": "INF", "glyph": "进", "pos": "无限池 · 阶段⑤", "impl": false, "seg": 4, "stage": 5, "wx": 1573.3, "wy": 4322.6},
  {"id": "∞16", "name": "聚宝永续·被动", "desc": "被动收益+3%", "cost": 500000, "prereq": ["R2E12", "M60"], "effect": "被动收益+3%", "branch": "INF", "glyph": "聚", "pos": "无限池 · 阶段⑤", "impl": true, "seg": 4, "stage": 5, "wx": 200.6, "wy": 4595.6},
  {"id": "∞17", "name": "聚宝永续·福气", "desc": "福气兑换+10%", "cost": 800000, "prereq": ["R2E12", "M60"], "effect": "福气兑换+10%", "branch": "INF", "glyph": "聚", "pos": "无限池 · 阶段⑤", "impl": false, "seg": 4, "stage": 5, "wx": -1190.6, "wy": 4443.3},
  {"id": "∞18", "name": "聚宝永续·双倍", "desc": "双倍概率+2%", "cost": 1200000, "prereq": ["R2E12", "M60"], "effect": "双倍概率+2%", "branch": "INF", "glyph": "聚", "pos": "无限池 · 阶段⑤", "impl": false, "seg": 4, "stage": 5, "wx": -2471.6, "wy": 3879.6},
  {"id": "∞19", "name": "聚宝永续·兑换", "desc": "兑换额外+3%总资产", "cost": 1800000, "prereq": ["R2E12", "M60"], "effect": "兑换额外+3%总资产", "branch": "INF", "glyph": "聚", "pos": "无限池 · 阶段⑤", "impl": true, "seg": 4, "stage": 5, "wx": -3523.8, "wy": 2956.8},
  {"id": "∞20", "name": "聚宝永续·离线", "desc": "离线收益+5%", "cost": 2500000, "prereq": ["R2E12", "M60"], "effect": "离线收益+5%", "branch": "INF", "glyph": "聚", "pos": "无限池 · 阶段⑤", "impl": true, "seg": 4, "stage": 5, "wx": -4249.8, "wy": 1760.3},
  {"id": "∞21", "name": "恭喜发财·轮回", "desc": "全效果×1.05/级，解锁隐藏卡面", "cost": 5000000, "prereq": [], "effect": "全效果×1.05/级，解锁隐藏卡面", "branch": "INF", "glyph": "恭", "pos": "无限池 · 阶段⑤", "impl": true, "seg": 4, "stage": 5, "wx": -4582.5, "wy": 400.9},
  {"id": "F01", "name": "恭喜发财", "desc": "+ 四枝主线满 + 任一∞达10级 全效果×3，解锁隐藏刮刮乐卡面", "cost": 10000000, "prereq": ["M60", "G1E12", "L2E12", "R1E12", "R2E12"], "effect": "+ 四枝主线满 + 任一∞达10级 全效果×3，解锁隐藏刮刮乐卡面", "branch": "F", "glyph": "恭", "pos": "终极 · 阶段⑤", "impl": true, "seg": 4, "stage": 5, "wx": 0, "wy": -5100},
];
var NODE_BY_ID = {}, NODE_LINKS = [];
var EFFECT_MAP = {"M01": {"brush_mult": 1.1}, "M02": {"brush_mult": 1.05}, "M03": {"card_cost_mult": 0.97}, "M04": {"win_mult": 1.02}, "M06": {"brush_mult": 1.1}, "M07": {"brush_mult": 1.08}, "M09": {"small_weight": 1.05}, "M11": {"brush_mult": 1.2}, "M13": {"win_mult": 1.03}, "M14": {"card_cost_mult": 0.95}, "M15": {"brush_mult": 1.1}, "M17": {"brush_mult": 1.2}, "M18": {"money_mult": 1.05}, "M19": {"empty_mult": 0.95}, "M23": {"brush_mult": 1.12}, "M25": {"brush_mult": 1.3}, "M26": {"win_mult": 1.04}, "M27": {"money_mult": 1.08}, "M28": {"money_mult": 1.1}, "M32": {"card_cost_mult": 0.92}, "M33": {"brush_mult": 1.15}, "M35": {"win_mult": 1.05}, "M36": {"money_mult": 1.1}, "M37": {"big_weight": 1.05}, "M38": {"empty_mult": 0.92}, "M39": {"passive": 0.0005, "money_mult": 1.05}, "M43": {"brush_mult": 1.18}, "M45": {"brush_mult": 1.4}, "M46": {"win_mult": 1.06}, "M47": {"money_mult": 1.15}, "M48": {"money_mult": 1.2}, "M52": {"card_cost_mult": 0.88}, "M53": {"brush_mult": 1.22}, "M55": {"win_mult": 1.07}, "M56": {"money_mult": 1.2}, "M57": {"big_weight": 1.08}, "M58": {"empty_mult": 0.88}, "M59": {"passive": 0.001, "money_mult": 1.1}, "G1A01": {"brush_mult": 1.1}, "G1A02": {"brush_mult": 1.1}, "G1A03": {"brush_mult": 1.2}, "G1A04": {"brush_mult": 1.2}, "G1A06": {"brush_mult": 1.15}, "G1A07": {"brush_mult": 1.2}, "G1A08": {"line_scratch": true}, "G1A09": {"brush_mult": 1.2}, "G1A12": {"brush_mult": 1.3225}, "G1B02": {"brush_mult": 1.25}, "G1B03": {"brush_mult": 1.3}, "G1B04": {"line_scratch": true}, "G1B05": {"brush_mult": 1.3}, "G1B06": {"peek": 1}, "G1B07": {"half_auto": true}, "G1B08": {"money_mult": 1.05}, "G1B10": {"peek": 3}, "G1B11": {"instant": true}, "G1B12": {"brush_mult": 1.2}, "G1C01": {"auto_redeem": true}, "G1C02": {"brush_mult": 1.5}, "G1C03": {"brush_mult": 1.5}, "G1C04": {"peek": 6}, "G1C06": {"brush_mult": 1.8}, "G1C07": {"peek": 12}, "G1C08": {"line_scratch": true}, "G1C12": {"brush_mult": 1.69, "money_mult": 1.08}, "G1D01": {"auto_redeem": true}, "G1D02": {"brush_mult": 2.0}, "G1D04": {"auto_buy": true}, "G1D05": {"auto_buy": true, "auto_redeem": true}, "G1D06": {"brush_mult": 1.339}, "G1D07": {"line_scratch": true}, "G1D08": {"auto_buy": true, "auto_redeem": true}, "G1D09": {"brush_mult": 1.575}, "G1D10": {"line_scratch": true}, "G1D12": {"money_mult": 1.3}, "G1E01": {"money_mult": 1.2}, "G1E02": {"instant": true, "peek": 12}, "G1E04": {"auto_buy": true, "auto_redeem": true}, "G1E05": {"line_scratch": true}, "G1E07": {"instant": true}, "G1E08": {"money_mult": 1.3}, "G1E11": {"money_mult": 1.5}, "G1P01": {"brush_mult": 1.1}, "G1P02": {"brush_mult": 1.08}, "G1P03": {"line_scratch": true}, "G1P05": {"peek": 1}, "G1P06": {"brush_mult": 1.15}, "G1P07": {"line_scratch": true}, "G1P10": {"brush_mult": 1.2}, "G1R01": {"brush_mult": 1.1}, "G1R02": {"brush_mult": 1.1}, "G1R03": {"brush_mult": 1.1}, "G1R04": {"brush_mult": 1.1}, "G1R05": {"brush_mult": 1.1}, "G1R06": {"brush_mult": 1.1}, "G1R07": {"brush_mult": 1.1}, "G1R08": {"brush_mult": 1.1}, "G1R09": {"brush_mult": 1.1}, "G1R10": {"brush_mult": 1.1}, "G1R11": {"brush_mult": 1.08}, "G1R12": {"brush_mult": 1.08}, "G1R13": {"brush_mult": 1.08}, "G1R14": {"brush_mult": 1.08}, "G1R15": {"brush_mult": 1.08}, "G1R16": {"brush_mult": 1.08}, "G1R17": {"brush_mult": 1.08}, "G1R18": {"brush_mult": 1.08}, "G1R19": {"brush_mult": 1.08}, "G1R20": {"brush_mult": 1.08}, "G1R31": {"brush_mult": 1.111}, "G1R32": {"brush_mult": 1.111}, "G1R33": {"brush_mult": 1.111}, "G1R34": {"brush_mult": 1.111}, "G1R35": {"brush_mult": 1.111}, "G1R36": {"brush_mult": 1.111}, "G1R37": {"brush_mult": 1.111}, "G1R38": {"brush_mult": 1.111}, "G1R39": {"brush_mult": 1.111}, "G1R40": {"brush_mult": 1.111}, "R1A01": {"money_mult": 1.05}, "R1A02": {"money_mult": 1.1}, "R1A03": {"card_cost_mult": 0.97}, "R1A04": {"money_mult": 1.1}, "R1A05": {"money_mult": 1.08}, "R1A06": {"flat_bonus": 2.0}, "R1A07": {"money_mult": 1.15}, "R1A08": {"money_mult": 1.15}, "R1A09": {"cashback": 0.03}, "R1A10": {"money_mult": 1.2}, "R1A11": {"money_mult": 1.1}, "R1A12": {"money_mult": 1.08}, "R1B01": {"money_mult": 1.12}, "R1B02": {"money_mult": 1.2}, "R1B03": {"card_cost_mult": 0.95}, "R1B04": {"money_mult": 1.2}, "R1B05": {"cashback": 0.08}, "R1B06": {"money_mult": 1.3}, "R1B07": {"money_mult": 1.3}, "R1B08": {"money_mult": 1.35}, "R1B09": {"money_mult": 1.18}, "R1B10": {"cashback": 0.1}, "R1B11": {"money_mult": 1.1}, "R1B12": {"money_mult": 1.3}, "R1C01": {"money_mult": 1.15}, "R1C02": {"money_mult": 1.4}, "R1C03": {"card_cost_mult": 0.9}, "R1C04": {"money_mult": 1.4}, "R1C05": {"cashback": 0.12}, "R1C06": {"money_mult": 1.5}, "R1C07": {"money_mult": 1.5}, "R1C08": {"money_mult": 1.6}, "R1C09": {"money_mult": 1.25}, "R1C10": {"cashback": 0.15}, "R1C11": {"money_mult": 1.2}, "R1C12": {"money_mult": 1.8}, "R1D01": {"money_mult": 1.2}, "R1D02": {"money_mult": 1.8}, "R1D03": {"card_cost_mult": 0.85}, "R1D04": {"money_mult": 1.8}, "R1D05": {"cashback": 0.2}, "R1D06": {"money_mult": 2.0}, "R1D07": {"money_mult": 2.0}, "R1D08": {"money_mult": 2.5}, "R1D09": {"money_mult": 1.3}, "R1D10": {"cashback": 0.25}, "R1D11": {"money_mult": 1.3}, "R1D12": {"money_mult": 5.0}, "R1E01": {"money_mult": 1.4}, "R1E02": {"money_mult": 3.0}, "R1E03": {"card_cost_mult": 0.0}, "R1E04": {"money_mult": 3.0}, "R1E05": {"cashback": 0.3}, "R1E06": {"money_mult": 4.0}, "R1E07": {"money_mult": 4.0}, "R1E08": {"money_mult": 5.0}, "R1E09": {"money_mult": 1.8}, "R1E10": {"money_mult": 4.0}, "R1E11": {"money_mult": 2.5}, "R1E12": {"card_cost_mult": 0.0, "money_mult": 3.0}, "R1P01": {"money_mult": 1.03}, "R1P03": {"card_cost_mult": 0.98}, "R1P05": {"cashback": 0.02}, "R1P09": {"card_cost_mult": 0.9}, "R1P10": {"money_mult": 1.1}, "R1P11": {"cashback": 0.05}, "R1P12": {"money_mult": 1.1}, "R1R01": {"money_mult": 1.05}, "R1R02": {"money_mult": 1.05}, "R1R03": {"money_mult": 1.05}, "R1R04": {"money_mult": 1.05}, "R1R05": {"money_mult": 1.05}, "R1R06": {"money_mult": 1.05}, "R1R07": {"money_mult": 1.05}, "R1R08": {"money_mult": 1.05}, "R1R09": {"money_mult": 1.05}, "R1R10": {"money_mult": 1.05}, "R1R31": {"passive": 0.0005}, "R1R32": {"passive": 0.0005}, "R1R33": {"passive": 0.0005}, "R1R34": {"passive": 0.0005}, "R1R35": {"passive": 0.0005}, "R1R36": {"passive": 0.0005}, "R1R37": {"passive": 0.0005}, "R1R38": {"passive": 0.0005}, "R1R39": {"passive": 0.0005}, "R1R40": {"passive": 0.0005}, "L2A01": {"small_weight": 1.03}, "L2A02": {"win_mult": 1.03}, "L2A03": {"small_weight": 1.08}, "L2A04": {"money_mult": 1.08}, "L2A05": {"small_weight": 1.08}, "L2A06": {"empty_mult": 0.95}, "L2A07": {"small_weight": 1.08}, "L2A08": {"red_bias": 1.08}, "L2A10": {"small_weight": 1.05}, "L2A11": {"empty_mult": 0.92}, "L2A12": {"small_weight": 1.08}, "L2B01": {"win_mult": 1.05}, "L2B02": {"small_weight": 1.12}, "L2B03": {"small_weight": 1.12}, "L2B04": {"empty_mult": 0.9}, "L2B05": {"red_bias": 1.12}, "L2B06": {"small_weight": 1.12}, "L2B07": {"small_weight": 1.1}, "L2B08": {"money_mult": 1.15}, "L2B09": {"empty_mult": 0.88}, "L2B10": {"small_weight": 1.05, "big_weight": 1.05}, "L2B11": {"win_mult": 1.1}, "L2B12": {"empty_mult": 0.92, "small_weight": 1.1}, "L2C01": {"win_mult": 1.08}, "L2C02": {"small_weight": 1.15}, "L2C03": {"small_weight": 1.15}, "L2C04": {"empty_mult": 0.85}, "L2C05": {"red_bias": 1.15}, "L2C06": {"small_weight": 1.15}, "L2C07": {"small_weight": 1.12}, "L2C08": {"money_mult": 1.2}, "L2C09": {"empty_mult": 0.82}, "L2C10": {"small_weight": 1.1, "big_weight": 1.1}, "L2C12": {"empty_mult": 0.9, "small_weight": 1.15}, "L2D01": {"win_mult": 1.1}, "L2D02": {"small_weight": 1.18}, "L2D03": {"small_weight": 1.18}, "L2D04": {"empty_mult": 0.8}, "L2D05": {"red_bias": 1.18}, "L2D06": {"small_weight": 1.18}, "L2D07": {"small_weight": 1.15}, "L2D08": {"money_mult": 1.25}, "L2D09": {"empty_mult": 0.75}, "L2D10": {"small_weight": 1.12, "big_weight": 1.12}, "L2D11": {"pity": true}, "L2D12": {"big_weight": 1.1}, "L2E01": {"big_weight": 1.15}, "L2E02": {"empty_zero": true}, "L2E03": {"money_mult": 2.0}, "L2E04": {"guarantee_big": true}, "L2E05": {"tier_up": 1.0}, "L2E06": {"big_weight": 1.5}, "L2E07": {"win_mult": 1.3}, "L2E08": {"big_weight": 1.69}, "L2E10": {"money_mult": 3.0}, "L2E12": {"guarantee_big": true}, "L2P01": {"small_weight": 1.02}, "L2P02": {"win_mult": 1.02}, "L2P03": {"small_weight": 1.05}, "L2P04": {"small_weight": 1.05}, "L2P05": {"red_bias": 1.05}, "L2P06": {"small_weight": 1.05}, "L2P07": {"small_weight": 1.05}, "L2P08": {"empty_mult": 0.97}, "L2P10": {"big_weight": 1.05}, "L2P11": {"pity": true}, "L2R01": {"win_mult": 1.02}, "L2R02": {"win_mult": 1.02}, "L2R03": {"win_mult": 1.02}, "L2R04": {"win_mult": 1.02}, "L2R05": {"win_mult": 1.02}, "L2R06": {"win_mult": 1.02}, "L2R07": {"win_mult": 1.02}, "L2R08": {"win_mult": 1.02}, "L2R09": {"win_mult": 1.02}, "L2R10": {"win_mult": 1.02}, "L2R11": {"empty_mult": 0.97}, "L2R12": {"empty_mult": 0.97}, "L2R13": {"empty_mult": 0.97}, "L2R14": {"empty_mult": 0.97}, "L2R15": {"empty_mult": 0.97}, "L2R16": {"empty_mult": 0.97}, "L2R17": {"empty_mult": 0.97}, "L2R18": {"empty_mult": 0.97}, "L2R19": {"empty_mult": 0.97}, "L2R20": {"empty_mult": 0.97}, "L2R21": {"big_weight": 1.05}, "L2R22": {"big_weight": 1.05}, "L2R23": {"big_weight": 1.05}, "L2R24": {"big_weight": 1.05}, "L2R25": {"big_weight": 1.05}, "L2R26": {"big_weight": 1.05}, "L2R27": {"big_weight": 1.05}, "L2R28": {"big_weight": 1.05}, "L2R29": {"big_weight": 1.05}, "L2R30": {"big_weight": 1.05}, "L2R31": {"money_mult": 1.08}, "L2R32": {"money_mult": 1.08}, "L2R33": {"money_mult": 1.08}, "L2R34": {"money_mult": 1.08}, "L2R35": {"money_mult": 1.08}, "L2R36": {"money_mult": 1.08}, "L2R37": {"money_mult": 1.08}, "L2R38": {"money_mult": 1.08}, "L2R39": {"money_mult": 1.08}, "L2R40": {"money_mult": 1.08}, "R2A01": {"flat_bonus": 2.0}, "R2A02": {"card_cost_mult": 0.97}, "R2A03": {"flat_bonus": 3.0}, "R2A04": {"card_cost_mult": 0.95}, "R2A05": {"mint_ratio": 0.5}, "R2A06": {"card_cost_mult": 0.92}, "R2A07": {"mint_ratio": 0.5}, "R2A09": {"passive": 0.0003, "money_mult": 1.03}, "R2A10": {"card_cost_mult": 0.9}, "R2A11": {"mint_ratio": 0.5}, "R2B01": {"mint_ratio": 0.5}, "R2B02": {"card_cost_mult": 0.9}, "R2B03": {"mint_ratio": 0.5}, "R2B04": {"card_cost_mult": 0.88}, "R2B05": {"mint_ratio": 0.5}, "R2B07": {"mint_ratio": 0.5}, "R2B08": {"card_cost_mult": 0.5}, "R2B09": {"passive": 0.0005, "money_mult": 1.05}, "R2B10": {"card_cost_mult": 0.85}, "R2B11": {"mint_ratio": 0.5}, "R2C01": {"mint_ratio": 0.5}, "R2C03": {"mint_ratio": 0.5}, "R2C04": {"passive": 0.0005}, "R2C05": {"mint_ratio": 0.5}, "R2C06": {"free_every": 10}, "R2C07": {"mint_ratio": 0.5}, "R2C08": {"passive": 0.001}, "R2C09": {"mint_ratio": 0.6}, "R2C10": {"big_weight": 1.1}, "R2C11": {"mint_ratio": 0.7}, "R2D01": {"mint_ratio": 0.5}, "R2D02": {"passive": 0.002}, "R2D03": {"mint_ratio": 0.5}, "R2D05": {"mint_ratio": 0.6}, "R2D06": {"passive": 0.005}, "R2D07": {"mint_ratio": 0.7}, "R2D08": {"double_dip": true}, "R2D09": {"mint_ratio": 0.8}, "R2D10": {"passive": 0.01}, "R2D11": {"mint_ratio": 1.0}, "R2E01": {"mint_ratio": 0.6}, "R2E02": {"passive": 0.02}, "R2E03": {"free_every": 7}, "R2E04": {"mint_ratio": 0.8}, "R2E05": {"double_dip": true}, "R2E06": {"passive": 0.05}, "R2E07": {"mint_ratio": 1.0}, "R2E08": {"big_weight": 1.69}, "R2E09": {"mint_ratio": 1.2}, "R2E10": {"passive": 0.1}, "R2E11": {"money_mult": 1.5}, "R2P01": {"flat_bonus": 1.0}, "R2P02": {"card_cost_mult": 0.98}, "R2P03": {"mint_ratio": 0.5}, "R2P04": {"card_cost_mult": 0.97}, "R2P05": {"passive": 0.0002, "money_mult": 1.02}, "R2P07": {"mint_ratio": 0.5}, "R2P10": {"mint_ratio": 0.5}, "R2R01": {"passive": 0.0005, "money_mult": 1.05}, "R2R02": {"passive": 0.0005, "money_mult": 1.05}, "R2R03": {"passive": 0.0005, "money_mult": 1.05}, "R2R04": {"passive": 0.0005, "money_mult": 1.05}, "R2R05": {"passive": 0.0005, "money_mult": 1.05}, "R2R06": {"passive": 0.0005, "money_mult": 1.05}, "R2R07": {"passive": 0.0005, "money_mult": 1.05}, "R2R08": {"passive": 0.0005, "money_mult": 1.05}, "R2R09": {"passive": 0.0005, "money_mult": 1.05}, "R2R10": {"passive": 0.0005, "money_mult": 1.05}, "R2R21": {"double_dip": true}, "R2R22": {"double_dip": true}, "R2R23": {"double_dip": true}, "R2R24": {"double_dip": true}, "R2R25": {"double_dip": true}, "R2R26": {"double_dip": true}, "R2R27": {"double_dip": true}, "R2R28": {"double_dip": true}, "R2R29": {"double_dip": true}, "R2R30": {"double_dip": true}, "R2R31": {"mint_ratio": 0.5}, "R2R32": {"mint_ratio": 0.5}, "R2R33": {"mint_ratio": 0.5}, "R2R34": {"mint_ratio": 0.5}, "R2R35": {"mint_ratio": 0.5}, "R2R36": {"mint_ratio": 0.5}, "R2R37": {"mint_ratio": 0.5}, "R2R38": {"mint_ratio": 0.5}, "R2R39": {"mint_ratio": 0.5}, "R2R40": {"mint_ratio": 0.5}, "X03": {"money_mult": 1.05}, "X05": {"money_mult": 1.05}, "X09": {"money_mult": 1.1}, "X17": {"money_mult": 1.15}, "∞01": {"brush_mult": 1.1}, "∞02": {"brush_mult": 1.05}, "∞03": {"brush_mult": 1.575}, "∞05": {"money_mult": 1.05}, "∞06": {"win_mult": 1.01}, "∞07": {"empty_mult": 0.99}, "∞08": {"big_weight": 1.03}, "∞09": {"money_mult": 1.05}, "∞10": {"tier_up": 1.0}, "∞11": {"money_mult": 1.03}, "∞14": {"passive": 0.0003}, "∞16": {"passive": 0.0003, "money_mult": 1.03}, "∞19": {"mint_ratio": 0.5}, "∞20": {"passive": 0.0005, "money_mult": 1.05}, "∞21": {"final": true}, "F01": {"final": true, "money_mult": 3.0}};
(function () {
  for (var i = 0; i < UPGRADE_NODES.length; i++) {
    var n = UPGRADE_NODES[i]; NODE_BY_ID[n.id] = n;
    for (var j = 0; j < n.prereq.length; j++) NODE_LINKS.push([n.id, n.prereq[j]]);
  }
})();
function nodeBranch(id) { if(id.indexOf('G1')===0)return 'G1'; if(id.indexOf('L2')===0)return 'L2'; if(id.indexOf('R1')===0)return 'R1'; if(id.indexOf('R2')===0)return 'R2'; if(id.indexOf('X')===0)return 'X'; if(id.charAt(0)==='∞')return 'INF'; if(id.charAt(0)==='F')return 'F'; return 'M'; }
function branchProgress(bought) {
  var c = {M:0,G1:0,L2:0,R1:0,R2:0,X:0,INF:0,F:0};
  for (var i=0;i<bought.length;i++) if (NODE_BY_ID[bought[i]]) c[nodeBranch(bought[i])] += 1;
  return c;
}
function branchUnlocked(key, bought) {
  if (key === 'M') return true;
  if (key === 'F') return bought.indexOf('M60')>=0 && ['G1','L2','R1','R2'].every(function(k){return branchProgress(bought)[k]>=60;});
  var MILE = ['M12','M20','M24','M30'];
  return MILE.every(function(id){return bought.indexOf(id)>=0;});
}

var INITIAL_MONEY = 320, RESET_MONEY = 320, DEFAULT_CARD_PRICE = 40;
// 兑换码「开发者模式」：钱包锁到这个量级，总资产显示 ∞ 且消费不扣钱
var DEV_MONEY = 1000000000;
var DEV_CODES = {'开发者模式':1, 'dev':1, 'devmode':1, 'dev_mode':1, '无限钱':1};
function isDev(v) { return v >= DEV_MONEY; }
function fmtMoney(v) {
  if (isDev(v)) return '∞';
  var n = Math.round(v);
  if (n < 10000) return String(n);
  var units = [['兆', 1e12], ['亿', 1e8], ['万', 1e4]];
  for (var i = 0; i < units.length; i++) {
    if (n >= units[i][1]) {
      var x = (n / units[i][1]).toFixed(2).replace(/0+$/, '').replace(/\.$/, '');
      return x + units[i][0];
    }
  }
  return String(n);
}
function spend(n) { if (!isDev(S.wallet)) S.wallet -= n; }
function normCode(s) { return String(s || '').replace(/[\s\u3000]/g, '').toLowerCase(); }
var BRUSH_SCALE = 0.60, MIN_BRUSH = 5, DECK_MAX = 99;   // 桌面同时最多摆多少张卡
var SAVE_SLOTS = 3, OPEN_THRESHOLD = 0.55, MASK_STEP = 4;
var SH = 720, SW = 1040, TARGET_W = 480;
var BG_DARK = '#28140c', GRAY = '#c8c8c8';
var TABS = ['桌面', '升级树', '设置'];
var VIEWS = ['DESK', 'TREE', 'SETTINGS'];

var IMG_FILES = {
  yuanbao:'img/yuanbao.png', redpacket:'img/redpacket.png', coin:'img/coin.png',
  coin_nohole:'img/coin_nohole.png', goldbar:'img/goldbar.png',
  card_base:'img/card_base.png', desk:'img/desk.png', exchange:'img/exchange.png',
  buy:'img/buy.png', tab:'img/tab.png', node_off:'img/node_off.png',
  node_on:'img/node_on.png', desc:'img/desc.png'
};
var IMG = {};
var FONT = {
  total:22, hint:17, btn:19, tag:20, sub:15, msg:23, tab:18,
  node:23, name:14, desc:19, cap:14
};

// ------------------------------------------------------------------ 小工具
function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }
function now() { return Date.now(); }
function mk(x, y, w, h) { return {x:x, y:y, w:w, h:h}; }
function X2(r) { return r.x + r.w; }
function Y2(r) { return r.y + r.h; }
function CX(r) { return r.x + r.w / 2; }
function CY(r) { return r.y + r.h / 2; }
function hit(r, x, y) { return x >= r.x && x < X2(r) && y >= r.y && y < Y2(r); }
function overlap(a, b) {
  return a.x < X2(b) && X2(a) > b.x && a.y < Y2(b) && Y2(a) > b.y;
}
function inflate(r, d) { return mk(r.x - d, r.y - d, r.w + 2 * d, r.h + 2 * d); }
function makeCanvas(w, h) {
  var c = document.createElement('canvas');
  c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h));
  return c;
}
function drawNN(c, im, x, y, w, h) {
  if (!im || !im.complete || !im.naturalWidth) return;
  c.imageSmoothingEnabled = false;
  c.drawImage(im, x, y, w, h);
}
function pixelText(text, size, color, up) {
  var probe = makeCanvas(1, 1).getContext('2d');
  probe.font = size + 'px sans-serif';
  var w = Math.ceil(probe.measureText(text).width) + 6;
  var h = Math.ceil(size * 1.5) + 6;
  var small = makeCanvas(w, h), sc = small.getContext('2d');
  sc.font = size + 'px sans-serif'; sc.textBaseline = 'top'; sc.fillStyle = color;
  sc.fillText(text, 3, 3);
  var out = makeCanvas(w * up, h * up), oc = out.getContext('2d');
  oc.imageSmoothingEnabled = false;
  oc.drawImage(small, 0, 0, w * up, h * up);
  return out;
}
function weightedPick(items, weights) {
  var w = [], i, sum = 0;
  for (i = 0; i < weights.length; i++) {
    var v = Math.max(0, parseFloat(weights[i]) || 0);
    w.push(v); sum += v;
  }
  if (sum <= 0) return items[Math.floor(Math.random() * items.length)];
  var t = Math.random() * sum;
  for (i = 0; i < w.length; i++) { t -= w[i]; if (t <= 0) return items[i]; }
  return items[items.length - 1];
}
// 旧 13 节点升级树花费表：改版读档时按原价全额退款
var LEGACY_NODE_COST = {core_1:0, core_2:10, core_3:50, core_4:200, luck_1:15, luck_2:40, luck_3:120, brush_1:12, brush_2:35, brush_3:100, wealth_1:15, wealth_2:60, wealth_3:150, C01:12, C02:25, C03:45, C04:70, C05:100, C06:150, C07:200, C08:280, C09:380, C10:500, C11:650, C12:820, C13:1000, C14:1300, C15:1600, C16:2000, C17:2400, C18:2900, C19:3500, C20:4200, C21:5000, C22:6000, C23:7200, C24:8500, C25:10000, C26:12000, C27:14500, C28:17500, C29:21000, C30:26000, G01:8, G02:18, G03:35, G04:55, G05:80, G06:120, G07:160, G08:220, G09:300, G10:400, G11:520, G12:650, G13:800, G14:1000, G15:1250, G16:1500, G17:1800, G18:2200, G19:2600, G20:3200, G21:3800, G22:4500, G23:5500, G24:6800, G25:8200, G26:10000, Q01:10, Q02:25, Q03:50, Q04:80, Q05:120, Q06:160, Q07:220, Q08:280, Q09:350, Q10:450, Q11:550, Q12:700, Q13:850, Q14:1000, Q15:1200, Q16:1500, Q17:1800, Q18:2200, Q19:2600, Q20:3200, Q21:3800, Q22:4500, Q23:5200, Q24:6000, Q25:7000, Q26:8200, Q27:9500, Q28:12000, S01:5000, S02:6500, S03:8000, S04:10000, S05:12000, S06:15000, S07:18000, S08:22000, S09:26000, S10:32000, S11:38000, S12:45000, S13:55000, S14:68000, S15:85000, S16:100000};
var RUN_STATS = {cards:0, empty_streak:0, bought:0};

function rollPrizes(cfg, mods) {
  var m = mods || {}, i, k;
  RUN_STATS.cards += 1;
  var cntMap = cfg['每局红包数'] || DEFAULT_CONFIG['每局红包数'];
  var keys = [], vals = [];
  for (k in cntMap) {
    if (!cntMap.hasOwnProperty(k)) continue;
    if (String(parseInt(k, 10)) === k && typeof cntMap[k] === 'number') keys.push(k);
  }
  if (!keys.length) { keys = ['0','1','2','3']; cntMap = {'0':15,'1':15,'2':55,'3':15}; }
  var bias = parseFloat(m.red_bias || 1.0);
  var win = parseFloat(m.win_mult || 1.0);
  var emptyMult = m.empty_zero ? 0 : parseFloat(m.empty_mult || 1.0);
  for (i = 0; i < keys.length; i++) {
    k = keys[i];
    var n = parseInt(k, 10), w = parseFloat(cntMap[k]) || 0;
    if (n === 0) w *= emptyMult;
    else if (n <= 1) w *= win / bias;
    else if (n === 2) w *= win;
    else w *= win * bias;
    vals.push(Math.max(0, w));
  }
  var total = 0;
  for (i = 0; i < vals.length; i++) total += vals[i];
  if (total <= 0) for (i = 0; i < keys.length; i++) vals[i] = parseInt(keys[i], 10) > 0 ? 1 : 0;
  var nRed = clamp(parseInt(weightedPick(keys, vals), 10) || 0, 0, N_CELLS);
  if (m.double_dip && Math.random() < 0.5) nRed = Math.min(N_CELLS, nRed + 1);
  var forceBig = false;
  if (nRed === 0) {
    RUN_STATS.empty_streak += 1;
    if (m.pity && RUN_STATS.empty_streak >= 3) {
      nRed = 1; forceBig = true; RUN_STATS.empty_streak = 0;
    }
  } else RUN_STATS.empty_streak = 0;
  var je = parseInt(m.jackpot_every || 0, 10);
  if (je > 0 && RUN_STATS.cards % je === 0) { nRed = Math.max(1, nRed); forceBig = true; }
  if (m.guarantee_big && nRed === 0) { nRed = 1; forceBig = true; }

  var reds = cfg['红包金额档'] || DEFAULT_CONFIG['红包金额档'];
  var order = [];
  for (i = 0; i < reds.length; i++) order.push(i);
  order.sort(function (a, b) { return parseInt(reds[a]['金额'],10) - parseInt(reds[b]['金额'],10); });
  var smallW = parseFloat(m.small_weight || 1.0), bigW = parseFloat(m.big_weight || 1.0);
  var moneyMult = parseFloat(m.money_mult || 1.0), rpCap = parseFloat(m.rp_cap || 1.0);
  var tierUp = parseFloat(m.tier_up || 0.0), rw = [];
  for (i = 0; i < reds.length; i++) {
    var amt = parseInt(reds[i]['金额'], 10), w2 = parseFloat(reds[i]['权重']) || 0;
    if (amt <= 20) w2 *= smallW; else if (amt >= 100) w2 *= bigW;
    rw.push(Math.max(0, w2));
  }
  var idxs = [];
  for (i = 0; i < reds.length; i++) idxs.push(i);
  var cells = [];
  for (i = 0; i < nRed; i++) {
    var pick = parseInt(weightedPick(idxs, rw), 10);
    if (forceBig && i === 0) pick = order[order.length - 1];
    else if (tierUp > 0 && Math.random() < tierUp) {
      var oi = order.indexOf(pick);
      pick = order[Math.min(order.length - 1, oi + 1)];
    }
    var money = parseInt(reds[pick]['金额'], 10);
    if (money >= 1000) money = Math.round(money * rpCap);
    cells.push({img:RED_IMG, money:Math.max(1, Math.round(money * moneyMult))});
  }
  var others = cfg['不加钱图案'] || DEFAULT_CONFIG['不加钱图案'], ow = [];
  for (i = 0; i < others.length; i++) ow.push(others[i]['权重']);
  for (i = nRed; i < N_CELLS; i++) cells.push({img:weightedPick(others, ow)['图片'], money:0});
  for (i = cells.length - 1; i > 0; i--) {          // Fisher-Yates
    var j = Math.floor(Math.random() * (i + 1)), t = cells[i]; cells[i] = cells[j]; cells[j] = t;
  }
  return cells;
}
function upgradeMods(bought) {
  var m = {money_mult:1.0, big_weight:1.0, small_weight:1.0,
    red_bias:1.0, win_mult:1.0, empty_mult:1.0, empty_zero:false,
    tier_up:0.0, rp_cap:1.0, pity:false, jackpot_every:0,
    guarantee_big:false, double_dip:false,
    brush_mult:1.0, instant:false,
    line_scratch:false, half_auto:false, peek:0,
    card_cost_mult:1.0, cashback:0.0, flat_bonus:0.0,
    free_every:0, mint_ratio:0.0, auto_redeem:false, auto_buy:false,
    passive:0.0, passive_mult:1.0, scratch_income:false, final:false};
  var mulKeys = {money_mult:1, big_weight:1, small_weight:1, red_bias:1,
    win_mult:1, empty_mult:1, rp_cap:1, brush_mult:1,
    card_cost_mult:1, passive_mult:1};
  var addKeys = {cashback:1, flat_bonus:1, tier_up:1, mint_ratio:1, passive:1};
  var everyKeys = {free_every:1, jackpot_every:1, peek:1};
  for (var b = 0; b < bought.length; b++) {
    var eff = EFFECT_MAP[bought[b]];
    if (!eff) continue;
    for (var k in eff) {
      if (!eff.hasOwnProperty(k)) continue;
      var v = eff[k];
      if (mulKeys[k]) m[k] *= parseFloat(v);
      else if (addKeys[k]) m[k] += parseFloat(v);
      else if (everyKeys[k]) m[k] = Math.max(m[k], parseInt(v, 10));
      else m[k] = !!v || !!m[k];
    }
  }
  m.tier_up = Math.min(1.0, m.tier_up);
  return m;
}
function newSlot() { return {'总资产':INITIAL_MONEY, '已购节点':[], '待用卡':0}; }
function sanitizeSlot(ext) {
  var d = newSlot();
  if (ext && typeof ext === 'object') {
    var v = ext['总资产'];
    if (v !== null && v !== undefined && !isNaN(parseInt(v, 10))) d['总资产'] = Math.max(0, parseInt(v, 10));
    var lst = ext['已购节点'];
    if (Array.isArray(lst)) {
      d['已购节点'] = [];
      for (var i = 0; i < lst.length; i++) {
        var nid = lst[i];
        if (typeof nid === 'string' && NODE_BY_ID[nid]) d['已购节点'].push(nid);
        if (typeof nid === 'string' && LEGACY_NODE_COST[nid] !== undefined)
          d['总资产'] += LEGACY_NODE_COST[nid];   // 旧升级按原价退款
      }
      // 新表 M00 为免费根节点：旧存档从 M01 起，自动补齐避免前置链断裂
      var hasM = false;
      for (var j = 0; j < d['已购节点'].length; j++)
        if (d['已购节点'][j].charAt(0) === 'M' && d['已购节点'][j] !== 'M00') hasM = true;
      if (NODE_BY_ID['M00'] && hasM && d['已购节点'].indexOf('M00') < 0)
        d['已购节点'].push('M00');
    }
    var dec = ext['待用卡'];
    if (dec !== null && dec !== undefined && !isNaN(parseInt(dec, 10))) d['待用卡'] = clamp(parseInt(dec, 10), 0, DECK_MAX);
  }
  return d;
}

// ------------------------------------------------------------------ 状态
var canvas = null, ctx = null, cw = 0, ch = 0, dpr = 1;
var L = {};                       // 布局
var S = {
  view:'DESK', slot:1, wallet:INITIAL_MONEY, bought:[],
  cards:[], curCard:null, activeId:0, nextCardId:1, dragCard:null,
  mods:null, price:DEFAULT_CARD_PRICE, pending:0,
  cells:[], opened:{}, mask:null, maskW:0, maskH:0, cellCount:[],
  baseCanvas:null, coverCanvas:null, coverCtx:null, rects:[], UP:1,
  brushR:6, instant:false, dirty:false,
  saveState:null, cfg:DEFAULT_CONFIG, resetArm:{slot:0, until:0},
  selNode:null, treeMsg:{text:'', until:0}, flash:{text:'', until:0},
  flashBtn:0, muted:false, pointer:{x:-1, y:-1},
  started:false, treeBranch:'M',
  camX:0, camY:-200, zoom:0.13, treeDrag:null, visibleNodes:[],
  lastClick:0, passiveTick:0, swipe:null
};
var dragging = false, scratching = false, moved = false;
var dragOff = {x:0, y:0}, dragStart = {x:0, y:0};
var bgm = null, sfxEl = null, actx = null, sfxBuf = null, sfxGain = 1.8, bgmVol = 0.30;
var bootError = '';

// ------------------------------------------------------------------ 存档 / 配置桥
function bridge() { return (typeof window !== 'undefined' && window.Android) ? window.Android : null; }
function readBridge(name) {
  var b = bridge();
  if (!b) return '';
  try { return b[name]() || ''; } catch (e) { return ''; }
}
function loadState() {
  var txt = readBridge('loadSave');
  if (!txt) { try { txt = localStorage.getItem('zgyz_save') || ''; } catch (e) {} }
  var state = {'当前存档':1, '存档位':[newSlot(), newSlot(), newSlot()]};
  if (txt) {
    try {
      var ext = JSON.parse(txt);
      if (ext && typeof ext === 'object') {
        if (ext['当前存档'] !== undefined) state['当前存档'] = clamp(parseInt(ext['当前存档'], 10) || 1, 1, SAVE_SLOTS);
        if (Array.isArray(ext['存档位'])) {
          for (var i = 0; i < Math.min(SAVE_SLOTS, ext['存档位'].length); i++)
            state['存档位'][i] = sanitizeSlot(ext['存档位'][i]);
        } else {
          state['存档位'][0] = sanitizeSlot(ext);
        }
      }
    } catch (e) { bootError = 'save: ' + e.message; }
  }
  S.saveState = state;
  S.slot = state['当前存档'];
  var cur = state['存档位'][S.slot - 1];
  S.wallet = cur['总资产']; S.bought = cur['已购节点'].slice();
  S.mods = upgradeMods(S.bought);
  refreshPrice();
  rebuildCards(cur['待用卡']);   // 存档里的「待用卡」直接铺到桌面（无卡堆）
}
function refreshPrice() {
  var base = Math.max(0, parseInt(S.cfg['买卡价格'], 10) || 0);
  S.price = Math.max(0, Math.round(base * ((S.mods && S.mods.card_cost_mult) || 1)));
}
function loadConfig() {
  var txt = readBridge('loadConfig');
  if (txt) {
    try {
      var ext = JSON.parse(txt);
      if (ext && ext['每局红包数'] && ext['红包金额档'] && ext['不加钱图案']) S.cfg = ext;
    } catch (e) {}
  }
  refreshPrice();
  bgmVol = clamp(parseFloat(S.cfg['背景音乐音量']) || 0.30, 0, 1);
  sfxGain = clamp(parseFloat(S.cfg['音效增益']) || 1.8, 1, 3);
}
function saveGame() {
  var cur = {'总资产':Math.round(S.wallet), '已购节点':S.bought.slice(), '待用卡':S.cards.length};
  S.saveState['当前存档'] = S.slot;
  S.saveState['存档位'][S.slot - 1] = cur;
  var txt = JSON.stringify(S.saveState);
  var b = bridge();
  if (b) { try { b.writeSave(txt); } catch (e) {} }
  else { try { localStorage.setItem('zgyz_save', txt); } catch (e) {} }
}
function say(text, ms) { S.flash.text = text; S.flash.until = now() + (ms || 1500); }

// ------------------------------------------------------------------ 兑换码弹窗（DOM 输入层）
function codeEl(id) { return document.getElementById(id); }
function codeLayerOpen() {
  var l = codeEl('codeLayer');
  return !!l && l.style.display === 'flex';
}
function showCodeDialog() {
  var l = codeEl('codeLayer'), inp = codeEl('codeInput');
  if (!l || !inp) return;
  l.style.display = 'flex';
  inp.value = '';
  var e = codeEl('codeErr'); if (e) e.textContent = '';
  setTimeout(function () { try { inp.focus(); } catch (err) {} }, 30);
}
function hideCodeDialog() {
  var l = codeEl('codeLayer');
  if (l) l.style.display = 'none';
}
function redeemCode() {
  var inp = codeEl('codeInput');
  if (DEV_CODES[normCode(inp ? inp.value : '')]) {
    S.wallet = DEV_MONEY; saveGame(); hideCodeDialog();
    say('兑换成功：开发者模式已开启，总资产 ∞（买卡 / 升级不花钱）', 3200);
  } else {
    var e = codeEl('codeErr'); if (e) e.textContent = '兑换码无效，请重新输入';
    say('兑换码无效，请重新输入', 1600);
  }
}
function bindCodeDialog() {
  var ok = codeEl('codeOk'), cancel = codeEl('codeCancel'), inp = codeEl('codeInput');
  if (ok) ok.addEventListener('click', redeemCode);
  if (cancel) cancel.addEventListener('click', hideCodeDialog);
  if (inp) inp.addEventListener('keydown', function (ev) {
    if (ev.isComposing) return;                  // 中文输入法组字期间不提交
    if (ev.keyCode === 13 || ev.key === 'Enter') { ev.preventDefault(); redeemCode(); }
  });
}

// ------------------------------------------------------------------ 音频
function safePlay(a) {
  try { var p = a.play(); if (p && p['catch']) p['catch'](function () {}); } catch (e) {}
}
function initAudio() {
  try {
    bgm = new Audio('audio/bgm.mp3'); bgm.loop = true; bgm.volume = bgmVol;
    sfxEl = new Audio('audio/sfx.mp3'); sfxEl.volume = 1.0;
  } catch (e) { bgm = null; sfxEl = null; }
}
function unlockAudio() {
  if (S.started) return;
  S.started = true;
  try {
    if (bgm && !S.muted) safePlay(bgm);
    var AC = window.AudioContext || window.webkitAudioContext;
    if (AC && !actx) {
      actx = new AC();
      var b64 = readBridge('getSfxBase64');
      if (b64) {
        var bin = atob(b64), arr = new Uint8Array(bin.length);
        for (var i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
        actx.decodeAudioData(arr.buffer,
          function (buf) { sfxBuf = buf; },
          function () { sfxBuf = null; });
      }
    }
  } catch (e) {}
}
function playSfx() {
  if (S.muted) return;
  try {
    if (actx && sfxBuf) {
      if (actx.state === 'suspended') actx.resume();
      var src = actx.createBufferSource(), g = actx.createGain();
      src.buffer = sfxBuf; g.gain.value = sfxGain;
      src.connect(g); g.connect(actx.destination); src.start();
    } else if (sfxEl) { sfxEl.currentTime = 0; safePlay(sfxEl); }
  } catch (e) {}
}
function toggleSound() {
  S.muted = !S.muted;
  try { if (bgm) { if (S.muted) bgm.pause(); else safePlay(bgm); } } catch (e) {}
  say(S.muted ? '音乐已关闭' : '音乐已开启', 1200);
}

// ------------------------------------------------------------------ 布局
function setupCanvas() {
  cw = canvas.clientWidth || window.innerWidth;
  ch = canvas.clientHeight || window.innerHeight;
  dpr = Math.min(2, window.devicePixelRatio || 1);
  canvas.width = Math.round(cw * dpr);
  canvas.height = Math.round(ch * dpr);
  SW = clamp(Math.round(720 * cw / Math.max(1, ch)), 760, 1500);
}
function computeLayout() {
  var s = Math.min(cw / SW, ch / SH);
  L.scale = s; L.ox = (cw - SW * s) / 2; L.oy = (ch - SH * s) / 2;
  L.TOP_H = Math.max(48, Math.floor(SH * 0.095));
  L.BOT_H = Math.max(34, Math.floor(SH * 0.070));
  L.SIDE_W = Math.max(104, Math.floor(SW * 0.175));
  L.bodyY = L.TOP_H; L.bodyH = SH - L.TOP_H - L.BOT_H;
  L.left = mk(0, L.bodyY, L.SIDE_W, L.bodyH);
  L.desk = mk(L.SIDE_W, L.bodyY, SW - 2 * L.SIDE_W, L.bodyH);
  L.right = mk(SW - L.SIDE_W, L.bodyY, L.SIDE_W, L.bodyH);

  L.cardH = Math.floor(L.bodyH * 0.90); L.cardW = Math.floor(L.cardH * 2 / 3);
  var upCand = [Math.floor(TARGET_W / 32), Math.floor(L.cardW / 32), Math.floor(L.cardH / 48)];
  L.UP = Math.max(1, Math.min.apply(null, upCand));
  L.CARD_W = 32 * L.UP; L.CARD_H = 48 * L.UP;
  L.card = mk(Math.floor((SW - L.CARD_W) / 2),
              L.bodyY + Math.floor((L.bodyH - L.CARD_H) / 2), L.CARD_W, L.CARD_H);
  var sh = Math.floor(L.bodyH * 0.16), sw = Math.floor(sh * 2 / 3);  // 桌面小卡缩小（原 0.22）
  L.small = mk(CX(L.desk) - sw / 2, CY(L.desk) - sh / 2, sw, sh);
  L.baseBrush = Math.max(MIN_BRUSH, Math.floor(L.UP * BRUSH_SCALE));

  var bw = L.SIDE_W - 24, bh = Math.floor(bw / 2);
  L.buy = mk(L.left.x + 12, L.left.y + 14, bw, bh);
  var exW = Math.min(L.SIDE_W - 24, Math.floor(L.bodyH * 0.72 / 2)), exH = exW * 2;
  L.ex = mk(Math.floor(CX(L.right) - exW / 2), Math.floor(CY(L.right) - exH / 2 - 14), exW, exH);

  setFont(FONT.tab);
  var need = 0;
  for (var t = 0; t < TABS.length; t++) need = Math.max(need, ctx.measureText(TABS[t]).width);
  need += 20;
  L.tabW = Math.max(64, Math.min(104, Math.max(SW * 0.088, need)));
  L.tabH = L.TOP_H - 14;
  L.tabs = [];
  for (var i = 0; i < 3; i++) L.tabs.push(mk(8 + i * (L.tabW + 6), 7, L.tabW, L.tabH));
  L.btnW = clamp(SW * 0.125, 96, 130);
  L.btn = mk(SW - L.btnW - 10, 7, L.btnW, L.TOP_H - 14);
  L.snd = mk(L.btn.x - 96 - 8, 7, 96, L.TOP_H - 14);
  L.walletX = X2(L.tabs[2]) + 12;

  L.tree = mk(16, L.bodyY + 22, SW - 32, L.bodyH - 138);
  L.descBox = mk(16, SH - L.BOT_H - 104, SW - 32, 96);
  L.tabH2 = 30;
  L.nodeSize = 34;
  var gap2 = 6;
  var btw = Math.floor((L.tree.w - 16 - (BRANCHES.length - 1) * gap2) / BRANCHES.length);
  L.branchTabs = [];
  for (var bi = 0; bi < BRANCHES.length; bi++)
    L.branchTabs.push(mk(L.tree.x + 8 + bi * (btw + gap2), L.tree.y + 6, btw, L.tabH2));
  var vtop = L.tree.y + L.tabH2 + 10;
  L.treeView = mk(L.tree.x + 6, vtop, L.tree.w - 12, Y2(L.tree) - vtop - 6);
  L.branchCount = {};
  for (var ci = 0; ci < BRANCHES.length; ci++) L.branchCount[BRANCHES[ci].key] = 0;
  for (var ni = 0; ni < UPGRADE_NODES.length; ni++)
    if (L.branchCount[UPGRADE_NODES[ni].branch] !== undefined)
      L.branchCount[UPGRADE_NODES[ni].branch]++;
  // 大图世界包围盒
  L.worldMinX = Infinity; L.worldMaxX = -Infinity;
  L.worldMinY = Infinity; L.worldMaxY = -Infinity;
  for (var wi = 0; wi < UPGRADE_NODES.length; wi++) {
    var wn = UPGRADE_NODES[wi];
    L.worldMinX = Math.min(L.worldMinX, wn.wx - L.nodeSize);
    L.worldMaxX = Math.max(L.worldMaxX, wn.wx + L.nodeSize * 2);
    L.worldMinY = Math.min(L.worldMinY, wn.wy - L.nodeSize);
    L.worldMaxY = Math.max(L.worldMaxY, wn.wy + L.nodeSize * 2);
  }
  L.setBox = mk(16, L.bodyY + 22, SW - 32, L.bodyH - 40);
  L.codeBtn = mk(X2(L.setBox) - 132, L.setBox.y + 8, 118, 32);
  var gap = 14, cardW = Math.floor((L.setBox.w - 2 * gap) / 3);
  var cardH = Math.max(180, Math.min(300, L.setBox.h - 92));
  var cardTop = L.setBox.y + 74 + Math.max(0, Math.floor((L.setBox.h - 92 - cardH) / 2));
  L.slotCards = [];
  for (var k = 0; k < SAVE_SLOTS; k++) {
    var r = mk(L.setBox.x + k * (cardW + gap), cardTop, cardW, cardH);
    var ibw = r.w - 28, ibh = clamp(Math.floor(r.h * 0.17), 28, 40);
    L.slotCards.push({
      card:r,
      sw:mk(Math.floor(CX(r) - ibw / 2), r.y + r.h - 2 * ibh - 20, ibw, ibh),
      rs:mk(Math.floor(CX(r) - ibw / 2), r.y + r.h - ibh - 10, ibw, ibh)
    });
  }

  L.txtBuyY = Y2(L.buy) + 12;
  L.txtSubY = L.txtBuyY + FONT.tag * 1.2 + 6;
  L.priceY = L.txtSubY + FONT.sub * 1.2 + 4;
  // 左栏只剩「购买」按钮 + 桌面张数说明；买到的卡全在桌上
  L.deckLabelY = L.priceY + FONT.sub * 1.2 + 8;
  L.deckTop = L.deckLabelY + FONT.sub * 1.2 + 10;
}

function treeWorldToScreen(wx, wy) {
  return {x: CX(L.treeView) + (wx - S.camX) * S.zoom,
          y: CY(L.treeView) + (wy - S.camY) * S.zoom};
}
function treeClampCam() {
  S.camX = clamp(S.camX, L.worldMinX - 60, L.worldMaxX + 60);
  S.camY = clamp(S.camY, L.worldMinY - 60, L.worldMaxY + 60);
}
function treeFocusBranch(key) {
  // 放射式布局：取该分支所有节点的几何中心，便于一次看到整条枝
  var sx = 0, sy = 0, c = 0;
  for (var i = 0; i < UPGRADE_NODES.length; i++) {
    var n = UPGRADE_NODES[i];
    if (nodeBranch(n.id) !== key) continue;
    sx += n.wx; sy += n.wy; c++;
  }
  if (c) { S.camX = sx / c; S.camY = sy / c; treeClampCam(); }
  S.treeBranch = key; S.selNode = null;
}
function treeInitCam() {
  // 放射式布局：中心核在 (0,0)，对准中心即可看全树
  S.camX = 0; S.camY = -200;
}

// ------------------------------------------------------------------ 卡面 / 刮卡
function applyMods() {
  S.brushR = Math.max(MIN_BRUSH, Math.floor(L.baseBrush * (S.mods.brush_mult || 1.0)));
  S.instant = !!S.mods.instant;
  // 一刮一片(G16) 比 一指禅(G09) 更强且更靠后，后点亮时整行优先于整格
  S.lineScratch = !!S.mods.line_scratch;
  S.halfAuto = !!S.mods.half_auto;
}
function buildCard(prizes) {
  var W = L.CARD_W, H = L.CARD_H, UP = L.UP;
  S.rects = [];
  for (var i = 0; i < RECTS_NATIVE.length; i++) {
    var r = RECTS_NATIVE[i];
    S.rects.push(mk(r[0] * UP, r[1] * UP, (r[2] - r[0]) * UP, (r[3] - r[1]) * UP));
  }
  // 桌面多卡：奖品在买卡时就定好，第一次点开卡片才真正建卡面
  S.cells = prizes || rollPrizes(S.cfg, S.mods);
  S.opened = {}; S.pending = 0;

  var base = makeCanvas(W, H), b = base.getContext('2d');
  b.imageSmoothingEnabled = false;
  if (IMG.card_base) b.drawImage(IMG.card_base, 0, 0, W, H);
  var title = pixelText('恭喜发财', Math.max(6, Math.floor(W * 0.16 / 3)), '#ffd700', 3);
  b.drawImage(title, Math.floor((W - title.width) / 2),
              Math.max(4, Math.floor(S.rects[0].y * 0.42 - title.height / 2)));

  var minCW = 1e9, minCH = 1e9;
  for (i = 0; i < S.rects.length; i++) {
    minCW = Math.min(minCW, S.rects[i].w); minCH = Math.min(minCH, S.rects[i].h);
  }
  var minCell = Math.min(minCW, minCH);
  var iconSize = Math.max(12, Math.min(minCW - Math.floor(minCell * 0.14),
                                      minCH - Math.floor(minCell * 0.14) -
                                      Math.max(9, Math.floor(minCell * 0.20)) - 4));
  b.textBaseline = 'top';
  for (i = 0; i < S.rects.length; i++) {
    var r2 = S.rects[i], money = S.cells[i].money;
    var margin = Math.floor(Math.min(r2.w, r2.h) * 0.07);
    var mh = Math.max(9, Math.floor(Math.min(r2.w, r2.h) * 0.20));
    var mt = money > 0 ? ('+' + money) : '0';
    b.font = mh + 'px sans-serif';
    var tw = b.measureText(mt).width, maxw = r2.w - margin;
    if (tw > maxw) { mh = Math.max(7, Math.floor(mh * maxw / tw)); b.font = mh + 'px sans-serif'; tw = b.measureText(mt).width; }
    b.fillStyle = money > 0 ? '#ffeb78' : '#aaa08c';
    var my = Y2(r2) - margin - Math.ceil(mh * 1.25);
    b.fillText(mt, r2.x + (r2.w - tw) / 2, my);
    var key = (S.cells[i].img || '').replace(/\.png$/, '');
    var avail = Math.max(10, my - 4 - (r2.y + margin));
    drawNN(b, IMG[key], r2.x + (r2.w - iconSize) / 2,
           r2.y + margin + Math.max(0, (avail - iconSize) / 2), iconSize, iconSize);
  }
  S.baseCanvas = base;

  var cover = makeCanvas(W, H), c = cover.getContext('2d');
  c.fillStyle = GRAY;
  for (i = 0; i < S.rects.length; i++) {
    var rr = S.rects[i]; c.fillRect(rr.x, rr.y, rr.w, rr.h);
  }
  // 透视眼：随机若干格在蒙层挖「金框小窗」，能看见底下奖品。
  // 小窗只是预览，opened / mask 不变，仍需把该格刮开才结算。
  S.peeked = {};
  var peekN = Math.min(S.rects.length,
                       Math.max(0, parseInt((S.mods && S.mods.peek) || 0, 10)));
  if (peekN > 0) {
    var pool = [];
    for (var pp = 0; pp < S.rects.length; pp++) pool.push(pp);
    for (var pp2 = pool.length - 1; pp2 > 0; pp2--) {
      var pq = Math.floor(Math.random() * (pp2 + 1)), pt = pool[pp2];
      pool[pp2] = pool[pq]; pool[pq] = pt;
    }
    var lw = Math.max(1, Math.floor(UP / 2));
    for (var pk = 0; pk < peekN; pk++) {
      var q3 = S.rects[pool[pk]];
      c.clearRect(q3.x, q3.y, q3.w, q3.h);   // 整格透视：合成时露出 baseCanvas（图标+金额）
      c.fillStyle = '#ffcd3c';               // 金色像素边框 = 透视标记
      c.fillRect(q3.x, q3.y, q3.w, lw);
      c.fillRect(q3.x, q3.y + q3.h - lw, q3.w, lw);
      c.fillRect(q3.x, q3.y, lw, q3.h);
      c.fillRect(q3.x + q3.w - lw, q3.y, lw, q3.h);
      S.peeked[pool[pk]] = true;
    }
  }
  S.coverCanvas = cover; S.coverCtx = c;
  S.maskW = Math.floor(W / MASK_STEP) + 1; S.maskH = Math.floor(H / MASK_STEP) + 1;
  S.mask = new Uint8Array(S.maskW * S.maskH);
  S.cellCount = [];
  for (i = 0; i < S.rects.length; i++) {
    var q = S.rects[i], cnt = 0;
    for (var my2 = Math.floor(q.y / MASK_STEP); my2 <= Math.floor((Y2(q) - 1) / MASK_STEP); my2++)
      for (var mx2 = Math.floor(q.x / MASK_STEP); mx2 <= Math.floor((X2(q) - 1) / MASK_STEP); mx2++) cnt++;
    S.cellCount.push(cnt);
  }
  S.dirty = false;
}
function openCell(i) {
  if (S.opened[i]) return;
  S.opened[i] = true;
  var r = S.rects[i];
  S.coverCtx.clearRect(r.x, r.y, r.w, r.h);
  for (var my = Math.floor(r.y / MASK_STEP); my <= Math.floor((Y2(r) - 1) / MASK_STEP); my++)
    for (var mx = Math.floor(r.x / MASK_STEP); mx <= Math.floor((X2(r) - 1) / MASK_STEP); mx++)
      if (my >= 0 && my < S.maskH && mx >= 0 && mx < S.maskW) S.mask[my * S.maskW + mx] = 1;
  S.pending += S.cells[i].money;
  S.dirty = true;
}
function autoOpen(count) {
  for (var i = 0; i < Math.min(count, S.rects.length); i++)
    if (!S.opened[i]) openCell(i);
  S.dirty = true;
}
function checkOpen(i) {
  if (S.opened[i]) return;
  var r = S.rects[i], cnt = 0;
  for (var my = Math.floor(r.y / MASK_STEP); my <= Math.floor((Y2(r) - 1) / MASK_STEP); my++)
    for (var mx = Math.floor(r.x / MASK_STEP); mx <= Math.floor((X2(r) - 1) / MASK_STEP); mx++)
      if (my >= 0 && my < S.maskH && mx >= 0 && mx < S.maskW && S.mask[my * S.maskW + mx]) cnt++;
  if (cnt / Math.max(1, S.cellCount[i]) >= OPEN_THRESHOLD) openCell(i);
}
function scratch(x, y) {
  var r = S.brushR;
  if (S.instant || S.lineScratch) {
    var hitIdx = -1;
    for (var h = 0; h < S.rects.length; h++) {
      var qh = S.rects[h];
      if (x >= qh.x && x <= X2(qh) && y >= qh.y && y <= Y2(qh)) { hitIdx = h; break; }
    }
    if (hitIdx >= 0) {
      if (S.lineScratch) {
        var start = Math.floor(hitIdx / COLS) * COLS;   // 一刮一片：整行
        for (var t = start; t < Math.min(S.rects.length, start + COLS); t++)
          if (!S.opened[t]) openCell(t);
      } else if (!S.opened[hitIdx]) openCell(hitIdx);  // 一指禅：整格
    }
    S.dirty = true; return;
  }
  var c = S.coverCtx;
  c.save(); c.globalCompositeOperation = 'destination-out';
  c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.fill(); c.restore();
  S.dirty = true;
  for (var j = 0; j < S.rects.length; j++) {
    var q2 = S.rects[j];
    if (x + r < q2.x || x - r > X2(q2) || y + r < q2.y || y - r > Y2(q2)) continue;
    if (S.opened[j]) continue;
    for (var my = Math.floor((y - r) / MASK_STEP); my <= Math.floor((y + r) / MASK_STEP); my++) {
      if (my < 0 || my >= S.maskH) continue;
      for (var mx = Math.floor((x - r) / MASK_STEP); mx <= Math.floor((x + r) / MASK_STEP); mx++) {
        if (mx < 0 || mx >= S.maskW || S.mask[my * S.maskW + mx]) continue;
        var cx = mx * MASK_STEP + MASK_STEP / 2, cy = my * MASK_STEP + MASK_STEP / 2;
        if ((cx - x) * (cx - x) + (cy - y) * (cy - y) <= r * r) S.mask[my * S.maskW + mx] = 1;
      }
    }
    checkOpen(j);
  }
}

// ------------------------------------------------------------------ 玩法
// ------------------------------------------------------------------ 桌面多卡
var CARD_FIELDS = ['pending','cells','opened','mask','maskW','maskH','cellCount',
  'baseCanvas','coverCanvas','coverCtx','rects','UP','brushR','instant',
  'lineScratch','halfAuto','peeked','dirty'];
function storeCard() {
  if (!S.curCard) return;
  var st = {};
  for (var i = 0; i < CARD_FIELDS.length; i++) st[CARD_FIELDS[i]] = S[CARD_FIELDS[i]];
  S.curCard.st = st; S.curCard.pending = S.pending;
}
function useCard(card, rebuild) {
  storeCard();                                   // 旧卡的刮开进度回写
  S.curCard = card || null; S.activeId = card ? card.id : 0;
  if (!card) return;
  if (card.st && !rebuild) {
    for (var i = 0; i < CARD_FIELDS.length; i++) S[CARD_FIELDS[i]] = card.st[CARD_FIELDS[i]];
  } else {
    card.st = null; card.pending = 0;
    buildCard(card.prizes); applyMods(); storeCard();
  }
}
function layoutCards(focus) {
  var n = S.cards.length;
  if (!n) return;
  var pad = 12, gap = 8, best = null;
  for (var cols = 1; cols <= Math.min(n, 12); cols++) {
    var rows = Math.ceil(n / cols);
    var w1 = (L.desk.w - 2 * pad - (cols - 1) * gap) / cols;
    var h1 = (L.desk.h - 2 * pad - (rows - 1) * gap) / rows;
    var w = Math.min(L.small.w, w1, h1 * 2 / 3);
    if (w >= 18 && (!best || w > best[2])) best = [cols, rows, w];
  }
  if (!best) best = [Math.min(n, 12), Math.ceil(n / 12), 18];
  var cc = best[0], rr = best[1];
  var cw2 = Math.max(18, Math.floor(best[2])), ch2 = Math.max(27, Math.floor(cw2 * 1.5));
  var totalW = cc * cw2 + (cc - 1) * gap, totalH = rr * ch2 + (rr - 1) * gap;
  var x0 = CX(L.desk) - totalW / 2, y0 = CY(L.desk) - totalH / 2;
  // 格子按「距桌面中心」由近到远排序，focus（新买的卡）占最近的一格
  var cells = [];
  for (var k = 0; k < cc * rr; k++) {
    var row = Math.floor(k / cc), col = k % cc;
    var gx = x0 + col * (cw2 + gap) + cw2 / 2 - CX(L.desk);
    var gy = y0 + row * (ch2 + gap) + ch2 / 2 - CY(L.desk);
    cells.push([gx * gx + gy * gy, k]);
  }
  cells.sort(function (a, b) { return a[0] - b[0]; });
  var arrange = S.cards.slice();
  if (focus && arrange.indexOf(focus) >= 0) {
    arrange = [focus].concat(arrange.filter(function (c) { return c !== focus; }));
  }
  for (var j = 0; j < arrange.length; j++) {
    var cell = cells[j][1], r = arrange[j].rect;
    r.w = cw2; r.h = ch2;
    r.x = Math.floor(x0 + (cell % cc) * (cw2 + gap));
    r.y = Math.floor(y0 + Math.floor(cell / cc) * (ch2 + gap));
  }
}
function newCard(prizes) {
  return {id:S.nextCardId++, rect:mk(0, 0, L.small.w, L.small.h),
          prizes:prizes || rollPrizes(S.cfg, S.mods), st:null, pending:0};
}
function addCard(prizes) {
  var c = newCard(prizes);
  S.cards.push(c); layoutCards(c);   // 买一张就自动整理，新卡落桌面正中
  if (!S.curCard) useCard(c);
  return c;
}
function rebuildCards(n) {
  var cnt = clamp(parseInt(n, 10) || 0, 0, DECK_MAX);
  S.cards = []; S.curCard = null; S.activeId = 0; S.dragCard = null;
  for (var i = 0; i < cnt; i++) S.cards.push(newCard());
  layoutCards();
  useCard(S.cards.length ? S.cards[0] : null);
}
function removeCard(card) {
  var idx = S.cards.indexOf(card);
  if (idx >= 0) S.cards.splice(idx, 1);
  if (S.curCard === card) useCard(S.cards.length ? S.cards[0] : null);
  layoutCards();
}
function totalPending() {
  var s = 0;
  for (var i = 0; i < S.cards.length; i++)
    s += (S.cards[i] === S.curCard) ? S.pending : (S.cards[i].pending || 0);
  return s;
}
function buyCard() {
  if (S.cards.length >= DECK_MAX) { say('桌面已放满（' + DECK_MAX + ' 张），先兑换几张'); return; }
  loadConfig();
  RUN_STATS.bought += 1;
  var fe = parseInt(S.mods.free_every || 0, 10);
  var free = fe > 0 && RUN_STATS.bought % fe === 0;   // 免费午餐
  var cost = free ? 0 : S.price;
  if (S.wallet < cost) { say('总资产不足，买卡需要 ' + cost); return; }
  spend(cost);
  var back = Math.floor(cost * (S.mods.cashback || 0));
  S.wallet += back;
  addCard(); applyMods(); saveGame(); playSfx();
  say((free ? '免费卡入手，已放上桌面（共 ' + S.cards.length + ' 张）'
            : '购买成功 -' + cost + '，已放上桌面（共 ' + S.cards.length + ' 张）') +
      (back ? '（返现 +' + back + '）' : ''));
}
function redeem(card) {
  // 随时兑换选中卡；拖某张到右侧则只结算那一张。0 元 / 没刮完都能收。
  card = card || S.curCard;
  if (!card || S.cards.indexOf(card) < 0) { say('桌上没有卡，点左侧「购买」买卡'); return; }
  if (S.curCard !== card) useCard(card);
  var raw = S.pending;
  var flat = Math.floor(S.mods.flat_bonus || 0);                  // 铜板叮当 / 点万物成金
  var mint = Math.floor(S.price * (S.mods.mint_ratio || 0));     // 印钞许可
  var p = raw + flat + mint;
  S.wallet += p;
  removeCard(card);
  S.view = 'DESK'; dragging = false; scratching = false; S.dragCard = null;
  if (S.mods.auto_buy && !S.cards.length && S.wallet >= S.price) {  // 自动买卡
    spend(S.price);
    S.wallet += Math.floor(S.price * (S.mods.cashback || 0));
    addCard();
  }
  saveGame();
  var extra = (flat + mint) ? '（固定 +' + (flat + mint) + (mint ? '，印钞 +' + mint : '') + '）' : '';
  if (p > 0) {
    playSfx();
    say('兑换成功  +' + p + extra + '  总资产 ' + fmtMoney(S.wallet) +
        '  ·  桌面还剩 ' + S.cards.length + ' 张', 1900);
  } else {
    say('本张没中奖，已收卡（桌面还剩 ' + S.cards.length + ' 张）', 1900);
  }
}
function doReset() {
  // 重开：把选中卡换成一张全新的，总资产与其它卡不变
  if (!S.curCard) { say('桌上没有卡，点左侧「购买」买卡'); return; }
  var c = S.curCard;
  c.prizes = rollPrizes(S.cfg, S.mods); c.st = null; c.pending = 0;
  useCard(c, true);
  S.flashBtn = now() + 800;
  say('已重开：选中卡换了一张新的（总资产保留）');
}
function switchSlot(i) {
  if (i === S.slot) { say('已经是存档 ' + i + ' 了', 1600); return; }
  saveGame();
  S.slot = i;
  var d = S.saveState['存档位'][i - 1];
  S.wallet = d['总资产']; S.bought = d['已购节点'].slice();
  S.mods = upgradeMods(S.bought); applyMods(); refreshPrice();
  rebuildCards(d['待用卡']);
  S.selNode = null; S.treeBranch = 'M'; treeInitCam();
  S.resetArm = {slot:0, until:0};
  saveGame();
  say('已切换到存档 ' + i + '：总资产 ' + fmtMoney(S.wallet) + '，升级 ' + S.bought.length +
      ' 项，桌面 ' + S.cards.length + ' 张', 2300);
}
function requestResetSlot(i) {
  var t = now();
  if (S.resetArm.slot === i && t < S.resetArm.until) {
    S.resetArm = {slot:0, until:0}; resetSlot(i);
  } else {
    S.resetArm = {slot:i, until:t + 3500};
    say('再点一次「重置此档」确认清空存档 ' + i + '（不可撤销）', 3400);
  }
}
function resetSlot(i) {
  S.saveState['存档位'][i - 1] = newSlot();
  if (i === S.slot) {
    S.wallet = RESET_MONEY; S.bought = [];
    S.mods = upgradeMods(S.bought); applyMods();
    loadConfig(); refreshPrice(); rebuildCards(0);
  }
  saveGame();
  say('存档 ' + i + ' 已重置：总资产 ' + RESET_MONEY + '，升级与桌面卡清空', 2600);
}
function canBuy(node) {
  if (S.bought.indexOf(node.id) >= 0) return '已点亮';
  if (!branchUnlocked(node.branch, S.bought)) {
    if (node.branch === 'F') {
      var pf = branchProgress(S.bought);
      return '终极节点需 M60 且四枝全满（刮力 ' + pf.G1 + '/60 手气 ' + pf.L2 +
             '/60 进财 ' + pf.R1 + '/60 聚宝 ' + pf.R2 + '/60）';
    }
    return '本枝入口未解锁：需先点亮中轴里程碑 M12 / M20 / M24 / M30';
  }
  var miss = [], i;
  for (i = 0; i < node.prereq.length; i++)
    if (S.bought.indexOf(node.prereq[i]) < 0) miss.push(NODE_BY_ID[node.prereq[i]].name);
  if (miss.length) return '前置未点亮：' + miss.join('、');
  if (S.wallet < node.cost) return '总资产不足，还差 ' + (node.cost - S.wallet);
  return '';
}
function buyUpgrade(node) {
  var reason = canBuy(node);
  if (reason) { S.treeMsg = {text:reason, until:now() + 1800}; say(reason, 1800); return; }
  spend(node.cost); S.bought.push(node.id);
  S.mods = upgradeMods(S.bought); applyMods(); refreshPrice();
  for (var ci = 0; ci < S.cards.length; ci++) {   // 已点开的卡也立刻享受新笔刷 / 整格
    var cst = S.cards[ci].st;
    if (cst) {
      cst.brushR = S.brushR; cst.instant = S.instant;
      cst.lineScratch = S.lineScratch; cst.halfAuto = S.halfAuto;
    }
  }
  saveGame(); playSfx();
  var msg = S.mods.final ? ('点亮「' + node.name + '」  -' + node.cost + ' 元  ·  恭喜发财，已通关！')
                         : ('点亮「' + node.name + '」  -' + node.cost + ' 元');
  S.treeMsg = {text:msg, until:now() + 1800};
  say(msg, 1800);
}

// ------------------------------------------------------------------ 绘制工具
function setFont(px) { ctx.font = Math.round(px) + 'px sans-serif'; }
function label(str, x, y, px, color, align) {
  setFont(px); ctx.fillStyle = color; ctx.textBaseline = 'top';
  ctx.textAlign = align || 'left'; ctx.fillText(str, x, y); ctx.textAlign = 'left';
  return ctx.measureText(str).width;
}
function centerText(str, cx, y, px, color) {
  setFont(px);
  var w = ctx.measureText(str).width;
  label(str, cx - w / 2, y, px, color);
  return w;
}
function fitFontPx(str, maxw, start) {
  var p = start;
  while (p > 10) { setFont(p); if (ctx.measureText(str).width <= maxw) return p; p -= 1; }
  return 10;
}
function box(r, fill, stroke, lw) {
  if (fill) { ctx.fillStyle = fill; ctx.fillRect(r.x, r.y, r.w, r.h); }
  if (stroke) {
    ctx.strokeStyle = stroke; ctx.lineWidth = lw || 2;
    ctx.strokeRect(r.x + (lw || 2) / 2, r.y + (lw || 2) / 2, r.w - (lw || 2), r.h - (lw || 2));
  }
}
function goldFrame(r, color, w) {
  var d = (w || 2) + 2;
  box(inflate(r, d), null, color || '#ffcd3c', w || 2);
}
function drawFlash(y) {
  if (now() >= S.flash.until || !S.flash.text) return;
  var px = fitFontPx(S.flash.text, L.desk.w - 36, FONT.msg);
  setFont(px);
  var w = ctx.measureText(S.flash.text).width + 28, h = px * 1.3 + 14;
  var r = mk(CX(L.desk) - w / 2, (y === undefined ? L.bodyY + 10 : y), w, h);
  box(r, '#23160e', '#ffcd3c', 2);
  centerText(S.flash.text, CX(r), r.y + 7, px, '#fff0aa');
}
function drawTopbar() {
  box(mk(0, 0, SW, L.TOP_H), '#1e120c');
  for (var i = 0; i < L.tabs.length; i++) {
    var r = L.tabs[i];
    drawNN(ctx, IMG.tab, r.x, r.y, r.w, r.h);
    var active = (i === 0 && S.view !== 'TREE' && S.view !== 'SETTINGS') ||
                 (i === 1 && S.view === 'TREE') || (i === 2 && S.view === 'SETTINGS');
    box(r, null, active ? '#ffcd3c' : '#5f4b37', active ? 3 : 2);
    centerText(TABS[i], CX(r), CY(r) - FONT.tab * 0.62, FONT.tab, '#37281e');
  }
  label('总资产: ' + fmtMoney(S.wallet) + '   档' + S.slot, L.walletX, 5, FONT.total, '#ffdc50');
  label('待兑换(总): ' + totalPending(), L.walletX,
        7 + FONT.total * 1.2, FONT.total, '#cdc8a5');

  box(L.snd, '#244660', '#78c8eb', 2);
  centerText(S.muted ? '音乐 关' : '音乐 开', CX(L.snd),
             CY(L.snd) - FONT.sub * 0.62, FONT.sub, S.muted ? '#a5aaaf' : '#ebf8ff');
  var flashing = now() < S.flashBtn;
  box(L.btn, flashing ? '#288c46' : '#aa1e1e', '#ffcd3c', 2);
  centerText(flashing ? '已重开' : '重开', CX(L.btn), CY(L.btn) - FONT.btn * 0.62,
             FONT.btn, '#fff5c8');
}
function drawBottom(hint) {
  box(mk(0, SH - L.BOT_H, SW, L.BOT_H), '#1e120c');
  var px = fitFontPx(hint, SW - 28, FONT.hint);
  label(hint, 14, SH - L.BOT_H + (L.BOT_H - px * 1.2) / 2, px, '#fff5dc');
}

// ------------------------------------------------------------------ 各视图
function drawDesk() {
  box(mk(0, 0, SW, SH), '#261810');
  box(mk(0, 0, SW, L.TOP_H), '#1e120c');
  box(mk(0, SH - L.BOT_H, SW, L.BOT_H), '#1e120c');
  var dk = IMG.desk;
  if (dk && dk.complete && dk.naturalWidth) {
    var s = Math.max(L.desk.w / dk.naturalWidth, L.desk.h / dk.naturalHeight);
    var srcW = L.desk.w / s, srcH = L.desk.h / s;
    ctx.imageSmoothingEnabled = true;
    ctx.drawImage(dk, (dk.naturalWidth - srcW) / 2, (dk.naturalHeight - srcH) / 2,
                  srcW, srcH, L.desk.x, L.desk.y, L.desk.w, L.desk.h);
    ctx.imageSmoothingEnabled = false;
  } else {
    box(L.desk, '#785230');
  }
  box(L.left, '#3a2618', '#96692d', 2);
  box(L.right, '#3a2618', '#96692d', 2);
  var canRedeem = (S.view === 'DESK' && dragging && moved && S.dragCard &&
                   overlap(S.dragCard.rect, L.right));
  var hoverEx = (S.cards.length && S.pointer &&
                 (S.view === 'DESK' || S.view === 'CARD') && hit(L.right, S.pointer.x, S.pointer.y));
  if (canRedeem || hoverEx) box(inflate(L.right, -3), null, '#3ca555', 5);

  // 左侧只放「购买」按钮 + 桌面张数说明；买到的卡全在桌上
  drawNN(ctx, IMG.buy, L.buy.x, L.buy.y, L.buy.w, L.buy.h);
  goldFrame(L.buy, '#96692d');
  centerText('购买', CX(L.left), L.txtBuyY, FONT.tag, '#ffe15a');
  centerText('买卡直接上桌', CX(L.left), L.txtSubY, FONT.sub, '#ebd7b4');
  centerText(S.price === 0 ? '免费' : ('价格 ' + S.price), CX(L.left), L.priceY,
             FONT.sub, '#ffc878');
  centerText(S.cards.length ? ('桌面 ' + S.cards.length + ' 张') : '桌面空，先买卡', CX(L.left),
             L.deckLabelY, FONT.sub, S.cards.length ? '#ffdc78' : '#968c78');
  centerText('买卡直接放桌面', CX(L.left), L.deckTop + 6, FONT.sub, '#8c8273');
  centerText('点卡放大 · 拖到右侧兑换', CX(L.left),
             L.deckTop + 6 + FONT.sub * 1.5, FONT.sub, '#8c8273');

  // 右侧兑换
  drawNN(ctx, IMG.exchange, L.ex.x, L.ex.y, L.ex.w, L.ex.h);
  goldFrame(L.ex, (canRedeem || hoverEx) ? '#46dc6e' : '#ffcd3c');
  var exLabel = canRedeem ? '松手兑换'
                : (S.curCard ? ('兑换选中 +' + S.pending) : '点此兑换选中卡');
  var exFs = fitFontPx(exLabel, L.right.w - 8, FONT.sub);
  centerText(exLabel, CX(L.right), Y2(L.ex) + 10, exFs,
             (canRedeem || hoverEx) ? '#78ff96' : '#ebd7b4');

  // 桌上多张卡片（选中卡白框）/ 放大卡面
  var hint;
  if (S.view === 'DESK') {
    for (var ci = 0; ci < S.cards.length; ci++) {
      var cr = S.cards[ci].rect;
      box(mk(cr.x + 3, cr.y + 4, cr.w, cr.h), '#1e120a');
      box(cr, '#cd1a1a');
      var sel = (S.cards[ci] === S.curCard);
      goldFrame(cr, sel ? '#ffffff' : '#ffcd3c', sel ? 3 : 2);
    }
    if (!S.cards.length) {
      var emptyMsg = '点左侧「购买」买卡，卡会直接摆到桌面上';
      var ep = fitFontPx(emptyMsg, L.desk.w - 24, FONT.msg);
      centerText(emptyMsg, CX(L.desk), CY(L.desk) - 20, ep, '#ffebb4');
    }
    hint = S.cards.length
      ? ('点红卡放大刮开 · 拖到右侧兑换该张 · 点右侧结算选中卡 · 桌面 ' + S.cards.length + ' 张')
      : '点左侧「购买」买卡（可多张，直接摆上桌面）→ 点红卡放大刮开 → 点右侧随时兑换';
  } else {
    box(mk(L.card.x + 7, L.card.y + 9, L.card.w, L.card.h), '#1e120a');
    if (S.baseCanvas) ctx.drawImage(S.baseCanvas, L.card.x, L.card.y);
    if (S.coverCanvas) ctx.drawImage(S.coverCanvas, L.card.x, L.card.y);
    goldFrame(L.card, '#ffcd3c', Math.max(2, Math.floor(SW * 0.002)));
    var pn = Object.keys(S.peeked || {}).length;
    hint = pn > 0
      ? ('按住手指刮开 · 金框透视 ' + pn + ' 格（仅预览，刮开才结算）· 兑换 / 返回键')
      : '按住手指刮开 · 点右侧「兑换」随时结算（0 元也能收卡）· 点卡片外 / 返回键回桌面';
  }
  drawTopbar();
  drawFlash();
  drawBottom(hint);
}
function drawTree() {
  box(mk(0, 0, SW, SH), '#1a1410');
  box(L.tree, '#221c16', '#5f4b2d', 2);
  centerText(TREE_CAPTION, CX(L.tree), L.bodyY + 5, FONT.cap, '#cdb98c');
  var prog = branchProgress(S.bought);
  var key = S.treeBranch;

  // 分支标签
  for (var bi = 0; bi < BRANCHES.length; bi++) {
    var br = BRANCHES[bi], rt = L.branchTabs[bi], bk = br.key;
    var active = bk === key, ok = branchUnlocked(bk, S.bought);
    box(rt, active ? '#64481e' : '#2d251d', active ? br.color : '#5f503c', 2);
    var txt = ok ? (br.name + ' ' + prog[bk] + '/' + L.branchCount[bk]) : (br.name + ' 锁');
    centerText(txt, CX(rt), CY(rt), FONT.tab, active ? '#ffebb4' : '#c3b9a5');
  }

  // ---- 视口：裁剪绘制大图 ----
  box(L.treeView, '#14100d');
  var z = S.zoom, ns = Math.max(12, Math.floor(L.nodeSize * z));
  S.visibleNodes = [];
  var vx0 = S.camX - L.treeView.w / 2 / z - L.nodeSize;
  var vx1 = S.camX + L.treeView.w / 2 / z + L.nodeSize;
  var vy0 = S.camY - L.treeView.h / 2 / z - L.nodeSize;
  var vy1 = S.camY + L.treeView.h / 2 / z + L.nodeSize;
  var shown = [], posCache = {};
  for (var si = 0; si < UPGRADE_NODES.length; si++) {
    var sn = UPGRADE_NODES[si];
    if (sn.wx < vx0 || sn.wx > vx1 || sn.wy < vy0 || sn.wy > vy1) continue;
    shown.push(sn);
    posCache[sn.id] = treeWorldToScreen(sn.wx, sn.wy);
  }
  // 连线：同枝相邻连线清晰；跨枝前置线淡化，避免放射布局被拉成蛛网
  ctx.lineWidth = 2;
  for (var li = 0; li < NODE_LINKS.length; li++) {
    var cid = NODE_LINKS[li][0], pid = NODE_LINKS[li][1];
    if (!posCache[cid] || !posCache[pid]) continue;
    var a = posCache[pid], b2 = posCache[cid];
    var litLink = S.bought.indexOf(cid) >= 0 && S.bought.indexOf(pid) >= 0;
    var sameBranch = nodeBranch(cid) === nodeBranch(pid);
    var d = Math.abs(b2.x - a.x) + Math.abs(b2.y - a.y);
    ctx.strokeStyle = litLink ? '#ebbe50' : (sameBranch ? '#4e443a' : 'rgba(120,105,85,0.22)');
    ctx.lineWidth = sameBranch || litLink ? 2 : 1;
    ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b2.x, b2.y); ctx.stroke();
  }
  ctx.lineWidth = 2;
  // 节点
  for (var ni = 0; ni < shown.length; ni++) {
    var n = shown[ni], p = posCache[n.id];
    var r = mk(Math.floor(p.x - ns / 2), Math.floor(p.y - ns / 2), ns, ns);
    if (!overlap(r, L.treeView)) continue;
    S.visibleNodes.push({id:n.id, rect:r});
    var lit = S.bought.indexOf(n.id) >= 0;
    var col = BRANCH_COLOR[n.branch] || '#c8c8c8';
    var can = !lit && canBuy(n) === '';
    var fill = lit ? '#ffcd3c' : (can ? '#34302a' : '#221f1b');
    box(mk(r.x + 2, r.y + 2, r.w, r.h), '#1e120a');
    box(r, fill, (lit || can) ? col : '#565046', (lit || can) ? 2 : 1);
    var fg = lit ? '#69370a' : (can ? col : '#96918a');
    var fs = Math.max(11, Math.floor(FONT.tag * z));
    label(n.glyph, r.x + Math.floor((r.w - fs) / 2), r.y + Math.floor((r.h - fs) / 2), fs, fg);
    if (S.pointer && hit(r, S.pointer.x, S.pointer.y)) {
      S.hoverNode = n.id;
      box(inflate(r, 6), null, '#ffffff', 2);
    }
    if (z >= 0.85) {
      var nm = n.name.slice(0, 5);
      centerText(nm, CX(r), Y2(r) + 1, FONT.name,
                 lit ? col : (can ? '#cdc6b4' : '#8c8578'));
    }
  }
  box(L.treeView, null, '#5f4b2d', 2);
  centerText('拖动查看 · 滚轮缩放 ' + Math.round(z * 100) + '%',
             L.treeView.x + 70, Y2(L.treeView) - FONT.sub * 1.1, FONT.sub, '#aa9e87');

  // ---- 底部描述面板 ----
  box(L.descBox, IMG.desc ? null : '#969696', '#372d23', 2);
  if (IMG.desc) drawNN(IMG.desc, L.descBox.x, L.descBox.y, L.descBox.w, L.descBox.h);
  var nd = S.hoverNode ? NODE_BY_ID[S.hoverNode] : null;
  if (nd && S.visibleNodes.every(function (v) { return v.id !== nd.id; })) nd = null;
  var lines, lineH = FONT.desc * 1.25, lp = FONT.desc, bad = false;
  if (nd) {
    var reason = canBuy(nd);
    var status = S.bought.indexOf(nd.id) >= 0 ? '已点亮' : (reason ? reason : '点击点亮');
    var pre = [], pj;
    for (pj = 0; pj < nd.prereq.length; pj++)
      pre.push(NODE_BY_ID[nd.prereq[pj]] ? NODE_BY_ID[nd.prereq[pj]].name : nd.prereq[pj]);
    lines = [
      nd.name + ' · ' + nd.pos + ' · ' + status,
      nd.desc + (nd.impl ? '   [数值已生效]' : '   [预留 · 暂不影响数值]'),
      '效果：' + nd.effect + '    花费：' + fmtMoney(nd.cost) + ' 元    前置：' + (pre.join('、') || '无'),
      '总资产 ' + fmtMoney(S.wallet) + '  ·  已点亮 ' + S.bought.length + '/' + UPGRADE_NODES.length + '  ·  点击节点点亮'
    ];
    bad = !!reason && S.bought.indexOf(nd.id) < 0;
  } else {
    lines = [
      '升级树 · ' + (key + '（' + UPGRADE_NODES.length + ' 节点）'),
      TREE_CAPTION,
      '按住拖动查看整树 · 滚轮缩放 · 点顶部标签跳转分支 · 点节点看说明',
      '总资产 ' + fmtMoney(S.wallet) + '  ·  已点亮 ' + S.bought.length + '/' + UPGRADE_NODES.length + '  ·  点顶部「桌面」返回刮卡'
    ];
  }
  if (now() < (S.treeMsg ? S.treeMsg.until : 0)) lines[3] = S.treeMsg.text;
  for (var q2 = 0; q2 < lines.length; q2++) {
    var px = fitFontPx(lines[q2], L.descBox.w - 28, lp);
    label(lines[q2], L.descBox.x + 14, L.descBox.y + 7 + q2 * lineH,
          px, (bad && q2 === 0) ? '#7d1e19' : '#1c1712');
  }
  drawTopbar();
  drawFlash();
  drawBottom('升级树 549 节点大图 · 拖动查看 · 滚轮缩放 · 点节点看说明，再点一次点亮');
}

function drawSettings() {
  box(mk(0, 0, SW, SH), '#1a1410');
  box(L.setBox, '#221c16', '#5f4b2d', 2);
  label('设置 · 存档管理', L.setBox.x + 14, L.setBox.y + 10, FONT.tag, '#ffdc5a');
  var setTip = '3 个独立存档位（初始 320 元）；切换前自动保存，重置回 320 元并清空升级与桌面卡（需连点两次）';
  label(setTip, L.setBox.x + 14, L.setBox.y + 12 + FONT.tag * 1.2,
        fitFontPx(setTip, L.setBox.w - 28, FONT.sub), '#d7c8aa');
  label('当前：存档 ' + S.slot + '   ·   存档保存在应用内部，卸载会清除',
        L.setBox.x + 14, L.setBox.y + 14 + (FONT.tag + FONT.sub) * 1.2, FONT.sub, '#9b917d');
  box(L.codeBtn, '#6a4a1e', '#ffcd3c', 2);
  var cpx = fitFontPx('兑换码', L.codeBtn.w - 12, FONT.desc);
  centerText('兑换码', CX(L.codeBtn), CY(L.codeBtn) - cpx * 0.62, cpx, '#ffe9b0');
  for (var i = 0; i < SAVE_SLOTS; i++) {
    var c = L.slotCards[i], r = c.card, num = i + 1, cur = (S.slot === num);
    var d = S.saveState['存档位'][i];
    box(r, cur ? '#34281c' : '#26201a', cur ? '#ffcd3c' : '#69553c', cur ? 3 : 2);
    var y = r.y + 10;
    label('存档 ' + num, r.x + 14, y, FONT.tag, cur ? '#ffe16e' : '#d7c8af'); y += FONT.tag * 1.2 + 5;
    label(cur ? '● 当前使用中' : '○ 未使用', r.x + 14, y, FONT.sub, cur ? '#78eb91' : '#9b9182'); y += FONT.sub * 1.2 + 5;
    label('总资产  ' + fmtMoney(d['总资产']), r.x + 14, y, FONT.desc, '#ffdc78'); y += FONT.desc * 1.2 + 5;
    label('升级节点  ' + d['已购节点'].length + ' / ' + UPGRADE_NODES.length,
          r.x + 14, y, FONT.desc, '#c8d2e6'); y += FONT.desc * 1.2 + 5;
    if (c.sw.y - y > FONT.desc * 1.2 + 8) {
      label('待用卡  ' + d['待用卡'] + ' 张', r.x + 14, y, FONT.desc, '#bee1be'); y += FONT.desc * 1.2 + 5;
    }
    var armed = (S.resetArm.slot === num && now() < S.resetArm.until);
    box(c.sw, cur ? '#3e382c' : '#267048', cur ? '#ffcd3c' : '#c8aa78', 2);
    var p1 = fitFontPx(cur ? '当前存档' : '切换到此档', c.sw.w - 12, FONT.desc);
    centerText(cur ? '当前存档' : '切换到此档', CX(c.sw), CY(c.sw) - p1 * 0.62,
               p1, cur ? '#f0faeb' : '#fffff5');
    box(c.rs, armed ? '#cd3728' : '#702a24', '#c8aa78', 2);
    var rsLabel = armed ? '再点一次确认重置' : '重置此档';
    var p2 = fitFontPx(rsLabel, c.rs.w - 12, FONT.desc);
    centerText(rsLabel, CX(c.rs), CY(c.rs) - p2 * 0.62, p2, '#fff0e1');
  }
  drawTopbar();
  drawFlash(Y2(L.setBox) - 46);
  drawBottom('切换存档会保存当前进度 · 重置需连点两次确认 · 返回键回桌面');
}

// ------------------------------------------------------------------ 主绘制
function frame() {
  try {
    requestAnimationFrame(frame);
    // 自动兑换 / 被动收入 / 刮卡收益
    if (S.mods.auto_redeem && S.curCard && S.rects.length &&
        Object.keys(S.opened).length >= S.rects.length &&
        S.view !== 'TREE' && S.view !== 'SETTINGS') redeem(S.curCard);
    var pv = (S.mods.passive || 0) * (S.mods.passive_mult || 1);
    var si = !!S.mods.scratch_income && S.view === 'CARD';
    if (pv > 0 || si) {
      var t = now();
      if (!S.passiveTick) S.passiveTick = t;
      var dt = (t - S.passiveTick) / 1000;
      if (dt >= 1) {
        var gain = Math.floor(S.wallet * pv * dt) + (si ? Math.floor(dt) : 0);
        if (gain > 0) { S.wallet += gain; saveGame(); }
        S.passiveTick = t;
      }
    } else S.passiveTick = 0;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.fillStyle = BG_DARK; ctx.fillRect(0, 0, cw, ch);
    ctx.save(); ctx.translate(L.ox, L.oy); ctx.scale(L.scale, L.scale);
    ctx.imageSmoothingEnabled = false; ctx.textBaseline = 'top';
    if (S.view === 'TREE') drawTree();
    else if (S.view === 'SETTINGS') drawSettings();
    else drawDesk();
    if (bootError) {
      box(mk(0, 0, SW, 30), '#8b1a1a');
      label('ERR ' + bootError, 8, 6, 15, '#ffffff');
    }
    ctx.restore();
  } catch (e) {
    bootError = 'draw: ' + e.message;
  }
}

// ------------------------------------------------------------------ 交互
function stagePos(e) {
  var r = canvas.getBoundingClientRect();
  return {x:(e.clientX - r.left - L.ox) / L.scale, y:(e.clientY - r.top - L.oy) / L.scale};
}
function onDown(e) {
  e.preventDefault();
  unlockAudio();
  var p = stagePos(e), x = p.x, y = p.y;
  S.pointer = p; S.swipe = null;
  try { canvas.setPointerCapture(e.pointerId); } catch (err) {}
  if (hit(L.tabs[1], x, y)) { S.view = 'TREE'; return; }
  if (hit(L.tabs[0], x, y)) { S.view = 'DESK'; return; }
  if (hit(L.tabs[2], x, y)) { S.view = 'SETTINGS'; S.resetArm = {slot:0, until:0}; return; }
  if (hit(L.snd, x, y)) { toggleSound(); return; }
  if (hit(L.btn, x, y)) { doReset(); return; }
  if (S.view === 'SETTINGS') {
    if (hit(L.codeBtn, x, y)) { showCodeDialog(); return; }
    for (var i = 0; i < L.slotCards.length; i++) {
      var c = L.slotCards[i];
      if (hit(c.sw, x, y)) { switchSlot(i + 1); return; }
      if (hit(c.rs, x, y)) { requestResetSlot(i + 1); return; }
    }
    return;
  }
  if (S.view === 'TREE') {
    for (var bi = 0; bi < L.branchTabs.length; bi++) {
      if (hit(L.branchTabs[bi], x, y)) { treeFocusBranch(BRANCHES[bi].key); return; }
    }
    if (hit(L.treeView, x, y)) {
      S.treeDrag = {x:x, y:y, camX:S.camX, camY:S.camY, moved:false};
      return;
    }
    S.selNode = null;
    return;
  }
  // 右侧「兑换」栏：桌面 / 刮卡视图都能点一下随时结算（0 元也能收卡）
  if ((S.view === 'CARD' || S.view === 'DESK') && hit(L.right, x, y)) {
    redeem(); return;
  }
  if (S.view === 'CARD') {
    if (hit(L.card, x, y)) {
      var t = now();
      if (S.halfAuto && S.lastClick && t - S.lastClick < 350) {
        autoOpen(6); S.lastClick = 0; say('半自动：已刮开半张卡', 1200);
      } else {
        scratching = true; scratch(x - L.card.x, y - L.card.y); S.lastClick = t;
      }
    } else S.view = 'DESK';
    return;
  }
  // DESK：点桌面任意一张卡 = 选中并可拖动；点左栏 = 买卡
  for (var d = S.cards.length - 1; d >= 0; d--) {
    var c = S.cards[d];
    if (hit(c.rect, x, y)) {
      useCard(c);
      S.dragCard = c; dragging = true; moved = false;
      dragOff = {x:x - c.rect.x, y:y - c.rect.y};
      dragStart = {x:x, y:y};
      return;
    }
  }
  if (hit(L.left, x, y)) { buyCard(); return; }
}
function onMove(e) {
  e.preventDefault();
  var p = stagePos(e), x = p.x, y = p.y;
  S.pointer = p;
  if (S.view === 'TREE' && S.treeDrag) {
    var tdx = x - S.treeDrag.x, tdy = y - S.treeDrag.y;
    if (Math.abs(tdx) + Math.abs(tdy) > 5) S.treeDrag.moved = true;
    if (S.treeDrag.moved) {
      S.camX = S.treeDrag.camX - tdx / S.zoom;
      S.camY = S.treeDrag.camY - tdy / S.zoom;
      treeClampCam();
    }
  } else if (S.view === 'DESK' && dragging && S.dragCard) {
    if (Math.abs(x - dragStart.x) + Math.abs(y - dragStart.y) > 4) moved = true;
    var r = S.dragCard.rect;
    r.x = clamp(x - dragOff.x, L.desk.x + 6, SW - r.w - 6);
    r.y = clamp(y - dragOff.y, L.bodyY + 6, Y2(L.desk) - r.h - 6);
  } else if (S.view === 'CARD' && scratching && hit(L.card, x, y)) {
    scratch(x - L.card.x, y - L.card.y);
  }
}
function onUp(e) {
  e.preventDefault();
  // 升级树：拖动结束；未拖动=点击命中节点
  if (S.treeDrag) {
    if (!S.treeDrag.moved) {
      try {
        var p = stagePos(e);
        for (var vi = S.visibleNodes.length - 1; vi >= 0; vi--) {
          var vn = S.visibleNodes[vi];
          if (hit(vn.rect, p.x, p.y)) {
            var nd = NODE_BY_ID[vn.id];
            if (S.selNode === vn.id && canBuy(nd) === '' && S.bought.indexOf(vn.id) < 0)
              buyUpgrade(nd);
            else S.selNode = vn.id;
            break;
          }
        }
      } catch (err) {}
    }
    S.treeDrag = null;
  }
  S.swipe = null;
  if (S.view === 'DESK' && dragging) {
    if (moved) {
      if (S.dragCard && overlap(S.dragCard.rect, L.right)) redeem(S.dragCard);
    } else if (S.dragCard) S.view = 'CARD';
    dragging = false; S.dragCard = null;
  }
  scratching = false;
}
function bindEvents() {
  // 老版本 Android System WebView 没有 PointerEvent，退回 touch 事件
  function touchLike(e, end) {
    var t = end ? (e.changedTouches && e.changedTouches[0]) : (e.touches && e.touches[0]);
    return {
      clientX: t ? t.clientX : 0, clientY: t ? t.clientY : 0, pointerId: 0,
      preventDefault: function () { e.preventDefault(); }
    };
  }
  if (typeof window.PointerEvent !== 'undefined') {
    canvas.addEventListener('pointerdown', onDown, {passive:false});
    canvas.addEventListener('pointermove', onMove, {passive:false});
    canvas.addEventListener('pointerup', onUp, {passive:false});
    canvas.addEventListener('pointercancel', onUp, {passive:false});
  } else {
    canvas.addEventListener('touchstart', function (e) { onDown(touchLike(e, false)); }, {passive:false});
    canvas.addEventListener('touchmove', function (e) { onMove(touchLike(e, false)); }, {passive:false});
    canvas.addEventListener('touchend', function (e) { onUp(touchLike(e, true)); }, {passive:false});
    canvas.addEventListener('touchcancel', function (e) { onUp(touchLike(e, true)); }, {passive:false});
  }
  canvas.addEventListener('contextmenu', function (e) { e.preventDefault(); });
  // PC 键盘快捷键：与 PC 版一致，输入框聚焦时不触发
  window.addEventListener('keydown', function (e) {
    if (codeLayerOpen()) return;
    var tag = (e.target && e.target.tagName) || '';
    if (tag === 'INPUT' || tag === 'TEXTAREA') return;
    var k = (e.key || '').toLowerCase();
    if (k === 't') { S.view = 'TREE'; }
    else if (k === 'd' || k === 'escape') { if (S.view !== 'DESK') { S.view = 'DESK'; scratching = false; } }
    else if (k === 's') { S.view = 'SETTINGS'; S.resetArm = {slot:0, until:0}; }
    else if (k === 'm') { toggleSound(); }
    else if (k === 'e') { redeem(); }
    else if (k === 'r' || k === ' ') { e.preventDefault(); doReset(); }
    else return;
    unlockAudio();
  });
  canvas.addEventListener('wheel', function (e) {
    if (S.view !== 'TREE') return;
    e.preventDefault();
    S.zoom = clamp(S.zoom * (e.deltaY < 0 ? 1.12 : 0.89), 0.35, 2.0);
    S.zoom = Math.round(S.zoom * 1000) / 1000;
  }, {passive:false});
  window.addEventListener('resize', function () {
    // UP 只由 bodyH 决定，不随屏宽变化；重算布局并重排桌面卡，不重新发牌
    setupCanvas(); computeLayout(); layoutCards();
  });
  window.__back = function () {
    if (codeLayerOpen()) { hideCodeDialog(); return true; }   // 返回键先关兑换码弹窗
    if (S.view === 'CARD') { S.view = 'DESK'; scratching = false; return true; }
    if (S.view === 'TREE' || S.view === 'SETTINGS') { S.view = 'DESK'; return true; }
    if (dragging) { dragging = false; S.dragCard = null; return true; }
    return false;
  };
}

// ------------------------------------------------------------------ 启动
function loadImages(done) {
  var keys = [], i;
  for (var k in IMG_FILES) if (IMG_FILES.hasOwnProperty(k)) keys.push(k);
  var left = keys.length;
  if (!left) { done(); return; }
  for (i = 0; i < keys.length; i++) {
    (function (key) {
      var im = new Image();
      im.onload = im.onerror = function () { left--; if (left <= 0) done(); };
      im.src = IMG_FILES[key];
      IMG[key] = im;
    })(keys[i]);
  }
}
function boot() {
  canvas = document.getElementById('stage');
  ctx = canvas.getContext('2d');
  setupCanvas();
  computeLayout();
  treeInitCam();
  loadConfig();
  loadState();
  applyMods();
  initAudio();
  bindEvents();
  bindCodeDialog();
  requestAnimationFrame(frame);
  // 素材是异步加载的，齐了之后重画一次当前选中卡的卡面
  loadImages(function () { if (S.curCard) useCard(S.curCard, true); });
  // 供自动化测试使用
  window.__zyz = {
    rollPrizes:rollPrizes, upgradeMods:upgradeMods, canBuy:canBuy,
    newSlot:newSlot, sanitizeSlot:sanitizeSlot, state:S,
    buyCard:buyCard, addCard:addCard, useCard:useCard, rebuildCards:rebuildCards,
    layoutCards:layoutCards, totalPending:totalPending,
    redeem:redeem, switchSlot:switchSlot,
    resetSlot:resetSlot, buyUpgrade:buyUpgrade, buildCard:buildCard,
    scratch:scratch, openCell:openCell, autoOpen:autoOpen, saveGame:saveGame,
    fmtMoney:fmtMoney, normCode:normCode, redeemCode:redeemCode,
    showCodeDialog:showCodeDialog, hideCodeDialog:hideCodeDialog,
    loadConfig:loadConfig, refreshPrice:refreshPrice, layout:L, treeWorldToScreen:treeWorldToScreen, treeFocusBranch:treeFocusBranch,
    nodes:UPGRADE_NODES, branches:BRANCHES,
    branchUnlocked:branchUnlocked, branchProgress:branchProgress, effectMap:EFFECT_MAP
  };
}
window.addEventListener('error', function (e) { bootError = e.message; });
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
else boot();
})();
