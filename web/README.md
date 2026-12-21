# Midnight Manor · Web / 网页版

[**Play online · 在线试玩**](https://midnight-manor-paw-heist.silveryimpala128.chatgpt.site/)　|　[Both editions · 返回项目首页](../README.md)

Your saved castle is the home screen. Tap the castle to edit it or choose **Shop** to spend Tesser on rooms, guards and traps. Use **Test layout** to try a draft before saving. **Solo Run** generates a separate mansion. Only online races pay Tesser.

首页展示你保存的城堡。点击城堡直接编辑，或进入「商店」用 Tesser 购买房间、守卫和陷阱。可以在保存之前「测试布局」。「单人潜入」会生成另一座随机庄园。只有双人对战会结算 Tesser。

## Live tuning · 实时数值管理

[Open the balance sheet · 打开数值管理页](https://midnight-manor-paw-heist.silveryimpala128.chatgpt.site/balance.html)

- On desktop Chrome or Edge, link your private workbook and keep the tab open. Save numeric changes in column D. On mobile, unlock with C5 and edit online. Changes go to the game only. The page does not write back to your workbook.<br>
  电脑 Chrome 或 Edge 连接私人 Excel，保持网页开启，修改 D 列并保存。手机可用 C5 解锁网页直接编辑。修改只同步到游戏，不回写 Excel。
- The editor checks ranges and versions before publishing to everyone. New movement, trap and reward settings apply to future actions or settlement. Energy capacity and timers are set at match start. Starting currency applies only to new profiles. Values below are defaults.<br>
  管理页校验范围和版本，更新对所有人有效。移动、陷阱和奖励按后续动作或结算时的设置计算。能量上限和计时在开局时确定，初始资金只影响新账号。下文列出默认数值。
- Self-hosting requires a private runtime secret named `BALANCE_KEY` for writes. Keep the key and workbook out of Git. The template uses C5 for that code, H9 onward for IDs from [specs](client/rules.mjs) and D9 onward for their numbers.<br>
  自行部署时需设置服务端密钥 `BALANCE_KEY` 才能修改数值。请勿将管理码或私人表格上传仓库。模板 C5 放管理码，从第 9 行起 H 列填参数 ID，D 列填数值。

## Edit your castle · 编辑城堡

- Drag an item from inventory to a room or move it directly between rooms. Swapping traps leaves guards in place. Drop an expansion on an empty upper tile to move the room and everything in it. The ladder reconnects automatically.<br>
  从库存拖入道具，或在房间之间拖动。交换陷阱时守卫留在原处。把扩建房拖到上方空格即可连同房内物品一起搬迁，梯子自动重接。
- Drag to **Remove** to return an item, or choose **Remove** and tap a tile. **Undo** reverses an edit. The blue **i** explains each item. A green check means all copies are in use. Every profile starts with one of each trap. Existing profiles receive missing types.<br>
  拖到地图上方的「移除」即可收回，也可以选「移除」后点房间。点「撤销」可还原上一步。蓝色 **i** 显示道具说明，绿色对勾表示已全部放置。每种陷阱初始各一件，旧存档会补齐缺少的种类。
- Use **Settings** on the home screen to edit your name, remap the four movement keys, interact key and solo map key, or send feedback. Your opponent sees your name in the lobby. Arrow keys always work. Tesser continuously morphs through six iridescent shapes. Agents climb ladders one rung at a time.<br>
  主界面「设置」可修改昵称、四个方向键、互动键和单人地图键，也可提交反馈。对手能在等候室看到昵称。方向键始终可用。流彩 T 币在六种形状间连续旋转变形，角色爬梯时会交替伸手和抬脚。

## Play together · 双人对战

1. Open **PvP Race** and create a room. A friend can join using the six digits. Both players ready up for a five-second countdown.<br>
   在「双人对战」创建房间，好友输入六位房间号即可加入。双方准备后倒计时 5 秒。
2. Your saved defenses are on the left and your target is on the right. Choose an agent and a yellow door. Wait in the entrance as long as you want. The 150-second match clock keeps running.<br>
   左边是自己保存的布防，右边是对手城堡。选择角色和黄门。入口半房间可以自由等待，150 秒比赛总计时照常进行。
3. Step inward. During play you see your current room and a minimap of discovered rooms. The rival’s position appears only while picking a replacement after a capture. Picking an agent hides it immediately, including on reconnect.<br>
   向内走进入房间。操作时只能看到当前房间和记录探索进度的小地图。只有被抓后重新选角时才能看到对手位置。选好新角色后立即隐藏，重连也一样。
4. Tap a chest to open it. Take the real treasure out through a green door to win. If caught carrying it, send the next agent to the glowing room to recover it. A timeout or two eliminated crews results in a draw. Quitting an active match forfeits its rewards.<br>
   点宝箱才会打开，先带真宝箱从绿门逃出的人获胜。携宝被抓后，换角色回小地图上发光的房间取回宝箱。超时或双方全部出局算平局。比赛开始后主动退出，本局收益为零。

| Action · 操作 | Touch or mouse · 触摸或鼠标 | Default keys · 默认键位 |
| --- | --- | --- |
| Agent · 选角色 | Tap a portrait · 点头像 | 1–3 |
| Entrance · 选入口 | Yellow door · 黄门 | 4–9, left then right from the top · 从上到下，每层先左后右 |
| Move · 移动 | Swipe or tap an arrow · 滑动或点箭头 | WASD / ↑ ↓ ← → |
| Open chest · 开箱 | Tap the chest · 点宝箱 | Space · 空格 |
| Escape a bell · 挣脱巨钟 | Tap 10 times · 点 10 次 | Space × 10 · 空格 10 次 |
| Change view · 切换视角 | Solo or practice only · 仅单人或布防测试 | M |

## Build and defend · 建造与防守

- Start with 3 floors of 5 rooms. Expand to 6 floors and 30 rooms, one tile at a time. Floating rooms get a slower ladder connection. Saving checks paths to the exits.<br>
  初始 3 层，每层 5 间。逐格扩建，最多 6 层、30 间。悬空房间自动连接梯子，爬梯速度稍慢。保存时检查通往出口的路径。
- Place up to 4 guards and 16 traps. One guard and one trap may share a room. Each chest needs a separate room in the middle three columns with at least two connections. Place one treasure and up to two decoys. Each side needs an entrance free of direct damage.<br>
  最多放 4 名守卫和 16 个陷阱。一个房间可以同时放一个守卫和一个陷阱。放置 1 个真箱和最多 2 个假箱，宝箱独占中间三列的房间，每个至少有两条相邻通路。左右各留至少一个无直接伤害的入口房。
- A sleeping guard cannot catch you. A guard that hears a noise takes one second to wake. A trap that wakes a guard in its own room gives you time to recover before that guard starts moving. Walking, bugs and mouse traps are silent.<br>
  睡着的守卫不会抓人。听到声音后，守卫用 1 秒醒来。同房陷阱惊醒的守卫会等控制结束再动。普通走路、虫子和捕鼠夹都无声。
- Jump up or down and a guard in the room you left will follow to the landing room. Takeoff and landing are audible in the room and its immediate left and right neighbors. Landing among pigeons keeps the side rooms quiet. Climbing a ladder draws guards at either end to the destination.<br>
  无论向上跳还是向下跳，起跳房间里的守卫都会跟到落点。起跳声和落地声各传到本房及左右相邻房，落在信鸽房时左右房间听不到落地声。爬梯声会把梯子两端的守卫引到目的地。
- Guards search the last sound they heard. A noisy trap draws them to that trap. They move horizontally or vertically, finish a jump or climb before turning, and retrace their steps if the search fails. Walking away quietly leaves the guard searching the old location.<br>
  守卫沿上下左右四个方向去搜索最近听到的声源。发声的陷阱会把守卫引到陷阱房。跳跃或爬梯途中会先到另一端再改道。安静走开后，守卫仍会搜索上一个声源，找不到人就原路返回。
- A decoy catches one agent if opened first. Opening the real chest can seal up to two doors. Unused decoys then release at most one temporary gray dog, which can catch once.<br>
  先点开的假箱只会抓走一名角色。打开真箱后最多封两扇门，剩余假箱合计最多释放一只只能抓人一次的临时灰狗。
- Shared energy is `300 + 30 × (rooms − 15)`. Inside, 1 energy drains every 0.2 seconds. A level-one mouse trap costs 120 once. Level-one bugs cost 4 every 0.5 seconds while exposed.<br>
  共享能量为 `300 + 30 × (房间数 − 15)`。入内后每 0.2 秒消耗 1 点。一级捕鼠夹单次扣 120，一级虫子在接触期间每 0.5 秒扣 4。
- Consecutive traps of the same type deal 100%, 80%, 60%, 40%, then 20% damage. The fifth tier is the floor. Control applies once per chain at its normal duration. A different type, two safe rooms or a fresh agent resets the chain.<br>
  连续触发同类陷阱的伤害依次为 100%、80%、60%、40%、20%，第五次后保持 20%。同一串控制只生效一次，时长不叠加。换类型、连续经过两间安全房或换角色后重置。

Gameplay maps hide all guards. Only guards in the current room appear in close-up. Adjacent rooms show a question mark, with a marker for lost treasure. The editor still shows your placements.

游戏地图隐藏所有守卫，房间近景只显示同房守卫。左右邻室显示问号，遗失宝箱保留标记。布防编辑界面仍显示自己的守卫。

## Tesser · 商店与收益

Each new profile starts with 200 Tesser. The first extra room costs 70. After buying `k` additional rooms, the next costs `round(70 × 1.25ᵏ)`. Guards 2–4 cost 450, 1050 and 2100. The second decoy costs 850. Trap upgrades apply to every copy of the same type. See [the catalogue](client/rules.mjs) for all prices and levels.

新存档有 200 Tesser。第一间扩建房 70，已购买 `k` 间后，下一间价格为 `70 × 1.25ᵏ` 四舍五入。第 2 至第 4 名守卫分别为 450、1050、2100，第二个假箱为 850。升级对全部同类陷阱生效。[价格表和等级](client/rules.mjs) 与游戏共用。

| Match event · 对局事件 | Tesser |
| --- | --- |
| Each room arrival, including revisits · 每次进入任何房间，含重复经过 | +3–7, capped at 120 per match · 单局上限 120 |
| Each guard capture · 己方守卫每次抓捕 | +50 |
| Win · 胜利 | +30 |
| Draw or loss · 平局或失败 | +10 |
| Win with all agents · 全员存活并获胜 | +90 extra · 额外奖励 |

Escaping with the treasure multiplies the entire subtotal once. With one, two or three surviving agents, the random integer multiplier is ×1–4, ×2–6 or ×4–8 respectively. Tesser is earned and spent only in the game.

携宝逃出后，所有奖励相加再乘一次随机整数倍率。存活 1、2、3 名角色分别对应 ×1–4、×2–6、×4–8。Tesser 仅供游戏内获取和使用。

## Run locally · 本地运行

Use Node.js 22.13+ with built-in SQLite. No package installation is needed for play, tests or builds. Run from the repository root.

使用带内置 SQLite 的 Node.js 22.13 或更新版本。在仓库根目录运行以下命令。游戏、测试和构建均无需额外安装依赖。

```sh
cd web
npm run dev
```

Open [player one](http://localhost:4173/) and [a second guest](http://localhost:4173/?guest=1) in separate tabs. Create a room and join from the second tab. Local saves use `manor.sqlite`. A browser stores the key to its profile. Clearing site data or switching browsers can disconnect you from that profile.

分别打开[玩家一](http://localhost:4173/)和[第二位访客](http://localhost:4173/?guest=1)，即可用两个标签页测试房间号对战。本地进度写入 `manor.sqlite`。浏览器保存访问存档的标识，清除网站数据或更换浏览器可能无法找回原进度。

Run these commands in `web/` to check the game and build a Worker.

在 `web/` 目录执行以下命令进行测试并构建 Worker。

```sh
npm test
npm run build
```

The build emits `dist/server/index.js`. It serves the game and its API together. Bind a D1 database as `DB` and apply pending [SQL migrations](drizzle/) in numeric order. Keep the optional server-only testing value in a runtime secret named `TESSER_TEST_CODE`. Regular messages go to the private feedback table. Static hosting alone cannot run multiplayer or save profiles.

构建产物 `dist/server/index.js` 同时提供网页和 API。首次部署时将 D1 数据库绑定为 `DB` 并按编号顺序执行尚未应用的 [SQL 迁移](drizzle/)。可选测试口令仅配置在服务端环境密钥 `TESSER_TEST_CODE` 中。普通反馈独立保存在私有反馈表。纯静态托管无法处理联机和存档。

| Source · 源码 | Responsibility · 用途 |
| --- | --- |
| [client/main.mjs](client/main.mjs) · [client/guide.mjs](client/guide.mjs) | Home, editor, shop, input and bilingual text · 首页、编辑器、商店、输入和双语文本 |
| [client/architecture.mjs](client/architecture.mjs) · [client/view.mjs](client/view.mjs) | Castle, tesseract projection, current room and map · 城堡、超立方体投影、当前房间与地图 |
| [client/engine.mjs](client/engine.mjs) · [client/rules.mjs](client/rules.mjs) | Movement, traps, guard paths, inventory and layout checks · 移动、陷阱、守卫寻路、库存与布局检查 |
| [server/api.mjs](server/api.mjs) | Profiles, seats, race clock, visibility and rewards · 存档、房间、比赛计时、视野和结算 |
| [tests/](tests/) | Rules, online matches and interaction tests · 规则、对战和交互测试 |

Nunito is distributed under the [SIL Open Font License](client/nunito-license.txt). Nunito 字体附带 [SIL 开放字体许可证](client/nunito-license.txt)。
