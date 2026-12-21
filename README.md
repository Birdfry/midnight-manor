# Midnight Manor · 午夜庄园

**[Play in your browser · 打开网页版](https://midnight-manor-paw-heist.silveryimpala128.chatgpt.site/)**　|　[Web rules and setup · 网页规则与运行说明](web/README.md)

Build a floating castle, hide the treasure and challenge a friend to a race. Open **PvP Race**, create a room and share the six-digit code. The first player to escape with the other castle’s treasure wins. Choose **EN** to switch to Chinese.

建造自己的浮空城堡，藏好真宝箱，再邀请好友来一场夺宝赛。选「双人对战」创建房间，把六位房间号发给好友。谁先从对方城堡带出真宝箱，谁就赢。游戏默认英语，点击「EN」即可切换中文。

| Edition · 版本 | Start here · 入口 | Features · 功能 |
| --- | --- | --- |
| Web · 网页版 | [web/](web/) | Online PvP, solo play, castle editor and Tesser shop · 在线双人对战、单人潜入、城堡编辑与 Tesser 商店 |
| Godot 4.8 · 离线版 | [project.godot](project.godot) | Original offline single-player project · 原有的离线单人项目 |

## Godot 4.8 · Offline play / 离线玩法

An editable 2D heist game for Godot 4.8, using GDScript and the Compatibility renderer. The game runs offline.

### Play · 开始游戏

1. Open Godot 4.8. Choose **Import** and select the project ZIP, or unzip it and select **project.godot**.
2. Allow the first asset import to finish. Press **F5** to play.
3. Choose an agent and tap a yellow door. Take a step inward when ready. The crew has 300 shared energy. The clock pauses in the entrance.
4. Tap a chest to open it. If you have the real treasure, leave through any open green door. If caught carrying it, your next agent must reach the glowing room to recover it.

用 Godot 4.8 导入根目录的 `project.godot`，等资源首次导入完后按 **F5**。选好角色和黄门后，在入口半房间向内走。三名角色共用 300 点能量，离线版在入口暂停计时。点开真宝箱，走绿门撤离。带宝被抓后，换角色回发光的房间取回宝箱。

### Controls · 操作

| Action · 操作 | Touch or mouse · 触摸或鼠标 | Keyboard · 键盘 |
| --- | --- | --- |
| Pick an agent · 选角色 | Tap a card | 1, 2, 3 |
| Choose a door · 选门 | Tap an entrance | A/B top, C/D middle, E/F bottom |
| Walk or jump · 行走或跳跃 | Swipe or tap an arrow | Arrows or WASD |
| Open chest or tap free of a bell · 开箱或挣脱巨钟 | Tap the chest or the screen during a bell | Space or Enter |
| Inspect rooms or start escape · 查看地图或撤离 | Tap the minimap or green button | M |
| Pause or resume · 暂停或继续 | Tap the pause button | Esc |

Tap **EN** to switch between English and Chinese. The question mark opens the full trap and movement guide. Sound and language choices persist locally.

点击 **EN** 切换语言，点问号打开陷阱和移动说明。触屏可直接点角色、入口、宝箱和小地图，滑动或点箭头移动。键盘从顶层到下层依次用 A/B、C/D、E/F 选择左右门。语言和声音设置保存在本地。

### Edit the game · 修改游戏

- **main.tscn** is the launch scene. The game draws its rooms and UI at runtime. Press F5 to see the board.
- **heist.gd** contains room generation, timing, trap rules, dog routes, capture and recovery. Change the constants at the top to tune the balance.
- **manor.gd** draws the game, lays out buttons, and handles input. The folder **art** contains the individual character frames, props, rooms and fonts.
- **effects.gd** generates short sound effects locally. **words.gd** contains the two languages and field guide.
- New runs use a randomized layout. For reproducible debugging use Game.new(2026) in restart().

启动场景是 `main.tscn`。房间和界面在运行时绘制。`heist.gd` 负责地图、计时、陷阱、守卫和宝箱，`manor.gd` 负责绘制与输入，`effects.gd` 生成音效，`words.gd` 存放双语文本，`art/` 存放图像和字体。调试时可在 `restart()` 里用 `Game.new(2026)` 固定地图。

### Automated tests · 自动测试

Run these commands in the extracted project folder using the Godot 4.8 executable.

```sh
godot --headless --import
godot --headless --script tests/rules.gd
godot --headless --script tests/scene.gd
```

The first suite checks the rules and 500 randomized layouts. The second runs the scene in portrait and landscape and sends pointer and keyboard inputs.

在项目根目录用 Godot 4.8 执行以上命令。第一组测试检查游戏规则和 500 张随机地图，第二组测试检查横竖屏、点击和键盘操作。

### Credits · 致谢

Game art adapted from the original Midnight Manor browser project. The Nunito font and the subset of Noto Sans CJK used for Simplified Chinese are included with their SIL Open Font License notices in **art**. The Godot engine is installed separately.

游戏美术改编自 Midnight Manor 原网页版。Nunito 和简体中文 Noto Sans CJK 子集的 SIL Open Font License 声明位于 `art/`。Godot 引擎需单独安装。
