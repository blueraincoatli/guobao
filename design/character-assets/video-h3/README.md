# 《义体过保》四角色视频素材包

## 先跑砾山的左直拳

1. 把本包 `input/queen-h3` 整个文件夹复制到另一台电脑的 `ComfyUI/input/` 下。生成工作流会读取 `queen-h3/lishan-guard.png`。
2. 在支持 MiniMax H3 本地节点的 ComfyUI 中打开 `workflows/lishan-attack.json`。此文件以 Comfy 官方本地 I2V 模板为基础，使用 FL2VA 权重；模型及依赖需要在目标机另行准备。模型清单、放置目录见工作流内的 Model Links 说明。首次配置可查[Comfy 官方教程](https://docs.comfy.org/tutorials/video/minimax/minimax-h3)和[模型文件](https://huggingface.co/Comfy-Org/MiniMax-H3)。
3. 首测请求 1024 × 576、约 3 秒、24 fps、单次出拳，实际帧数由 H3 节点对齐。运行后在 ComfyUI 输出目录的 `video/queen-h3/` 取片。如果改用自己的工作流，把同一张图送到首帧输入，将 `prompts/lishan/attack.txt` 全文贴入正向提示词。
4. 回传原始 MP4 或 WebM，建议命名 `lishan-attack-take01.mp4`。保留完整起势与收势，后续可以根据实际动作裁切，并把游戏命中事件放在拳峰伸展的一帧。生成结果的绿底可在后期抠除，普通 MP4 中的绿色会保留。

## 其余角色与动作

| 文件代号 | 角色 | 朝向 | 攻击动作 |
|---|---|---|---|
| linjin | 林烬 | 右 | 机械左拳短直拳 |
| baici | 白瓷 | 左 | 左侧陶瓷腿低踢 |
| youzhun | 游隼 | 右 | 机械右拳刺拳 |
| lishan | 砾山 | 左 | 重装机械左拳直拳 |

- 在 Load Image 更换对应的 `角色代号-guard.png`，再换对应文件夹内的提示词。另改 Save Video 的文件名前缀，方便按角色整理。
- 每个角色有 `idle`（待机）、`attack`（攻击）、`hit`（受击）、`win`（胜利）四条独立提示词。待机支持用同一张拳架图连接首帧和尾帧；胜利动作保留结尾姿势。第一轮优先跑攻击。
- `references` 每人四张透明 PNG，可供核对身份，或用于具备额外参考图输入的工作流。侧视图按角色自身左右命名。I2V 首帧直接选 `input/queen-h3` 中的单人横屏图。
- 四张首帧均为 1280 × 720，画面留出出招空间，绿底 RGB 为 39、208、74。禁止水平镜像会更容易保住不对称义体的位置。
- 官方本地模板和模型链接列于下方。本地推理使用目标机硬件；Comfy 的 MiniMax H3 API Partner Node 走远程服务，按其额度规则结算。模型权重未随素材包分发。已核对工作流连线和素材路径，尚未在目标机运行视频推理。

[官方本地 I2V 模板](https://github.com/Comfy-Org/workflow_templates/blob/main/templates/video_minimax_h3_i2v.json) · [MiniMax H3 官方仓库](https://github.com/MiniMax-AI/MiniMax-H3)
