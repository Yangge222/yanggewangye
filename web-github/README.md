# 再刮一张 · Web 版

像素风刮刮乐增量游戏，纯静态 HTML5，无后端、无依赖。PC / Android / GitHub Pages 通用。

## 本地运行

直接双击 `index.html` 即可。存档走 `localStorage`，不联网。

或起本地服务：

```bash
python -m http.server 8899
```

浏览器打开 `http://127.0.0.1:8899`。

## 挂 GitHub Pages

1. 新建仓库，把本目录所有文件传到仓库根目录（或 `docs/`）。
2. 仓库 → Settings → Pages → Build and deployment：
   - Source: `Deploy from a branch`
   - Branch: `main` / `(root)`（若放 `docs/` 则选 `/docs`）
3. 保存后访问 `https://<用户名>.github.io/<仓库名>/`。

无需构建步骤，无 Node / Python 依赖。

## 操作

- 鼠标 / 触屏：点左侧「购买」买卡 → 点桌面红卡放大刮开 → 点右侧「兑换」结算。
- 拖动卡片可移动；拖到右侧兑换处只结算那张。刮完不自动加钱，需兑换。
- 顶部标签：桌面 / 升级树 / 设置。升级树支持拖动、滚轮缩放、点节点点亮。
- PC 键盘：`T` 升级树 / `D` 或 `Esc` 桌面 / `S` 设置 / `M` 音乐 / `E` 兑换 / `R` 或空格重开选中卡。
- 兑换码：设置界面输入「开发者模式」得无限钱（本地存档，仅自己可见）。

## 文件结构

```
index.html   入口页面
game.js      全部游戏逻辑（含 549 节点升级树数据）
img/         像素素材
audio/       背景音乐 + 音效
config.json  配置备份（当前代码未读取，改参数需改 game.js）
```

## 存档

- 3 个独立存档位，存于浏览器 `localStorage`（key `zgyz_save`）。
- 换浏览器 / 清缓存会丢档。设置界面可重置。
