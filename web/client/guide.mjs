export const languages={
 pick:['Choose an <strong>agent</strong>, then tap a <strong>yellow door</strong>','选择一名<strong>特工</strong>，再点击<strong>黄色的门</strong>'],
 send:['Tap a <strong>yellow door</strong> to enter','点击<strong>黄色的门</strong>潜入宅邸'],
 red:['Red','小红'],orange:['Orange','小橙'],yellow:['Yellow','小黄'],
 fox:['Red fox','红狐狸'],tiger:['Orange tiger','橙老虎'],bunny:['Yellow rabbit','黄兔子'],
 help:['How to play','游戏说明'],soundOn:['Turn sound on','开启音效'],soundOff:['Mute sound','关闭音效'],
 language:['Language','语言'],pause:['Pause','暂停'],paused:['Game paused','已暂停'],close:['Close','关闭'],
 resume:['Resume','继续游戏'],restart:['New mansion','新宅邸'],confirm:['Start a new heist?','重新开始？'],
 confirmText:['This run will end. The next mansion will have new guard posts, traps and chests.','本局进度将丢失，守卫、陷阱和宝箱的位置会重新生成。'],
 cancel:['Keep playing','返回游戏'],start:['Play again','再玩一次'],steal:['Find the treasure','找到真宝箱'],escape:['Escape the manor','带宝箱逃离'],
 map:['View mansion','查看宅邸'],back:['Back to room','返回房间'],caught:['<em>Agent caught!</em> Choose another agent','<em>特工被捕！</em> 请换一名特工'],
 dog:['<em>Caught by a guard!</em> Pick another agent','<em>被看门狗抓住了！</em> 请换一名特工'],
 fake:['<em>Decoy chest!</em> Pick another agent','<em>假宝箱！</em> 请换一名特工'],
 reveal:['<strong>Treasure found!</strong> Escape through a green door','<strong>找到宝箱！</strong> 从绿色的门逃走'],
 out:['Reach a <strong>green door</strong>, then move outside','靠近<strong>绿色的门</strong>，再向外移动'],
 search:['Find the real chest and escape','找到真宝箱，再逃出宅邸'],escapeNow:['Start escape','开始撤离'],
 move:['Swipe or use the arrow keys to move','滑动屏幕或按方向键移动'],moveMobile:['Swipe to move one room','滑动一次，移动一间房'],
 exit:['Move through the green door to escape','向绿色的门移动即可逃离'],noExit:['Find the real treasure first','先找到真宝箱'],closed:['That door is locked','这扇门已锁'],
 dizzy:['Dizzy! You’ll stumble in the next room','头晕！下个房间会踉跄'],stumble:['Stumbling…','站稳脚步中…'],
 bellFree:['Tap to escape','点击脱困'],tap:['Tap the bell or the button to break free','点击大钟或下方按钮挣脱'],lost:['Heist failed','行动失败'],won:['Treasure secured!','夺宝成功！'],
 energy:['Out of energy','能量耗尽'],lastGuard:['The guard caught your last agent.','看门狗抓到了最后一名特工。'],lastFake:['The decoy caught your last agent.','最后一名特工打开了假宝箱。'],
 battery:['Energy','能量'],life:['Lives','生命'],left:['Left','左'],right:['Right','右'],up:['Up','上'],down:['Down','下'],
 team:['Select agent','选择特工'],chooseFirst:['Choose an agent first','请先选择特工'],floor:['Floor','楼层'],
 cans:['Empty cans','空罐头'],peel:['Banana peel','香蕉皮'],bell:['Giant bell','巨钟'],paddle:['Paddle arm','机械球拍'],boards:['Squeaky floor','吱呀地板'],bugs:['Biting bugs','咬人虫'],snap:['Mouse trap','捕鼠夹'],tv:['Spiral TV','催眠电视'],birds:['Pigeons','信鸽'],siren:['Tower alarm','楼层警报器'],
 cleared:['Sprung mouse trap · Safe','捕鼠夹已触发，安全'],creak:['The floor creaks when you leave','离开时地板会发出响声'],
 ready:['Got it','明白了'],stun:['Stunned','眩晕'],
 enterRight:['Swipe right or tap right to walk in','向右滑动或点击右键进入'],
 enterLeft:['Swipe left or tap left to walk in','向左滑动或点击左键进入'],
 decoy:['Decoy chest!','假宝箱！'],tapChest:['Tap the chest to open it, or keep moving','点击开箱，或继续移动'],
 openChest:['Open chest','打开宝箱'],emptyChest:['Empty chest','空宝箱'],retrieve:['Recover the treasure','取回宝箱'],
 dropped:['<em>Treasure dropped!</em> Send another agent','<em>宝箱掉落了！</em> 派另一名特工取回'],
 recover:['Return to the <strong>glowing chest</strong> on the map','返回地图上<strong>发光的宝箱</strong>所在房间'],
 recovered:['Treasure recovered!','宝箱已取回！']
}
export function icon(n){return '<i class="item" aria-hidden="true" style="background-image:var(--icon'+n+')"></i>'}
Object.assign(languages,{
 lobby:['PvP Race','双人对战'],solo:['Solo Run','单人潜入'],shop:['Shop','商店'],manor:['My castle','我的城堡'],home:['Home','主界面'],
 create:['Create room','创建房间'],join:['Join','加入'],joinTitle:['Join a room','加入房间'],code:['Room code','房间号'],leave:['Leave room','离开房间'],copy:['Copy code','复制房间号'],copied:['Copied','已复制'],
 defend:['My castle','我的城堡'],attack:['Rival castle','对手城堡'],opponent:['Rival','对手'],me:['You','我'],readyUp:['Ready','准备'],unready:['Cancel ready','取消准备'],waiting:['Waiting for a rival…','等待对手加入…'],waiting2:['Waiting for ready…','等待准备…'],go:['Go!','出发！'],
 saving:['Saving…','保存中…'],save:['Save layout','保存布局'],saved:['Layout saved','布局已保存'],undo:['Undo','撤销'],erase:['Remove','移除'],room:['Room','房间'],guard:['Guard','守卫'],real:['Treasure','真宝箱'],decoyItem:['Decoy','假宝箱'],edit:['Edit castle','编辑城堡'],
 layout:['Invalid layout','布局无效'],inner:['Put each chest alone in an interior column.','宝箱必须独占房间，且只能放在中间三列。'],twoLinks:['Each chest needs two adjacent routes.','每个宝箱至少需要两个相邻连接。'],realOnly:['Place exactly one treasure.','请放置一个真宝箱。'],limit:['Limit reached','已达到上限'],short:['None left. Remove one or buy more.','库存不足，请回收或前往商店。'],entrances:['Keep one entrance per side free of direct damage.','左右两边至少各留一个没有直接伤害的入口房。'],route:['All rooms need a route to an exit.','必须保证每间房都能到达出口。'],occupied:['Remove the current item first.','请先移除原有物品。'],buildFirst:['Build a room here first.','先在这里建造房间。'],buyRoom:['Buy another room in the shop.','请先去商店购买房间。'],poor:['Not enough Tesser','Tesser 不足'],ownFirst:['Buy one before upgrading.','先购买一个再升级。'],bought:['Added to inventory','已加入库存'],upgraded:['Upgrade complete','升级成功'],upgrade:['Upgrade','升级'],max:['Max','已满'],buy:['Buy','购买'],stock:['Owned','已拥有'],buildings:['Rooms & guards','房间与守卫'],traps:['Traps','陷阱'],inventory:['Inventory','库存'],
 inRace:['Leave the current room first.','请先退出当前房间。'],invalidCode:['Enter six digits.','请输入六位房间号。'],notFound:['Room missing or expired.','房间不存在或已过期。'],roomFull:['This room is full.','房间已满。'],self:['Open another browser to join.','请在另一浏览器中加入。'],stale:['The room has changed. Reconnecting…','房间已变更，正在重连…'],server:['Connection interrupted. Retrying…','连接中断，正在重试…'],busy:['Please try again.','请重试。'],profile:['Reload to reconnect.','请刷新页面重连。'],
 victory:['Heist won!','夺宝胜利！'],defeat:['Rival wins','对手获胜'],draw:['Draw','平局'],forfeit:['Left the race','已退出比赛'],timeout:['Time is up','时间到'],bothOut:['Both crews are out','双方已无可用角色'],cancelled:['Room closed','房间已关闭'],expired:['Room expired','房间已过期'],reward:['Match reward','比赛奖励'],bonus:['Full crew bonus','全员存活奖励'],guards:['Guard captures','守卫抓捕'],explore:['Exploration','房间探索'],finish:['Total earned','本局获得'],total:['Subtotal','小计'],again:['New race','再来一局'],leaveGame:['Leave race?','退出比赛？'],quit:['Leave','离开'],yes:['Confirm','确定'],stay:['Stay','留下'],focus:['Focus room','放大房间'],noCrew:['Out of agents','角色已用尽'],moveHome:['Start a new solo run?','重新开始单人潜入？'],practice:['Test layout','测试布局'],test:['Practice','布防测试'],online:['Reconnect','重新连接']
})
export const descriptions={
 cans:['Crash travels two rooms to each side.','左右各两间都能听到响声。'],
 peel:['Heard here and across the floor below.','本房和下一整层都能听见。'],
 bell:['Tap 10 times to escape. Each tap costs 1 energy. Safe inside. Sound travels in a cross.','敲 10 次脱困，每次消耗 1 点能量。钟内安全，声音呈十字传播。'],
 paddle:['Slaps toward your entry and alerts both side rooms.','朝进入方向拍击，声音传到左右邻室。'],
 boards:['Creaks on departure. Upgrades extend the reach.','离开才响，升级扩大横向传播范围。'],
 bugs:['Silent bites every half second.','每半秒叮咬一次，无声。'],
 snap:['Silent. Springs only once per heist.','无声，每局只能触发一次。'],
 tv:['Stumble again in the next room. Sound travels vertically.','下一间房还会踉跄，声音向上下传播。'],
 birds:['Sound travels diagonally. Landing here is quiet on both sides.','沿对角线发声，落地不会惊动左右邻室。'],
 siren:['Alerts the entire column.','整列都能听见警报。']
}
export function guide(L,t,keys,c){
  const b=(en,zh)=>L?zh:en
  return [
    ['Race a friend','和好友竞速','Create a six-digit room or join your friend. Both players ready up for a '+c.countdown+'-second countdown. Choose a door on the right. During a raid you see only your room and the discovery map. The rival’s position appears on the left only while replacing a captured agent. Picking a new agent hides it. First out with the treasure wins. At '+c.roundSeconds+' seconds it’s a draw.','创建六位数房间或加入好友。双方准备后倒计时 '+c.countdown+' 秒。在右边选门，进入后只显示当前房间与探索小地图。只在被捕后的换人界面，左边才显示对手位置。选好角色后立即隐藏。先带真宝箱逃出就赢，'+c.roundSeconds+' 秒超时平局。'],
    ['Move & escape','移动与撤离','Pick an agent (1–3) and a yellow door (4–9, left to right from the top). Wait safely in the half-room, then step inward. Use arrows, '+keys.slice(0,4).join(' / ')+' or swipe. In solo or practice, press '+keys[5]+' to change the view. Tap a chest or press '+keys[4]+' to open. A real chest locks up to two doors. Leave through green. Recover a dropped chest in the glowing room.','选角色（1–3）和黄色门（4–9，自上而下每层先左后右），在入口半房间可自由等待，向里走才进入。用方向键、'+keys.slice(0,4).join(' / ')+' 或滑动移动，单人或测试时按 '+keys[5]+' 切换视角。点击或按 '+keys[4]+' 开箱。拿真宝后最多锁两扇门，从绿门离开。被抓后到发光的房间捡回宝箱。'],
    ['Sound & energy','声音与能量','Walking is silent. Guards that hear a jump up or down search the landing room, even if they heard it on the starting floor. Ladders lead them to the other end. Guards wake in '+c.wake+' s and follow the latest sound they hear. A noisy trap draws them to its room. They search, then retrace their steps. A guard woken by a trap in its own room waits for control to return. You lose 1 energy every '+Number((1/c.drain).toFixed(3))+' s indoors. The race clock keeps running.','走路无声。向上或向下跳，起跳层和落地层听见声音的守卫都会去落点搜索。爬梯时守卫也会追到另一端。守卫需要 '+c.wake+' 秒醒来，随后追查最近听到的声音。发声陷阱会把守卫引到陷阱房。搜索无果后原路返回。同房陷阱惊醒的守卫会等控制结束再动。入内每 '+Number((1/c.drain).toFixed(3))+' 秒消耗 1 点能量，比赛计时不停。'],
    ['Inventory','库存','Open Edit castle and tap the blue i on any item for its effects. A check mark means all copies are placed. Drag from inventory or between rooms.','在编辑城堡的库存里点蓝色 i 查看道具效果。对勾代表已全部放置。可以从库存拖入，也能在房间之间拖动。'],
    ['Build upward','向上扩建','Place rooms up to 6 floors. Gaps get ladders. Each chest needs two routes. Keep a safe first room on each side. Use up to 4 guards, 16 traps and 2 decoys. A guard can share a room with one trap. Consecutive hits of the same type scale to 100 / 80 / 60 / 40 / 20%. Control applies once, never refreshes. Two safe rooms or a new type reset the chain.','最多 6 层，悬空处自动接梯子。宝箱需有两条通路，每侧保留一个安全入口。最多 4 守卫、16 陷阱、2 假箱。同房可放一只守卫和一个陷阱。连续触发同类陷阱时，伤害依次为 100%、80%、60%、40%、20%。控制只生效一次，不刷新。连续经过两间未触发陷阱的房或触发异类后重置。'],
    ['Tesser','Tesser 收益','PvP only. Every room visit earns '+c.lootLow+'–'+c.lootHigh+' up to '+c.lootCap+'. Earn '+c.guardBonus+' per guard capture, '+c.win+' for winning or '+c.loss+' for a loss or draw, plus '+c.perfect+' for a flawless win. Escape to multiply the total. With 1 / 2 / 3 survivors the free random bonus is ×1–4 / ×2–6 / ×4–8. Progress is linked to this browser.','仅限 PvP。每次进房获得 '+c.lootLow+'–'+c.lootHigh+'，上限 '+c.lootCap+'。守卫每次抓捕 +'+c.guardBonus+'，胜利 +'+c.win+'，失败或平局 +'+c.loss+'，全员存活胜利再加 '+c.perfect+'。携宝逃出后按幸存 1 / 2 / 3 人，整局免费随机乘以 1–4 / 2–6 / 4–8 倍。进度绑定当前浏览器。']
  ].map(([a,z,d,e])=>'<h3>'+b(a,z)+'</h3><p>'+b(d,e)+'</p>').join('')
}

Object.assign(languages,{
 settings:['Settings','设置'],feedback:['Feedback','反馈'],defaults:['Reset keys','恢复默认按键'],
 settingsSaved:['Settings saved','设置已保存'],badSettings:['Choose six different keys.','请选择六个不同的按键。'],
 badName:['Use up to 16 characters without angle brackets or control characters.','昵称限 16 个字符，不能含尖括号或控制字符。'],
 badFeedback:['Enter a message of up to 600 characters.','请填写 1–600 个字符。'],slowNote:['Please allow 10 seconds between messages.','两次反馈请间隔 10 秒。'],
 thanks:['Thanks! Your feedback was saved.','谢谢，反馈已收到。'],grant:['Test balance credited','测试币已到账'],claimed:['Already claimed on this profile.','这个存档已经领取过了。'],
 skyOnly:['Move extra rooms to the upper three floors.','扩建房可在上面三层移动。']
})
