# 设计与美术源文件

游戏运行只依赖仓库中的 `public/` 资源。这里保存制作原件，方便在新设备继续编辑。游戏策划原稿是根目录的 Word 文档，PDF 是本次交接的阅读版。

`renders/portrait.png` 是车辆近景，`board.png` 是最终战斗构图的无界面底图，`floor.png` 是游戏地面烘焙原图。`wide.jpg` 是供文档使用的战斗构图，`plan.png` 是第 6 关战术图。`night.png` 和 `field.png` 属于早期视觉探索，以根目录两张最终概念图为准。

## 可选再生成流程

制作时用 Python 3.11、Blender `bpy` 4.5.6、NumPy 1.26、Pillow 和 python-docx。Blender 场景以 Python 脚本保存，没有另存 `.blend`。为便于迁移，归档脚本已改用相对路径。将 `source/` 的脚本复制到独立工作目录，在该目录运行，避免覆盖成品。只需游玩和改游戏逻辑时不需要下列工具。

1. `scene.py` 生成 `portrait.png` 与早期 `field.png`，`second.py` 生成 `board.png`，`floor.py` 生成 `floor.png`。用 Pillow 将 `floor.png` 转成 RGB 再以质量 94 编码为 `yard.webp`。
2. `low.py` 和 `make-tank.py` 读取同目录 `scene.py` 的建模代码。前者导出游戏使用的轻量模型，后者导出高精度模型，二者输出名均为 `tank.glb`，分别存放。轻量模型导出时 Blender 曾提示网格可能不规范，第一阶段 Chrome 实机已能显示。
3. `art.py` 绘制战术图。`finish.py` 读取 `portrait.png` 与 `board.png`，输出概念图和排版插图。需要 `fonts/` 下的 `Source_Han_Sans_SC_Bold.otf`、`Source_Han_Sans_SC_Regular.otf` 与 `DIN-BlackAlternate.otf`，可自行改用有授权的替代字体。仓库未包含字体文件。
4. `doc.py` 读取同目录 `hero.jpg`、`wide.jpg`、`plan.png` 生成 Word。也可以直接复制 `public/depot.jpg` 并重命名为 `hero.jpg`，其余两张取自 `renders/`。文档和概念图默认输出到工作目录，可设置 `OUT` 指定已有文件夹。
