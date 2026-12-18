# 铁甲夜班跨设备交接

2026 年 12 月 18 日暂停于第二阶段。已确认游戏设计方向和分阶段开发顺序。后续每个阶段完成并验收后，先推送到 `theming028/war-of-tank`，确认远端提交，再继续下一阶段。

## 在新设备启动

检出 `main`，使用 Node.js 22.15 或同系列更新版本。进入仓库目录执行以下命令。

```sh
npm ci
npm test
npm run build
npm run dev
```

使用支持 WebGL 2 的桌面浏览器打开终端显示的地址。标题界面可以选择单人或双人。键位见 README。若只看已验收的第一阶段，可从仓库根目录执行 `python3 -m http.server 8000 --bind 127.0.0.1 --directory artifacts/stage-01`，访问 `http://127.0.0.1:8000/`。归档构建使用站点根路径。

## 当前进度

- 第 1 关「机务段」已提交为 `e710cfe`。含 3D 车辆、基地防守、两波敌军、拆墙、抵弹、复活、重试和本地双人键位。Chrome 已检查单人进入、开火、移动、暂停、重试与返回菜单。未测目标设备帧率、双人完整通关或手柄。
- 第 6 关「双闸口」已在 `src/game.ts` 写入第二张地图、换闸与占桥等待、补给、浮筒、敌军变体和标记等初步逻辑。`levels[1]` 是第 6 关，`levels[0]` 是第 1 关。`src/main.ts` 仍固定从索引 0 启动。当前 6 个既有测试和 TypeScript 检查通过，未验收第 6 关玩法。
- 恢复后先接入选关和过关切换，使用 `level.num` 显示真实站号。在 `src/view.ts` 绘制水面、两座桥、信号靶、倒计时、掉落、标记和车型差异。检查 `src/game.ts` 中换闸后的寻路、切换防夹、同帧双击、过河拾取、重生和敌方波次。第 6 关战术图见 `design/renders/plan.png`，设计稿第 9 页有三波配置。
- 第 6 关验收并推送后，继续第 8 关「沉箱港」和首领「摆渡人」，再扩展到十二关。未开始第 8 关和其他九关。延续精细三维微缩战场风格，低机位近景只用于展示，实战以正交俯视为主。

## 文件索引

- 根目录有 Word 游戏设计方案与两张最终概念图。`design/` 内含 PDF、战术图、原始渲染及美术制作脚本。美术制作说明见 [design/README.md](design/README.md)。
- `public/` 下的 `tank.glb`、`yard.webp` 和 `depot.jpg` 是可直接加载的资源。`artifacts/stage-01/` 保存第一阶段完整构建，区别于 `main` 中进行到一半的第二阶段源码。
- `tests/game.test.mjs` 是规则测试。`tests/screenshots/` 保存第 1 关实机截图。`tests/smoke.cjs` 是可选浏览器检查脚本，需要本机安装 Chrome 和可供 Node 加载的 Playwright。可临时使用 `npm install --no-save --package-lock=false playwright` 后，在开发服务器占用 5173 端口时执行 `node tests/smoke.cjs`。新截图写入当前工作目录，不覆盖归档截图。
