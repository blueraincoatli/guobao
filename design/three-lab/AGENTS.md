# 3D实验视觉参考

- 用户最新指定的控制台外壳与布局以 `references/FINAL-DESIGN.md` 和 `references/FINAL-CONSOLE-DESIGN.png` 为准。
- 用户已确认：外壳/布局锁定；手牌仍按当前2D硬件样式做3D金属仓、透明屏、侧接口和绕背排线。2D源码/实拍入口为 `references/CURRENT-2D-CARDS.md`。
- 手牌下仓采用左侧八边法兰深孔与三枚触点，中部为独立牌名窗，右下是分数圆表。仓体和无框玻璃同向固定。玻璃底边嵌在两道有前后夹爪的槽内。机加工与打光参考见 references/hand-machined-socket-reference.png。
- V2/V3/V4/V5等阶段截图是历史资料，索引在 `references/archive/2d-card-history.md`；不要从文件名的版本号或历史交接中选择“最新设计”。用户当次反馈优先于所有文件。
- 默认棋盘取景为b722ff7上一交付的90%，近看镜头独立。不得因修改手牌而重新放大棋盘、裁掉人物，或恢复跨格细弧线/传输亮点。
- 只修改实验源码/资源；源码位于本目录src，运行产物位于../flow-v1/three-lab/runtime，使用npm run build生成，不能只改生成JS。
- 本席3D手牌只接收本席手牌用于显示，公开棋盘仍只接收公开view/motion；不修改计分规则和玩家档案。
