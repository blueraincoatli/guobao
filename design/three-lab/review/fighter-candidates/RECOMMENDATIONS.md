# 动画角色候选（2026-12-08）

最新结论：用户实看后反馈机械面具男性没有可见动作，白发女性面数和质量不满意，两者均不采用。已按用户要求恢复原2D角色立绘。下文为当时的候选调查记录，不代表当前采用或推荐。

已检索公开Sketchfab可下载模型并核对模型元数据、原作者说明、授权和实际动画记录。尚未替换游戏资产。下载接口返回401，正式文件需要通过平台登录下载；没有使用或修改用户账号，没有从预览器提取受限模型文件。

## 优先候选

| 资源 | 作者 | 造型 | 面数（平台数据） | 核实动作 | 授权 |
| --- | --- | --- | --- | --- | --- |
| [Cyber Girl](https://sketchfab.com/3d-models/cyber-girl-46640796f0dd4fbab5eba5262d542e25) | Rotmill | 白发、白色装甲、机械手臂，较接近白瓷方向 | 26152 | `Idle2`，10.125秒，循环启用 | CC BY 4.0，署名可商用 |
| [Shade of Neo-Tokyo](https://sketchfab.com/3d-models/10000-followers-milestone-shade-of-neo-tokyo-ce65f2fd429d40de9dac4eb60760dd90) | Moon dong hwa | 深色街头夹克、机械鬼面，辨识度强 | 131698 | `Armature.001\|mixamo.com\|Layer0`，10秒；另一条0秒记录不计有效动作 | CC BY 4.0，署名可商用 |

男性的10秒片段已通过公共动画元数据确认，但未完成浏览器内动作内容与全身构图核验；预览工具超时。该模型还需审查下载包中的骨骼、贴图大小、全身网格及减面后的效果，不能直接声称可无损适配手机。两者均未确认包含完整拳击动作包，出拳、受击、胜负动作需另外配齐并适配骨骼。

## 可选方向

- [LowPoly Anime Character CyberStyle](https://sketchfab.com/3d-models/lowpoly-anime-character-cyberstyle-9c284506f1e247348acd0de4151974d6)，DanlyVostok，57927面，CC BY 4.0。有效启用动作：`Armature|Idle` 6.633秒、`Armature|Walk` 5.967秒。卡通风格更强，可作为统一风格的备选。
- `Ava Sketchfab`，TylerBird，43384面，CC BY 4.0，5秒有效片段。造型为双机械臂女性，可作为更偏街头改造的备选。

## 已剔除的误导/不合适结果

- `Cyberpunk Assassin Girl Free Rigged`：作者确有Rigify骨骼，但唯一动作记录时长0，不能算现成带动作。
- `Cyber Punk Guy`：两条动作记录均为0秒A姿势。
- `Cyberpunk Girl`（3f04…）：名为Idle，实际时长0。
- `Cyberpunk character`（019f…）：唯一A-pose为0秒；原作者说明骨骼主要用于摆姿。
- `Elite Cyborg (Ultra realistic)`：实际为搞怪鸡腿人形，虽有多条动作但美术方向不合适。
- `Cyberpunk girl Low-poly 3D model`（aeec…）：发布者说明来自他人资源，未采用其重发布授权作为项目依据。

## 接入要求

现有`src/fighters.ts`使用静态场景克隆和整组轻倾，不含`AnimationMixer`。接入真正骨骼动画需要使用SkeletonUtils克隆独立骨骼，配置动作映射与短时过渡，并更新动态人物边界/脚底锚点。在原按需渲染策略下，仅在出手或短时待机片段期间唤醒渲染，避免恢复永久动画循环。两侧人物不得裁切或挤占棋盘。

公共元数据与预览缩略图保存在本目录；`candidates.json`包含最初八个候选及公共动画记录。预览图仅用于选型，不作为运行时贴图。
