extends SceneTree
const Game = preload("res://heist.gd")
var failures = 0
var count = 0
var popups = 0
func check(ok: bool, title: String):
	count += 1
	if not ok:
		failures += 1
		printerr("FAIL ",title)

func setup():
	var g = Game.new(2026)
	g.dogs.clear()
	for room in g.rooms:
		room.kind = "clear"
	g.choose(0)
	g.enter(0)
	g.foyer = -1
	g.pos = Vector2.ZERO
	g.fake = 8
	g.rooms[8].kind = "fake"
	g.rooms[6].kind = "real"
	return g

func place(g,id):
	g.pos = Game.center(id)
	g.cell = id
	g.foyer = -1
	g.movement = {}
	g.arrive(false)

func _initialize():
	for s in 500:
		var sample = Game.new(s)
		var kinds = sample.rooms.map(func(r): return r.kind)
		check(sample.dogs.size()==3 and kinds.count("clear")==2 and kinds.count("real")==1 and kinds.count("fake")==1 and kinds.count("guard")==3 and kinds.filter(func(k):return k in Game.TRAPS).size()==8,"layout %s"%s)
	for door in 6:
		var entry = Game.new(door)
		entry.choose(2)
		entry.enter(door)
		entry.advance(3.0)
		check(entry.energy==300 and entry.foyer==door and not entry.can_move(Vector2.UP),"safe entry")
		entry.move(Vector2(entry.direction,0))
		entry.advance(1.875)
		check(entry.foyer==-1 and entry.rooms[entry.cell].seen,"first room")
	var g = setup()
	g.event.connect(func(k,_v):
		if k=="damage":
			popups += 1)
	g.advance(0.199)
	check(g.energy==300,"before first drain")
	g.advance(0.801)
	check(g.energy==295 and popups==0,"silent energy")
	g.advance(59)
	check(g.state==Game.LOST,"out of energy")
	g = setup()
	g.move(Vector2.RIGHT)
	g.advance(2.49)
	check(not g.can_move(Vector2.LEFT) and g.cell==0,"committed movement")
	g.advance(0.01)
	check(g.cell==1,"2.5s walk")
	g.move(Vector2.DOWN)
	g.advance(Game.LAUNCH)
	check(g.air,"jump")
	g.advance(Game.FLIGHT)
	check(g.chest_ready() and not g.bag and not g.air,"manual chest")
	g.open_chest()
	check(g.state==Game.REVEAL and g.bag and g.dogs.size()==1 and g.doors.count(Game.SEALED)==2,"real first")
	g.state = Game.PLAY
	var gray = g.dogs[0]
	gray.mode = "chase"
	gray.pos = Vector2(2,1)
	g.pos = gray.pos
	g.collide()
	check(g.dropped==7 and g.dogs.is_empty() and g.state==Game.CAUGHT,"one-use dog and exact drop")
	g.regroup()
	g.choose(1)
	g.enter(g.doors.find(Game.OPEN))
	place(g,6)
	g.open_chest()
	check(not g.bag and g.dropped==7,"cannot reclaim at original")
	place(g,7)
	check(g.bag and g.dropped==-1,"pickup at drop")
	g.caught("dog")
	g.regroup()
	g.choose(2)
	g.enter(g.doors.find(Game.OPEN))
	place(g,7)
	var exit_id = g.doors.find(Game.OPEN)
	check(exit_id>=0 and g.bag,"third agent can escape")
	place(g,Game.index(Game.door_point(exit_id)))
	g.move(Vector2.LEFT if exit_id%2==0 else Vector2.RIGHT)
	g.advance(2)
	check(g.state==Game.WON,"win")
	g = setup()
	place(g,8)
	g.open_chest()
	g.advance(0.72)
	check(g.state==Game.CAUGHT and g.rooms[8].spent,"decoy ambush")
	g.regroup()
	g.choose(1)
	g.enter(1)
	place(g,8)
	check(not g.chest_ready(),"decoy spent")
	place(g,6)
	g.open_chest()
	check(g.dogs.is_empty(),"no second decoy")
	g = setup()
	g.rooms[0].kind = "snap"
	g.arrive(false)
	check(g.energy==180 and g.stun==2.5,"snap")
	g.advance(2.5)
	g.arrive(false)
	check(g.energy==168 and g.stun==0,"spent snap")
	g = setup()
	g.rooms[0].kind = "bell"
	g.arrive(false)
	g.add_dog(0,false)
	g.dogs[0].mode = "chase"
	g.dogs[0].pos = g.pos
	for i in 9:
		g.tap()
	check(g.state==Game.PLAY and g.bell==1,"bell protects")
	g.tap()
	check(g.state==Game.CAUGHT and g.energy==260,"bell ends")
	g = setup()
	g.rooms[0].kind = "bugs"
	g.add_dog(1,false)
	g.arrive(false)
	g.advance(1)
	check(g.energy==255 and g.dogs[0].mode=="sleep","silent bugs")
	for trap in Game.TRAPS:
		g = setup()
		g.rooms[0].kind = trap
		g.add_dog(0,false)
		g.arrive(false)
		if trap=="boards":
			g.move(Vector2.RIGHT)
		check((g.dogs[0].mode=="wake")== (trap in ["cans","birds","boards","siren","bell"]),"noise at source "+trap)
	var vertical = 0
	g = setup()
	g.add_dog(0,false)
	var d = g.dogs[0]
	for i in 100:
		g.wake(d,12)
		g.advance_dog(d,0.99)
		check(d.mode=="wake","wake delay")
		g.advance_dog(d,0.01)
		if d.air: vertical+=1
		check(d.mode=="chase" and d.path.back()==d.bed,"path home")
		for leg in 20:
			g.advance_dog(d,10)
		check(d.mode=="sleep" and d.pos==d.bed,"return")
	check(vertical>30 and vertical<70,"both bends")
	print(count," checks, ",failures," failures")
	quit(int(failures>0))
