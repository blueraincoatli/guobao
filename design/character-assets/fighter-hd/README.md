# 高清场边与赛场声音

正式入口为 /three-lab/index.html。以下命令从仓库根目录执行。原图、原始动作图集和分镜沿用项目美术。构建网站只需已有的成品资源，不需要视频超分工具或音频工作站。

## 拳架和动作

- 运行 `node design/character-assets/fighter-hd/bake-guard.cjs`，按六名拳手的关节与 64 帧矩阵生成 skin/*.bin。制作依赖 design/three-lab 安装的 three。
- 运行 `node design/character-assets/fighter-hd/pack-motion.cjs <realesrgan-ncnn-vulkan.exe> <临时目录> [拳手ID...]`，生成 motion2x 下的透明动作图集与同名裁切表。需要 FFmpeg 和 Playwright，可设置 PLAYWRIGHT_MODULE 指向本地安装。图集上限 4096×4096。
- 高清拳架读取原尺寸立绘。动作帧的位移仍用原 448 坐标系。WebGL 不可用时回退到 guard，动作包损坏时单独回退到该拳手的标准图集。

## 影片与声音

使用 [Real-ESRGAN 官方发行版](https://github.com/xinntao/Real-ESRGAN/releases/tag/v0.2.5.0) 的 realesr-animevideov3 视频模型离线制作。模型和可执行文件不进入发布包。FFmpeg 和 ffprobe 需在 PATH。各目录必须独立，原片目录须含 portrait 子目录。

1. 从提交 `29140087a4f5a0085062f3e9001a496b833b7c37` 提取 design/flow-v1/three-lab/assets/knockout 作为原片。保留这些片子的原始时间轴与底声，避免把已混好的拳声再叠一遍。
2. `node design/character-assets/fighter-hd/master-video.cjs <原片目录> <高清无声目录> <realesrgan-ncnn-vulkan.exe>` 逐帧重制。复用已有输出前会检查分辨率与帧数，修改输入或算法时请用新的输出目录。
3. `node design/character-assets/fighter-hd/sound/ring.cjs` 从 takes.flac 导出实战采样、观众与时间表。时间表每项为起点、长度、接触时刻，单位为秒。修改后须同步重建游戏与影片。
4. `node design/character-assets/fighter-hd/sound/overload.cjs` 使用 bridge.flac 的电吉他拨弦片段生成双轨伴奏。配乐是 144 BPM、32 小节的循环。
5. `node design/character-assets/fighter-hd/sound/films.cjs <原片目录> <高清无声目录>` 同时封装标准、高清横竖版，音轨含拳声、发力、最后定格。观众与配乐由游戏控制，可以单独关闭。
6. `node design/character-assets/fighter-hd/verify-films.cjs` 核对 48 段影片的帧数、尺寸、音轨一致性、峰值和冲击点。

音源及改编声明见 [声音来源](../../flow-v1/three-lab/assets/audio/credits.txt)。用于重混的短录音已保存在 sound 下。只有重新选材才需要原始包。将来源声明中列出的音效解包到一个目录，执行 `node design/character-assets/fighter-hd/sound/takes.cjs <解包目录>`。重新导入电吉他时向 overload.cjs 传入 FreePats FSBS clean bridge small 20260807 的 SFZ+FLAC 根目录。

## 验证

在 design/three-lab 下运行 `npm run build`，再从正式入口验证。以下脚本位于 design/flow-v1/tests。前三项和 street-motion.cjs 接受服务源地址作为首个参数，测试使用隔离的浏览器上下文。

- three-lab-motion.cjs 覆盖横竖屏对战、重组、三连击与判词。
- three-lab-sound.cjs 检查真实音频排程、总音量、分层开关、静音和跳过。设置 SOUND_EVIDENCE 可生成试听录音及设置页截图。
- three-lab-hd-fallback.cjs 模拟高清资源丢失和省流。
- street-motion.cjs 检查两名机器拳手的续局与演出。
- three-lab-ending.cjs 使用独立本地服务验证结算、断网、平局、跳过和减少动态。
