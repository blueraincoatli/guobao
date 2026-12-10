# 角色资源来源与授权

2026-12-08：用户确认恢复原2D角色，以下GLB占位资源已停用，保留文件与来源仅用于历史追溯。当前实验不再请求或渲染这些模型。

## 当前使用资源

作者/发布者均为 Mint。两页分别明确 CC0 1.0、可商业使用、无需署名。原网页的完整 JSON-LD 授权/作者/直链声明保存在 MINT-SOURCE-LICENSE.json；CC0 全文保存在 CC0-1.0.txt（SPDX 官方 license-list-data 归档）。核实/下载日期：2026-12-07。

| 本地文件 | 资源页 | 文件大小 | SHA-256 |
| --- | --- | --- | --- |
| Cyborg.glb | https://mint.gg/free-3d-models/sci-fi-cyborg-character | 2157244 | 8a4709350e2cb9784c4429f927af1bb2148207e3e0c96171a328ed0504bbad80 |
| CyborgFemale.glb | https://mint.gg/free-3d-models/anime-cyberpunk-girl | 2053692 | f48bbc19b35cfcb78fa5fa55339ed70786fcb7c00aa155f8ea96b73b657e7182 |

下载直链：
- https://cdn.mint.gg/owned-artifacts/5634572869f7f5bc10576db80ce7a68c53bcb9d9d442a9b8b3bb6d684a7d1fe4
- https://cdn.mint.gg/owned-artifacts/0627cca60e28c4da339cce5ff59ad5fc9323a7364a8d9a84471c15579d851a3c

两文件均自包含 PBR GLB，包含原色、金属/粗糙度、法线贴图；无外部依赖、无 unlit 扩展、无骨骼、无动画。男性为半义体面部与装甲人形，女性为可见机械手臂与小腿的人形。静态造型保留原样，以组重心轻倾回应公开动作；不声称有拳击骨骼动作。

项目修改：GLB 二进制保持原样，运行时保留原皮肤/脸/服装贴图；保留原金属/粗糙度贴图及其强度因子；林烬/砾山使用男性基底、白瓷/游隼使用女性基底，同基底身份通过轻微冷暖色与体宽区分。现有两种基础造型，四种身份映射，不声称四个不同原始模型。统一脚底归一尺度与左右朝向，加入脚底接触暗片。

运行时仅加载本地 GLB，每个席位按对应模型独立加载；某文件失败仅对应席位保留原二维立绘，成功席位继续显示三维人物与接影。

## 排除/替换的候选

- RobotExpressive：Three 官方 README 明确 Quaternius CC0，但卡通机器人不符合用户人形义体要求，已从当前资源与加载路径移除。
- Quaternius Cyberpunk Game Kit：https://quaternius.com/packs/cyberpunkgamekit.html 。官网明确 CC0；公开 Drive 的 Character.gltf、Enemy_Large.gltf、License.txt 下载返回 Quota exceeded，未将错误 HTML 引入。
- Khronos CesiumMan：CC BY 4.0 外另含 Cesium Logo/Trademark 许可，本次避开。
