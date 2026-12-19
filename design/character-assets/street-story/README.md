# 街区征战·剧情模式

红绫是原厂退件大厅的验保机。头部两条红带是验保封签，轻型关节负责高踢和快攻。零号是已连续值班十一年的陪练机，肩号、打卡槽、绑带和磨旧的拳套都服务于砾山的故事。

## 美术源文件

- 红绫沿用 `storypaint.png` 左侧的透明立绘，切分线在第 700 列。右侧深靛灰零号只作旧稿参考。
- 零号的现用立绘是 `linghaoOlive.png`。肩胸、指节和大腿是磨损橄榄绿，小臂和胫甲是灰绿，保留冷青目镜、露铁活塞、旧绑带和白色肩号。运行时由 `pack.cjs` 生成 `assets/street/linghao.webp`。
- `honglingStory.png`、`linghaoStory.png` 是 4×4 动作原画，含三组攻击、受击、倒地和取胜姿势。
- `redKO.png` 和 `zeroKO.png` 是终局四分镜。上排为镜头特写和胜利动作，下排为受击与落败。
- 以上均为内置 image_gen 创作的原创角色素材。`prompts.json` 记录生成提示和参考关系。早期试色和过程参考图没有加入发布包。

## 重建

安装正式棋盘的 Node 依赖、本地 QA 用的 Playwright 与 Chrome、FFmpeg 和 FFprobe。在本目录依次执行：

```powershell
node pack.cjs
node guard-pack.cjs
node films.cjs
```

`pack.cjs` 根据脚底和出招点生成动作图集与中间文件 `base.json`。`guard-pack.cjs` 用项目原有三维骨架和双段关节解算方法离线渲染 64 帧待机，生成 `design/three-lab/src/machine-rig.json`。在 `design/three-lab` 执行 `npm run build` 更新运行时。`films.cjs` 逐帧生成独立横竖版终局片，包含动作帧、漫画分镜、重力碎屑和程序合成的音轨。只要重建零号的四段影片时，运行 `node films.cjs linghao`。机器素材由故事对局按需加载，零号改色时同步更新 `game/street-story.js` 的 `zeroPaint`，避免本地缓存混用新旧涂装。

## 测试

- `node design/flow-v1/tests/street-balance.cjs 100 801` 用四位主角的同一副入门牌组测试五关，平局计半胜。
- `node design/flow-v1/tests/street-run.cjs http://127.0.0.1:8798 lishan` 在独立浏览器内打通一条路线。可换成 linjin、baici 或 youzhun。
- `node design/flow-v1/tests/street-motion.cjs http://127.0.0.1:8798` 在隔离档案中验证两个擂主、实际续战、动作和终局。
