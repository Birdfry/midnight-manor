extends RefCounted

const WORDS = {
	"pick": [
		"Choose an agent, then tap a yellow door",
		"选择一名特工，再点击黄色的门"
	],
	"send": [
		"Tap a yellow door to enter",
		"点击黄色的门潜入宅邸"
	],
	"red": [
		"Red",
		"小红"
	],
	"orange": [
		"Orange",
		"小橙"
	],
	"yellow": [
		"Yellow",
		"小黄"
	],
	"fox": [
		"Red fox",
		"红狐狸"
	],
	"tiger": [
		"Orange tiger",
		"橙老虎"
	],
	"bunny": [
		"Yellow rabbit",
		"黄兔子"
	],
	"help": [
		"How to play",
		"游戏说明"
	],
	"soundOn": [
		"Turn sound on",
		"开启音效"
	],
	"soundOff": [
		"Mute sound",
		"关闭音效"
	],
	"language": [
		"Language",
		"语言"
	],
	"pause": [
		"Pause",
		"暂停"
	],
	"paused": [
		"Game paused",
		"已暂停"
	],
	"close": [
		"Close",
		"关闭"
	],
	"resume": [
		"Resume",
		"继续游戏"
	],
	"restart": [
		"New mansion",
		"新宅邸"
	],
	"confirm": [
		"Start a new heist?",
		"重新开始？"
	],
	"confirmText": [
		"This run will end. The next mansion will have new guard posts, traps and chests.",
		"本局进度将丢失，守卫、陷阱和宝箱的位置会重新生成。"
	],
	"cancel": [
		"Keep playing",
		"返回游戏"
	],
	"start": [
		"Play again",
		"再玩一次"
	],
	"steal": [
		"Find the treasure",
		"找到真宝箱"
	],
	"escape": [
		"Escape the manor",
		"带宝箱逃离"
	],
	"map": [
		"View mansion",
		"查看宅邸"
	],
	"back": [
		"Back to room",
		"返回房间"
	],
	"caught": [
		"Agent caught! Choose another agent",
		"特工被捕！ 请换一名特工"
	],
	"dog": [
		"Caught by a guard! Pick another agent",
		"被看门狗抓住了！ 请换一名特工"
	],
	"fake": [
		"Decoy chest! Pick another agent",
		"假宝箱！ 请换一名特工"
	],
	"reveal": [
		"Treasure found! Escape through a green door",
		"找到宝箱！ 从绿色的门逃走"
	],
	"out": [
		"Reach a green door, then move outside",
		"靠近绿色的门，再向外移动"
	],
	"search": [
		"Find the real chest and escape",
		"找到真宝箱，再逃出宅邸"
	],
	"escapeNow": [
		"Start escape",
		"开始撤离"
	],
	"move": [
		"Swipe or use the arrow keys to move",
		"滑动屏幕或按方向键移动"
	],
	"moveMobile": [
		"Swipe to move one room",
		"滑动一次，移动一间房"
	],
	"exit": [
		"Move through the green door to escape",
		"向绿色的门移动即可逃离"
	],
	"noExit": [
		"Find the real treasure first",
		"先找到真宝箱"
	],
	"closed": [
		"That door is locked",
		"这扇门已锁"
	],
	"dizzy": [
		"Dizzy! You’ll stumble in the next room",
		"头晕！下个房间会踉跄"
	],
	"stumble": [
		"Stumbling…",
		"站稳脚步中…"
	],
	"bellFree": [
		"Tap to escape",
		"点击脱困"
	],
	"tap": [
		"Tap anywhere to break free",
		"点击屏幕挣脱大钟"
	],
	"lost": [
		"Heist failed",
		"行动失败"
	],
	"won": [
		"Treasure secured!",
		"夺宝成功！"
	],
	"energy": [
		"Out of energy",
		"能量耗尽"
	],
	"lastGuard": [
		"The guard caught your last agent.",
		"看门狗抓到了最后一名特工。"
	],
	"lastFake": [
		"The decoy caught your last agent.",
		"最后一名特工打开了假宝箱。"
	],
	"battery": [
		"Energy",
		"能量"
	],
	"life": [
		"Lives",
		"生命"
	],
	"left": [
		"Left",
		"左"
	],
	"right": [
		"Right",
		"右"
	],
	"up": [
		"Up",
		"上"
	],
	"down": [
		"Down",
		"下"
	],
	"team": [
		"Select agent",
		"选择特工"
	],
	"chooseFirst": [
		"Choose an agent first",
		"请先选择特工"
	],
	"floor": [
		"Floor",
		"楼层"
	],
	"cans": [
		"Empty cans",
		"空罐头"
	],
	"peel": [
		"Banana peel",
		"香蕉皮"
	],
	"bell": [
		"Giant bell",
		"巨钟"
	],
	"paddle": [
		"Paddle arm",
		"机械球拍"
	],
	"boards": [
		"Squeaky floor",
		"吱呀地板"
	],
	"bugs": [
		"Biting bugs",
		"咬人虫"
	],
	"snap": [
		"Mouse trap",
		"捕鼠夹"
	],
	"tv": [
		"Spiral TV",
		"催眠电视"
	],
	"birds": [
		"Four messenger pigeons",
		"四只信鸽"
	],
	"siren": [
		"Tower alarm",
		"楼层警报器"
	],
	"cleared": [
		"Sprung mouse trap · Safe",
		"捕鼠夹已触发，安全"
	],
	"creak": [
		"The floor creaks when you leave",
		"离开时地板会发出响声"
	],
	"ready": [
		"Got it",
		"明白了"
	],
	"stun": [
		"Stunned",
		"眩晕"
	],
	"enterRight": [
		"Swipe right or tap right to walk in",
		"向右滑动或点击右键进入"
	],
	"enterLeft": [
		"Swipe left or tap left to walk in",
		"向左滑动或点击左键进入"
	],
	"decoy": [
		"Decoy chest!",
		"假宝箱！"
	],
	"tapChest": [
		"Tap the chest to open it, or keep moving",
		"点击开箱，或继续移动"
	],
	"openChest": [
		"Open chest",
		"打开宝箱"
	],
	"emptyChest": [
		"Empty chest",
		"空宝箱"
	],
	"retrieve": [
		"Recover the treasure",
		"取回宝箱"
	],
	"dropped": [
		"Treasure dropped! Send another agent",
		"宝箱掉落了！ 派另一名特工取回"
	],
	"recover": [
		"Return to the glowing chest on the map",
		"返回地图上发光的宝箱所在房间"
	],
	"recovered": [
		"Treasure recovered!",
		"宝箱已取回！"
	]
}

const GUIDE = ["[color=#ffd36a]Entering the manor[/color]\nPick an agent and a yellow door. Each entrance has a safe half-room. Swipe inward or tap the direction button to begin. Use swipes, arrows or WASD to move. A move always ends at the next room’s center.\n\nYour three agents share 300 energy. Walking in starts the drain of 1 every 0.2 seconds. Each catch costs one agent. Lose all three hearts or run out of energy and the heist ends.\n\n[color=#ffd36a]Chests and escape[/color]\nTap a chest or press Space to open it. You can also pass it by. A fake chest releases a gray dog that catches you once. If you find the real treasure first, the unopened decoy releases a gray guard that disappears after one catch.\n\nThe real chest seals two unused doors. Carry the treasure out through a green door. If caught, return to the room marked by a glowing chest to pick it back up.\n\nThe mini-map shows explored rooms. Black rooms are unknown. Gray items are spent. Tap the map to pause and see the whole mansion.\n\n[color=#ffd36a]Three guard dogs[/color]\nWalking takes 2.5 seconds per room. Passing a sleeping dog wakes it in 1 second, then it chases you for one room. Jumping away also counts as passing it. Landing alerts your room and both rooms beside it.\n\nDogs take 3 seconds per room. They ignore new sounds while awake. For a diagonal target they choose either direction first with equal odds, pace once, then retrace the route. You can pass each other in midair.\n\n[color=#ffd36a]Eight traps per mansion[/color]\nTimed stuns last 2.5 seconds. The bell holds you until you tap free.\n\n[color=#85e6ce]Empty cans[/color]\nLose 30 energy. The crash carries two rooms to either side.\n\n[color=#85e6ce]Banana peel[/color]\nLose 15 energy. Only the entire floor below hears the slip.\n\n[color=#85e6ce]Giant bell[/color]\nLose 30 energy. Inside the bell, you’re safe from dogs. Tap 10 times to get out. Each tap costs 1 energy and alerts the four adjacent rooms in a cross. Dogs can catch you as soon as you’re free.\n\n[color=#85e6ce]Paddle arm[/color]\nThe paddle hits back toward your entry point for 50 damage. Silent.\n\n[color=#85e6ce]Squeaky floor[/color]\nTriggers only as you leave. You stop for 2.5 seconds and the sound travels two rooms to each side.\n\n[color=#85e6ce]Biting bugs[/color]\nLose 20 energy every half second in the room. Silent.\n\n[color=#85e6ce]Mouse trap[/color]\nLose 120 energy. It works only once. Silent.\n\n[color=#85e6ce]Spiral TV[/color]\nYou stumble again for 2.5 seconds in the next room. Silent.\n\n[color=#85e6ce]Four messenger pigeons[/color]\nLose 25 energy. Sound travels diagonally. Landing here won’t alert rooms directly to the left or right.\n\n[color=#85e6ce]Tower alarm[/color]\nLose 25 energy. The whole column hears it.\n\n","[color=#ffd36a]潜入宅邸[/color]\n选择特工和一扇黄门。门内有半间安全房。向内滑动或点击方向键开始。可用滑动、方向键或 WASD 移动。每步都必须走到下一间房中心。\n\n三名特工共用 300 能量。走进宅邸后每 0.2 秒扣 1 能量。每被捕一次损失一名特工。三颗心用完或能量耗尽即失败。\n\n[color=#ffd36a]宝箱和逃脱[/color]\n点击宝箱或按空格开箱，也可以直接走过。打开假宝箱会被灰狗抓一次。如果先开真宝箱，未开的假宝箱会放出一只灰色守卫，抓人一次就消失。\n\n真宝箱会封锁两扇未使用的门。带着宝箱从绿门逃走。被捕后须回到地图上宝箱发光的房间，自动捡回宝物。\n\n小地图显示已探索房间。黑色代表未知，灰色物品代表已失效。点击小地图暂停并查看整栋宅邸。\n\n[color=#ffd36a]三只看门狗[/color]\n横向每间房需要 2.5 秒。经过睡狗 1 秒后，它会醒来追一间房。跳离狗所在房间也算经过。落地会惊动本房和左右邻室。\n\n狗移动一间房需要 3 秒。清醒时忽略新声音。目标在斜向时，它们等概率选择先横移或先竖移，巡视一次后原路返回。空中交错不会被抓。\n\n[color=#ffd36a]每座宅邸有八个陷阱[/color]\n定时眩晕持续 2.5 秒。巨钟需要点击脱困。\n\n[color=#85e6ce]空罐头[/color]\n扣 30 能量，声音传到左右各两间房。\n\n[color=#85e6ce]香蕉皮[/color]\n扣 15 能量，只有正下方一整层能听到。\n\n[color=#85e6ce]巨钟[/color]\n扣 30 能量。钟内不会被抓。点击 10 次脱困，每次扣 1 能量并惊动上下左右四间房。脱困后立即失去保护。\n\n[color=#85e6ce]机械球拍[/color]\n球拍朝你来时的方向拍打，扣 50 能量。无声。\n\n[color=#85e6ce]吱呀地板[/color]\n只在离开时触发。停顿 2.5 秒，声音传到左右各两间房。\n\n[color=#85e6ce]咬人虫[/color]\n在房间里每 0.5 秒扣 20 能量。无声。\n\n[color=#85e6ce]捕鼠夹[/color]\n扣 120 能量。只触发一次。无声。\n\n[color=#85e6ce]催眠电视[/color]\n进入下一间房后还会再眩晕 2.5 秒。无声。\n\n[color=#85e6ce]四只信鸽[/color]\n扣 25 能量，声音沿对角线传播。跳入时不会惊动左右两间房。\n\n[color=#85e6ce]楼层警报器[/color]\n扣 25 能量，声音沿整列传播。\n\n"]
