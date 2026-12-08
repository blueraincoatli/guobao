# 42张配件插画

采用用户提供的九张机械/义体截图作为造型方向参考，以内置 image_gen 生成原创配件。未继续访问Pinterest。用户要求的最终方向为：精密金属、磨砂半透明外壳、细LED、少量几何/型号印刷，以及实际接入多针端口的电源线、排线与信号线。大面积光晕、能量核心和锈蚀做旧均不作为最终方向。

- `designs.json`：42张牌的结构、材质与接线设计。
- `batches.json`：5张3×3九宫格的完整生成提示词、逐格ID与位置。实际采用各批次的`prompt`直接生成；`editPrompt`为此前补图尝试的记录。
- `masters/`：生成原图；第2、5批另存`-alpha.png`透明背景清理版，用于最终导出。
- `contact-sheet.jpg`：42张配件总览，深色背景仅用于评审。
- `export-report.json`：导出尺寸、透明区域、文件大小、校验值与来源格位。

原始用户参考保存在`../cards-v1/references/`。`cards-v1`和`cards-v2`为迭代记录，不被游戏引用，也不进入实验运行资源目录。

实验资源位于`design/flow-v1/three-lab/assets/cards-v3/`，每张为384×384透明WebP，42张合计约1.34MiB。用户确认后，已通过`node design/flow-v1/tools/apply-card-art.cjs`应用到主程序的`design/flow-v1/assets/cards-v3/`并更新卡表。牌库、详情、手牌、预演和棋盘使用同款插画，保留既有卡牌外壳及布局。后续重新导出实验素材后，可运行同一应用命令同步到主程序；引擎重建会保留已应用映射，发行包支持WebP二进制素材。

从项目根运行`python design/three-lab/tools/export-card-art.py`可重新切分、统一留白并编码，同时生成`src/card-art.ts`。此步骤只做素材切图/缩放/编码；造型与背景清理均由image_gen完成。需要Pillow。随后在`design/three-lab`运行`npm run build`生成运行文件。

浏览器验收：`node design/flow-v1/tests/three-lab-card-art.cjs`。覆盖42张新图载入、透明通道、非空主体、文件独立、手牌/预演一致，以及桌面、手机和全卡范围叠加截图。
