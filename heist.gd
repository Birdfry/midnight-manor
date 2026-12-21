extends RefCounted
## Simulation coordinates are in rooms. Each center has integer coordinates.
## Time advances only in PLAY once an agent steps out of a foyer.

signal event(kind: String, value: Variant)
enum {PICK, PLAY, REVEAL, CAUGHT, LOST, WON}
enum {OPEN, USED, SEALED}
const TRAPS = ["cans","peel","bell","paddle","boards","bugs","snap","tv","birds","siren"]
const DAMAGE = {"cans":30, "peel":15, "bell":30, "paddle":50, "snap":120, "birds":25, "siren":25}
const LOUD = {"cans":"wide","boards":"wide","peel":"below","bell":"row","siren":"column","birds":"diagonal"}
const WALK = 2.5
const LAUNCH = 0.5
const FLIGHT = 0.5 / 0.6
const DOG_WALK = 3.0
const DOG_LAUNCH = 1.0
const DOG_FLIGHT = 2.0
const WAKE = 1.0
const STUN = 2.5
const TICK = 0.2
const ENERGY = 300
const EPS = 0.000001

var state := PICK
var energy := ENERGY
var lives := [true,true,true]
var doors := [OPEN,OPEN,OPEN,OPEN,OPEN,OPEN]
var rooms := []
var dogs := []
var agent := -1
var bag := false
var dropped := -1
var fake := -1
var reason := ""
var pos := Vector2.ZERO
var cell := 0
var foyer := -1
var direction := 1
var movement := {}
var approach := Vector2.ZERO
var air := false
var hop := 0.0
var dizzy := false
var bell := 0
var stun := 0.0
var ambush := 0.0
var bite := 0.0
var tick_left := TICK
var rng := RandomNumberGenerator.new()

static func center(id: int) -> Vector2:
	return Vector2(id % 5, floori(id / 5.0))

static func index(p: Vector2) -> int:
	return clampi(roundi(p.x),0,4) + 5 * clampi(roundi(p.y),0,2)

static func door_point(id: int) -> Vector2:
	return Vector2(-0.75 if id%2 == 0 else 4.75, floori(id/2.0))

func shuffled(list: Array) -> Array:
	var result = list.duplicate()
	for i in range(result.size()-1,0,-1):
		var j = rng.randi_range(0,i)
		var temp = result[i]
		result[i] = result[j]
		result[j] = temp
	return result

func _init(layout_seed: int = -1):
	if layout_seed >= 0:
		rng.seed = layout_seed
	else:
		rng.randomize()
	var inner := shuffled([1,2,3,6,7,8,11,12,13])
	fake = inner[1]
	var rest := []
	for i in 15:
		var kind := "clear"
		if i == inner[0]:
			kind = "real"
		elif i == fake:
			kind = "fake"
		else:
			rest.append(i)
		var decor = [0,1,2,3]
		if i%5 > 0:
			decor.erase(rooms[i-1].decor)
		if i >= 5:
			decor.erase(rooms[i-5].decor)
		rooms.append({"kind":kind,"seen":false,"spent":false,"decor":shuffled(decor)[0]})
	rest = shuffled(rest)
	for i in 3:
		var home = rest.pop_back()
		rooms[home].kind = "guard"
		add_dog(home,false)
	var traps := shuffled(TRAPS)
	for i in 8:
		rooms[rest[i]].kind = traps[i]

func add_dog(home: int, gray: bool):
	var bed := center(home) + Vector2(0.31 if rng.randf()<0.5 else -0.31,0)
	var d = {"home":home,"gray":gray,"bed":bed}
	settle(d)
	dogs.append(d)

func settle(d):
	d.merge({"pos":d.bed,"mode":"sleep","dir":1 if d.bed.x<center(d.home).x else -1,
		"air":false,"hop":0.0,"path":[],"time":0.0},true)

func choose(i: int):
	if state == PICK and i in [0,1,2] and lives[i]:
		agent = i
		event.emit("choose",i)

func enter(id: int):
	if state != PICK or agent < 0 or doors[id] != OPEN:
		return
	state = PLAY
	foyer = id
	doors[id] = USED
	pos = door_point(id)
	cell = index(pos)
	direction = 1 if id%2 == 0 else -1
	movement = {}
	hop = 0
	air = false
	dizzy = false
	stun = 0
	bell = 0
	bite = 0
	ambush = 0
	tick_left = TICK
	reason = ""
	event.emit("enter",id)

func can_act() -> bool:
	return state == PLAY and movement.is_empty() and stun<=0 and bell==0 and ambush<=0

func can_move(v: Vector2) -> bool:
	if not can_act() or absf(v.x)+absf(v.y)!=1:
		return false
	if foyer>=0:
		return v.x == direction
	var target = pos+v
	if target.y<0 or target.y>2:
		return false
	if target.x>=0 and target.x<=4:
		return true
	return bag and doors[int(pos.y)*2+int(v.x>0)]==OPEN

func move(v: Vector2):
	if not can_move(v):
		return
	var entry = foyer>=0
	var exit = not entry and (pos.x+v.x<0 or pos.x+v.x>4)
	var dest = pos+v*(0.75 if entry or exit else 1.0)
	foyer = -1
	if not entry and rooms[cell].kind == "boards":
		stun = STUN
		noise(cell,"wide")
		event.emit("trap","boards")
	if v.x:
		direction = int(v.x)
	var duration = LAUNCH+FLIGHT if v.y else absf(dest.x-pos.x)*WALK
	movement = {"start":pos,"end":dest,"duration":duration,"t":0.0,"vertical":v.y!=0,"exit":exit}
	air = v.y!=0 and stun<=0

func advance_player(dt: float):
	var m = movement
	if m.t == 0:
		event.emit("jump" if m.vertical else "step",0)
	var last = m.t
	m.t += dt
	if m.vertical:
		air = true
		hop = sin(PI*minf(m.t/LAUNCH,1.0))*0.2
		pos = m.start.lerp(m.end,clampf((m.t-LAUNCH)/FLIGHT,0,1))
		if last<LAUNCH and m.t>=LAUNCH:
			for d in dogs:
				if d.home == cell:
					wake(d,index(m.end))
	else:
		var prev := pos
		pos = m.start.lerp(m.end,minf(1,m.t/m.duration))
		for d in dogs:
			if d.mode=="sleep" and d.pos.y==pos.y and (prev.x-d.pos.x)*(pos.x-d.pos.x)<=0:
				wake(d,index(center(d.home)+Vector2(direction,0)))
	if pos.x>=-0.5 and pos.x<=4.5:
		rooms[index(pos)].seen = true
	if m.t+EPS<m.duration:
		return
	pos = m.end
	hop = 0
	air = false
	movement = {}
	if m.exit:
		state = WON
		event.emit("won",0)
		return
	approach = (m.start-pos).normalized()
	cell = index(pos)
	arrive(m.vertical)

func arrive(vertical: bool):
	var r = rooms[cell]
	var kind = r.kind
	r.seen = true
	if vertical:
		noise(cell,"point" if kind=="birds" else "row")
	if dizzy:
		dizzy = false
		stun = STUN
		event.emit("stumble",0)
	if dropped==cell:
		bag = true
		dropped = -1
		event.emit("recover",0)
	if kind not in TRAPS or r.spent or kind=="boards":
		return
	event.emit("trap",kind)
	if kind in LOUD:
		noise(cell,LOUD[kind])
	if kind == "bell":
		bell = 10
	else:
		stun = STUN
	if kind=="tv":
		dizzy = true
	if kind=="snap":
		r.spent = true
	if kind in DAMAGE:
		damage(DAMAGE[kind])

func tap():
	if state!=PLAY or not bell:
		return
	bell -= 1
	noise(cell,"cross")
	event.emit("ring",bell)
	damage(1)
	collide()

func chest_ready() -> bool:
	return can_act() and foyer<0 and rooms[cell].kind in ["real","fake"] and not rooms[cell].spent

func open_chest():
	if not chest_ready():
		return
	rooms[cell].spent = true
	if cell==fake:
		ambush = 0.72
		return
	bag = true
	var open_doors = []
	for i in 6:
		if doors[i]==OPEN:
			open_doors.append(i)
	for id in shuffled(open_doors).slice(0,2):
		doors[id] = SEALED
	if not rooms[fake].spent:
		rooms[fake].spent = true
		add_dog(fake,true)
	state = REVEAL
	event.emit("treasure",0)

func noise(origin: int, shape: String):
	for d in dogs:
		if d.mode!="sleep":
			continue
		var v = center(d.home)-center(origin)
		var dx = absf(v.x)
		var dy = absf(v.y)
		var heard = false
		match shape:
			"point": heard = dx+dy==0
			"row": heard = dy==0 and dx<=1
			"wide": heard = dy==0 and dx<=2
			"below": heard = v.y==1
			"column": heard = dx==0
			"diagonal": heard = dx==dy
			"cross": heard = dx+dy==1
		if heard:
			wake(d,origin)

func wake(d, goal: int):
	if d.mode!="sleep":
		return
	d.mode = "wake"
	d.time = 0.0
	d.goal = center(goal)

# Draw one random bend per chase and retrace that exact route after pacing.
func plan(d):
	var goal: Vector2 = d.goal
	var vertical_first = goal.x!=center(d.home).x and goal.y!=d.pos.y and rng.randf()<0.5
	var target_x = d.pos.x if goal.x==center(d.home).x and goal.y!=d.pos.y else goal.x
	var route = [d.bed]
	if not vertical_first and target_x!=d.pos.x:
		route.append(Vector2(target_x,d.pos.y))
	while route.back().y!=goal.y:
		route.append(route.back()+Vector2(0,signf(goal.y-route.back().y)))
	if vertical_first:
		route.append(goal)
	var side = signf(d.bed.x-goal.x)
	d.path = route.slice(1)
	d.path.append_array([goal-Vector2(side*0.34,0),goal+Vector2(side*0.34,0),route.back()])
	route.reverse()
	d.path.append_array(route.slice(1))
	next_leg(d)

func next_leg(d):
	if d.path.is_empty():
		settle(d)
		return
	d.mode = "chase"
	d.start = d.pos
	d.end = d.path.pop_front()
	d.time = 0.0
	d.air = d.start.y!=d.end.y
	if not d.air:
		d.dir = signf(d.end.x-d.start.x)
	d.duration = DOG_LAUNCH+DOG_FLIGHT if d.air else DOG_WALK*absf(d.end.x-d.start.x)

func advance_dog(d,dt: float):
	if d.mode=="sleep":
		return
	d.time += dt
	if d.mode=="wake":
		if d.time+EPS>=WAKE:
			plan(d)
		return
	var t = d.time/d.duration
	if d.air:
		d.hop = sin(PI*minf(1,d.time/DOG_LAUNCH))*0.17
		t = (d.time-DOG_LAUNCH)/DOG_FLIGHT
	d.pos = d.start.lerp(d.end,clampf(t,0,1))
	if d.time+EPS>=d.duration:
		d.pos = d.end
		d.hop = 0
		next_leg(d)

func collide():
	if state!=PLAY or air or bell or foyer>=0 or ambush>0:
		return
	for d in dogs:
		if d.mode=="chase" and not d.air and d.pos.y==pos.y and absf(d.pos.x-pos.x)<0.135:
			if d.gray:
				dogs.erase(d)
			caught("dog")
			return

func damage(n: int, passive=false):
	var amount = mini(n,energy)
	energy -= amount
	if not passive:
		event.emit("damage",amount)
	if energy==0:
		state = LOST
		reason = "energy"
		event.emit("lost",reason)

func caught(why: String):
	if bag:
		dropped = index(pos)
		rooms[dropped].seen = true
		bag = false
	lives[agent] = false
	reason = why
	ambush = 0
	state = CAUGHT if true in lives else LOST
	event.emit("caught",why)

func regroup():
	if state!=CAUGHT:
		return
	for d in dogs:
		settle(d)
	agent = -1
	state = PICK

func step(dt: float):
	if ambush>0:
		ambush -= dt
		if ambush<=EPS:
			caught("fake")
		return
	tick_left -= dt
	if tick_left<=EPS:
		tick_left += TICK
		damage(1,true)
		if state!=PLAY:
			return
	if stun>0:
		stun = maxf(0,stun-dt)
		if stun<EPS:
			stun = 0
	elif not movement.is_empty():
		advance_player(dt)
	if state!=PLAY:
		return
	if not air and rooms[index(pos)].kind=="bugs" and pos.x>=-0.5 and pos.x<=4.5:
		bite += dt
		if bite+EPS>=0.5:
			bite -= 0.5
			damage(20)
	else:
		bite = 0
	for d in dogs:
		advance_dog(d,dt)
	collide()

func advance(seconds: float):
	while seconds>EPS and state==PLAY and foyer<0:
		var dt = minf(seconds,1.0/120.0)
		step(dt)
		seconds -= dt
