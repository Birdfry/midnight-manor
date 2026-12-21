extends SceneTree
const Game = preload("res://heist.gd")
const Scene = preload("res://main.tscn")
var screen
var failures := 0
var checks := 0
func check(ok,desc):
	checks += 1
	if not ok:
		failures += 1
		printerr("FAIL ",desc)
func _initialize():
	run.call_deferred()
func pointer(p,down):
	var e = InputEventMouseButton.new()
	e.position = screen.unit*p
	e.pressed = down
	e.button_index = MOUSE_BUTTON_LEFT
	screen._input(e)
func tap_target(name_id):
	for pair in screen.touch_targets:
		if pair[1]==name_id:
			var p = pair[0].get_center()
			pointer(p,true)
			pointer(p,false)
			return
	check(false,"missing "+name_id)
func frame():
	screen.queue_redraw()
	await process_frame
	await process_frame
func run():
	screen = Scene.instantiate()
	root.add_child(screen)
	screen.set_process(false)
	screen.sounds.muted = true
	await frame()
	check(screen.atlas.size()==44,"textures "+str(screen.atlas.size()))
	var saved_lang = screen.lang
	for portrait in [false,true]:
		screen.set_anchors_preset(Control.PRESET_TOP_LEFT)
		screen.size = Vector2(390,844) if portrait else Vector2(1280,720)
		screen.lang = int(portrait)
		screen.restart()
		var g = screen.g
		g.dogs.clear()
		for room in g.rooms:
			room.kind = "clear"
		g.rooms[0].kind = "real"
		g.rooms[1].kind = "fake"
		g.fake = 1
		await frame()
		check(screen.tall==portrait,"orientation")
		tap_target("help")
		await frame()
		check(screen.help_text.visible and screen.help_text.text.length()>150,"guide")
		tap_target("close")
		await frame()
		tap_target("agent1")
		await frame()
		tap_target("door0")
		await frame()
		check(g.agent==1 and g.foyer==0,"foyer")
		tap_target("map")
		await frame()
		check(screen.map_open,"map")
		tap_target("map")
		await frame()
		pointer(Vector2(180,370),true)
		pointer(Vector2(350,370),false)
		g.advance(2)
		await frame()
		check(g.chest_ready(),"swipe, no auto open")
		tap_target("chest")
		await frame()
		check(g.state==Game.REVEAL,"chest click")
		tap_target("map")
		await frame()
		check(g.bag and g.state==Game.PLAY,"resume")
		tap_target("pause")
		await frame()
		tap_target("close")
		await frame()
		check(screen.panel=="","pause")
		screen.handle_key(KEY_RIGHT)
		g.advance(2.5)
		await frame()
		check(g.cell==1 and not g.chest_ready(),"keyboard")
		for kind in Game.TRAPS:
			g.dogs.clear()
			g.rooms[1].kind = kind
			g.rooms[1].spent = false
			g.bell = 0
			g.stun = 0
			g.energy = 300
			g.arrive(false)
			await frame()
			if kind=="bell":
				tap_target("ring")
				check(g.bell==9,"bell")
		g.dropped = 1
		g.bag = false
		await frame()
		screen.activate("map")
		await frame()
		screen.activate("map")
		g.caught("dog")
		await frame()
		g.regroup()
		await frame()
		g.state=Game.WON
		await frame()
		tap_target("restart")
		await frame()
		check(screen.g.state==Game.PICK and screen.g.energy==300,"restart")
	screen.lang = saved_lang
	print(checks," scene checks, ",failures," failures")
	quit(int(failures!=0))
