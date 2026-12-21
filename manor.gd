extends Control
## One responsive canvas for the floor plan, room view and touchscreen controls.
const Game = preload("res://heist.gd")
const Words = preload("res://words.gd")
const Effects = preload("res://effects.gd")
const INK = Color("1d203b")
const NAVY = Color("252a60")
const PAPER = Color("fff5d8")
const GOLD = Color("ffce4c")
const MINT = Color("65e4ae")
const COATS = [Color("ff726f"),Color("ffb456"),Color("ffdc65")]
const DIRS = [Vector2.LEFT,Vector2.UP,Vector2.DOWN,Vector2.RIGHT]
const NAMES = ["red","orange","yellow"]
var g: Game
var sounds = Effects.new()
var atlas := {}
var font: Font
var lang := 0
var panel := ""
var map_open := false
var touch_targets := []
var press := Vector2.ZERO
var dragging := false
var clock := 0.0
var elapsed := 0.0
var end_delay := 0.0
var notice := ""
var until := 0.0
var trap_id := -1
var trap_time := -10.0
var damage_labels := []
var spin_time := 6.0
var spin_id := 0
var w := 1280.0
var h := 720.0
var unit := 1.0
var tall := false
var help_text := RichTextLabel.new()
var boxes := {}

func _ready():
	add_child(sounds)
	font = preload("res://art/nunito.ttf").duplicate()
	font.fallbacks = [preload("res://art/chinese.otf")]
	for name_id in ["sky0","sky1","house0","item2_used","item10_used"]:
		texture(name_id)
	for i in 3:
		for j in 4:
			texture("agent%d_%d"%[i,j])
	for i in 4:
		texture("door"+str(i))
		texture("dog"+str(i))
	for i in 5:
		texture("room"+str(i))
	for i in range(2,16):
		texture("item"+str(i))
	var prefs := ConfigFile.new()
	if prefs.load("user://options.cfg")==OK:
		lang = int(prefs.get_value("game","chinese",false))
		sounds.muted = prefs.get_value("game","mute",false)
	add_child(help_text)
	help_text.bbcode_enabled = true
	help_text.add_theme_font_override("normal_font",font)
	help_text.add_theme_color_override("default_color",PAPER)
	help_text.hide()
	restart()

func texture(key):
	atlas[key] = load("res://art/"+key+".png")

func save_options():
	var prefs := ConfigFile.new()
	prefs.set_value("game","chinese",lang==1)
	prefs.set_value("game","mute",sounds.muted)
	prefs.save("user://options.cfg")

func restart():
	g = Game.new()
	g.event.connect(on_event)
	panel = ""
	map_open = false
	notice = ""
	trap_id = -1
	damage_labels.clear()
	spin_time = clock+randf_range(5,10)
	help_text.hide()
	touch_targets.clear()

func word(key: String) -> String:
	return Words.WORDS[key][lang]

func on_event(key, value):
	match key:
		"damage":
			damage_labels.append({"pos":g.pos,"amount":value,"time":elapsed})
		"trap":
			trap_time = elapsed
			trap_id = g.cell
			notice = value
			until = elapsed+1.25
			if value not in Game.LOUD:
				return
		"recover","stumble":
			notice = "recovered" if key=="recover" else "stumble"
			until = elapsed+1.25
			if key=="recover":
				sounds.play("treasure")
		"caught","lost","won":
			end_delay = 0.8
			notice = ""
		"enter":
			damage_labels.clear()
			trap_id = -1
			notice = ""
	sounds.play("caught" if key=="lost" else key)

func _process(delta):
	clock += delta
	if panel=="" and not map_open:
		elapsed += delta
		if g.state==Game.CAUGHT:
			end_delay -= delta
			if end_delay<=0:
				g.regroup()
		else:
			g.advance(minf(delta,0.25))
		if clock>=spin_time+0.55:
			spin_time = clock+randf_range(5,10)
			var ids = [0,1,2].filter(func(i): return g.lives[i])
			if ids.size():
				spin_id = ids.pick_random()
		while damage_labels.size() and elapsed-damage_labels[0].time>=1:
			damage_labels.pop_front()
	queue_redraw()

func _notification(what):
	if what==NOTIFICATION_APPLICATION_FOCUS_OUT and g and g.state==Game.PLAY and panel=="" and not map_open:
		panel = "pause"
		dragging = false

func _draw():
	if not g:
		return
	tall = size.x<size.y
	unit = minf(size.x/(720.0 if tall else 1090.0),size.y/(1120.0 if tall else 720.0))
	if unit<=0:
		return
	w = size.x/unit
	h = size.y/unit
	draw_set_transform(Vector2.ZERO,0,Vector2.ONE*unit)
	touch_targets.clear()
	if (g.state==Game.PLAY and not map_open) or g.state==Game.CAUGHT:
		draw_room()
	else:
		overview()
	status()
	if g.state in [Game.LOST,Game.WON]:
		finish()
	elif panel!="":
		dialog()

func rect(x,y,width,height):
	return Rect2(x-width*0.5,y-height*0.5,width,height)

func picture(key, bounds: Rect2, flip=false, angle=0.0, opacity=1.0):
	var center = bounds.get_center()
	if flip or angle:
		draw_set_transform(center*unit,angle,Vector2(-unit if flip else unit,unit))
		bounds.position -= center
	draw_texture_rect(atlas[key],bounds,false,Color(1,1,1,opacity))
	if flip or angle:
		draw_set_transform(Vector2.ZERO,0,Vector2.ONE*unit)

func box(bounds: Rect2, fill: Color, radius=12.0, border=3, edge=INK):
	var id = [fill,radius,border,edge]
	if not boxes.has(id):
		var style := StyleBoxFlat.new()
		style.bg_color = fill
		style.border_color = edge
		style.set_border_width_all(border)
		style.set_corner_radius_all(int(radius))
		boxes[id] = style
	draw_style_box(boxes[id],bounds)

func label(s: String,x,y,px,col=PAPER,limit=0,outline=0):
	var fs = int(px)
	if limit>0:
		var full = font.get_string_size(s,HORIZONTAL_ALIGNMENT_LEFT,-1,fs).x
		if full>limit:
			fs = maxi(10,int(fs*limit/full))
	var pos = Vector2(x-font.get_string_size(s,HORIZONTAL_ALIGNMENT_LEFT,-1,fs).x/2,y+(font.get_ascent(fs)-font.get_descent(fs))/2)
	if outline:
		draw_string_outline(font,pos,s,HORIZONTAL_ALIGNMENT_LEFT,-1,fs,outline,INK)
	draw_string(font,pos,s,HORIZONTAL_ALIGNMENT_LEFT,-1,fs,col)

func hit(bounds,action):
	touch_targets.append([bounds,action])

func button(action,title,x,y,bw,bh,fill=PAPER,fs=23,enabled=true):
	var r = rect(x,y,bw,bh)
	box(Rect2(r.position+Vector2(0,4),r.size),INK,17)
	box(r,fill if enabled else Color("757da4"),17)
	label(title,x,y-1,fs,INK,bw-12)
	if enabled:
		hit(r,action)

func item(num,x,y,s,spent=false,angle=0.0):
	picture("item"+str(num)+("_used" if spent else ""),rect(x,y,s,s),false,angle)

func draw_agent(id,x,bottom,height,dir=1,walking=false,angle=0.0):
	var frame = 3 if fmod(clock,3.8)<0.11 else 0
	if walking:
		frame = [0,1,0,2][int(clock*9)%4]
	picture("agent%d_%d"%[id,frame],rect(x,bottom-height/2,height*0.9,height),dir<0,angle)

func dog(d,x,bottom,width,icon=false):
	var awake = d.mode=="chase" and not icon
	var frame = int(awake)+int(d.gray)*2
	var height = width*(0.9 if awake else 0.617)
	picture("dog"+str(frame),rect(x,bottom-height/2,width,height),d.dir<0)
	if not awake and not icon and width>70:
		label("Z",x+width*0.31,bottom-height-7+3*sin(clock*2),width*0.22,PAPER,0,5)

func glow(x,y,s):
	var wave = 1+0.09*sin(clock*5)
	draw_circle(Vector2(x,y),s*0.66*wave,Color("ffe95380"),true,-1,true)
	draw_circle(Vector2(x,y),s*0.51*wave,Color("fffcc9ce"),true,-1,true)
	item(3,x,y,s)

func controls(inside):
	var bw = 69 if tall else 57
	var y = 54 if tall else 42
	var start = bw*0.5+22 if inside else w-bw*2.5-42
	button("lang","中文" if lang else "EN",start,y,bw,bw,PAPER,bw*0.38)
	var x = start+bw+10
	button("mute","",x,y,bw,bw)
	speaker(x,y,bw)
	button("pause" if inside else "help","II" if inside else "?",x+bw+10,y,bw,bw,PAPER,bw*0.53)

func speaker(x,y,b):
	var c = Vector2(x,y)
	draw_rect(Rect2(x-b*0.22,y-b*0.09,b*0.15,b*0.18),INK)
	draw_colored_polygon(PackedVector2Array([c+Vector2(-0.16,-0.06)*b,c+Vector2(0,-0.23)*b,c+Vector2(0,0.23)*b,c+Vector2(-0.16,0.06)*b]),INK)
	if sounds.muted:
		for k in [-1,1]:
			draw_line(c+Vector2(0.08,k*0.08)*b,c+Vector2(0.24,-k*0.08)*b,INK,3,true)
	else:
		for r in [0.11,0.2]:
			draw_arc(c,b*r,-0.85,0.85,12,INK,3,true)

func overview():
	picture("sky"+str(int(tall)),Rect2(0,0,w,h))
	var width = minf(w*0.976,h*0.89) if tall else minf(w*0.73,h*1.155)
	var foot = h*(0.61 if tall else 0.703)
	var roof = minf(width*0.19,h*0.14) if tall else width*0.16
	var top = h*0.15+roof if tall else foot-width*0.408
	var rh = (foot-top)/3
	var rw = width*0.148
	var left = (w-width)/2
	# Source house has its roofline at 165, a three-floor span of 408, and a 5 px gutter.
	var ratio = width/1000.0
	var sy = rh/136
	var house = atlas.house0
	draw_texture_rect_region(house,Rect2(left-5*ratio,top-roof,width*1.01,roof+1),Rect2(0,0,2020,330))
	draw_texture_rect_region(house,Rect2(left-5*ratio,top,width*1.01,435*sy),Rect2(0,330,2020,870))
	var title_x = 115 if not tall else 132
	label("Midnight",title_x,44,41,PAPER,200,8)
	label("Manor",title_x,88,52,GOLD,200,8)
	controls(false)
	for id in 6:
		var side = id%2
		var x = left+width*(0.927 if side else 0.073)
		var y = top+rh*(floori(id/2.0)+1)
		var status_id = g.doors[id]
		var frame = 3 if g.bag and status_id==Game.OPEN else status_id
		var dh = minf(rh*0.96,width*0.14)
		picture("door"+str(frame),rect(x,y-dh/2,width*0.09,dh),side==1)
		if g.state==Game.PICK and status_id==Game.OPEN:
			hit(rect(x,y-rh/2,width*0.116,rh),"door"+str(id))
		if map_open and g.foyer==id:
			draw_agent(g.agent,x,y,dh*0.78)
	for id in 15:
		var p = Game.center(id)
		var x = left+width*0.204+rw*p.x
		var y = top+rh*(p.y+0.5)
		if g.rooms[id].seen:
			picture("room"+str(g.rooms[id].decor),rect(x,y,rw-5,rh-5))
			symbols(id,x,y,minf(rw,rh)*0.83,false)
		if (map_open or g.state==Game.REVEAL) and g.foyer<0 and Game.index(g.pos)==id and g.pos.x>=-0.5 and g.pos.x<=4.5:
			box(rect(x,y,rw-3,rh-3),Color.TRANSPARENT,9,5,COATS[g.agent])
			draw_agent(g.agent,x-rw*0.26,y+rh*0.44,minf(rw,rh)*0.56)
	var y = foot+(h-foot)*(0.47 if tall else 0.65)
	var fs = 29 if tall else 26
	if g.state==Game.PICK:
		var message = word("send" if g.agent>=0 else "pick")
		if g.agent<0 and g.reason!="":
			message = word("dropped" if g.dropped>=0 else g.reason)
		if notice=="chooseFirst" and elapsed<until:
			message = word("chooseFirst")
		label(message,w/2,foot+(h-foot)*0.188,fs,PAPER,w*0.94)
		var bw = minf(185,w*0.28)
		for i in 3:
			var x = w/2+(i-1)*(bw+19)
			var by = y-8 if g.agent==i else y
			var selected = g.agent==i
			if selected:
				box(rect(x,by,bw+12,104),PAPER,22)
			var color = COATS[i] if g.lives[i] else Color("757b9d")
			button("agent"+str(i),"" if g.lives[i] else "×",x,by,bw,92,color,42,g.lives[i])
			if g.lives[i]:
				draw_agent(i,x if tall else x-bw*0.255,by+13 if tall else by+32,108 if tall else 98)
				label(word(NAMES[i]),x if tall else x+bw*0.18,by+25 if tall else by,27,INK,bw*0.56)
	elif map_open or g.state==Game.REVEAL:
		var hint = "reveal" if g.state==Game.REVEAL else ("out" if g.bag else ("recover" if g.dropped>=0 else "search"))
		label(word(hint),w/2,foot+(h-foot)*0.2,fs,PAPER,w*0.94)
		button("map",word("back" if map_open else "escapeNow"),w/2,y,320,80,MINT,30)

func symbols(id,x,y,s,small):
	var r = g.rooms[id]
	var objects := []
	var number = Game.TRAPS.find(r.kind)
	if number>=0 or r.kind in ["real","fake"]:
		objects.append(4+number if number>=0 else 2)
	for d in g.dogs:
		if Game.index(d.pos)==id:
			objects.append(d)
	if g.dropped==id:
		objects.append(-1)
	var count = objects.size()
	var scale = s*(1.0 if count==1 else (0.58 if count==2 else 0.47))
	for i in count:
		var obj = objects[i]
		var cx = x+(0.0 if count==1 else (0.25 if i%2 else -0.25)*s)
		var cy = y+(0.0 if count<3 else (0.24 if i>1 else -0.24)*s)
		if obj is Dictionary:
			dog(obj,cx,cy+scale*0.31,scale,small)
		elif obj==-1:
			glow(cx,cy,scale)
		else:
			item(obj,cx,cy,scale,r.spent)

func radar():
	var a = 46 if tall else 36
	var b = a*0.805
	var left = w-32-5*a
	var top = 16
	var bounds = Rect2(left-15,top-5,5*a+30,b*3+10)
	box(bounds,INK,11,3,Color("909bc7"))
	hit(bounds,"map")
	for id in 15:
		var p = Game.center(id)
		var x = left+a*(p.x+0.5)
		var y = top+b*(p.y+0.5)
		var seen = g.rooms[id].seen
		var active = g.foyer<0 and Game.index(g.pos)==id and g.pos.x>=-0.5 and g.pos.x<=4.5
		var fill = GOLD if g.dropped==id else (PAPER if seen else Color("050713"))
		box(rect(x,y,a-2,b-2),fill,4,3 if active else 0,COATS[g.agent] if g.agent>=0 else INK)
		if seen:
			symbols(id,x,y,b*0.95,true)
		if active:
			draw_circle(Vector2(x-a*0.32,y-b*0.29),4,COATS[g.agent])
	for id in 6:
		var x = left-7 if id%2==0 else left+a*5+7
		var y = top+b*(floori(id/2.0)+0.5)
		var c = (MINT if g.bag else GOLD) if g.doors[id]==Game.OPEN else Color("767c96")
		box(rect(x,y,9,b-6),c,3,0)
		if g.foyer==id:
			draw_circle(Vector2(x,y),5,COATS[g.agent])

func room_object(id,x,y,rw,rh):
	var r = g.rooms[id]
	var kind = r.kind
	var u = minf(rw,rh*1.24)
	var s = u*0.438
	var py = y-rh*0.132
	var t = clampf((elapsed-trap_time)/0.58,0,1) if trap_id==id else 1.0
	var bump = sin(PI*t)
	if kind in ["fake","real"]:
		py += sin(clock*2.6)*u*0.01
		item(2,x,py,s,r.spent)
		if g.chest_ready() and g.cell==id:
			hit(rect(x,py,s*1.15,s*1.15),"chest")
			var point = Vector2(x,py-s*0.47+sin(clock*5)*4)
			draw_colored_polygon(PackedVector2Array([point+Vector2(-17,-13),point+Vector2(17,-13),point+Vector2(0,11)]),INK)
			draw_colored_polygon(PackedVector2Array([point+Vector2(-10,-9),point+Vector2(10,-9),point+Vector2(0,5)]),GOLD)
		if g.ambush>0 and g.cell==id:
			var k = 1-g.ambush/0.72
			var f = sin(k*PI)
			dog({"mode":"chase","gray":true,"dir":-1},x+u*0.21*f,py+u*(0.21+0.29*k-0.15*f),u*(0.2+0.18*k))
	elif kind=="bell":
		if not (g.bell and g.cell==id):
			draw_line(Vector2(x,y-rh*0.5),Vector2(x,py),INK,8)
			item(6,x,py,s,false,0.06*sin(clock*2))
	elif kind=="paddle":
		var pivot = Vector2(x,y-rh*0.36)
		var tip = Vector2(x,py)+g.approach*0.16*u*bump+Vector2(0,u*bump*0.18)
		draw_line(Vector2(x,y-rh*0.5),pivot,INK,u*0.048,true)
		draw_line(pivot,tip,INK,u*0.06,true)
		draw_line(pivot,tip,Color("adc4df"),u*0.035,true)
		draw_circle(pivot,u*0.048,INK)
		draw_circle(pivot,u*0.034,Color("adc4df"))
		item(7,tip.x,tip.y,s,false,PI-0.65+g.approach.x*(0.53+bump))
	elif kind=="bugs":
		for j in [-1,0,1]:
			item(9,x+s*(0.43*j+0.046*sin(clock*5+j)),py+s*(0.15*abs(j)+0.09*cos(clock*6+j)),s*(0.7 if j==0 else 0.49))
	elif kind=="birds":
		for j in 4:
			var dir = 1 if j%2 else -1
			var p = rect(x+dir*s*(0.24+0.15*bump),py+s*((0.21 if j>1 else -0.21)+0.04*sin(clock*3+j)-0.15*bump),s*0.56,s*0.56)
			picture("item12",p,dir>0)
	elif kind in Game.TRAPS:
		item(4+Game.TRAPS.find(kind),x,py-bump*s*0.16,s,r.spent and t>0.92,bump*0.2)
	if g.dropped==id:
		glow(x+u*0.23,y+u*0.22,u*0.31)

func draw_room():
	draw_rect(Rect2(0,0,w,h),NAVY)
	var top = h*(0.213 if tall else 0.164)
	var bottom = h*(0.63 if tall else 0.733)
	var rh = bottom-top
	var rw = minf(w*0.72,rh*2.09)
	var u = minf(rw,rh*1.24)
	var mid = (top+bottom)*0.5
	var camera = clampf(g.pos.x,-0.45,4.45)
	var origin = Vector2(w/2-camera*rw,mid-g.pos.y*rh)
	var pitch = Vector2(rw,rh)
	var line = maxf(3,u*0.011)
	for id in 15:
		var p = origin+Game.center(id)*pitch
		if absf(p.x-w/2)>w/2+rw/2 or absf(p.y-mid)>rh:
			continue
		var room = g.rooms[id]
		picture("room"+str(room.decor),rect(p.x,p.y,rw-line,rh-line))
		if room.seen or (room.kind in ["tv","bell","paddle","siren"] and absf(p.y-mid)<5):
			room_object(id,p.x,p.y,rw,rh)
	for id in 6:
		var p = origin+Game.door_point(id)*pitch
		if absf(p.x-w/2)>w/2+rw/4 or absf(p.y-mid)>rh:
			continue
		picture("room4",rect(p.x,p.y,rw*0.5-line,rh-line))
		if g.foyer==id or (g.movement and g.movement.start==Game.door_point(id)):
			box(rect(p.x,p.y-rh*0.185,u*0.25,u*0.205),PAPER,18,5)
			label(str(3-floori(id/2.0)),p.x,p.y-rh*0.185,u*0.155,INK)
		else:
			var frame = 3 if g.bag and g.doors[id]==Game.OPEN else g.doors[id]
			picture("door"+str(frame),rect(p.x,p.y+rh*0.045,u*0.46,u*0.58),id%2==1)
	for d in g.dogs:
		var p = origin+d.pos*pitch
		if absf(p.y-mid)>rh or absf(p.x-w/2)>w/2+u*0.25:
			continue
		dog(d,p.x,p.y+rh*0.394-d.hop*rh-(absf(sin(clock*9))*u*0.02 if d.mode=="chase" else 0),u*0.327)
	var player = origin+g.pos*pitch+Vector2(0,rh*0.41)
	var force = 0.0
	if trap_id>=0 and g.rooms[trap_id].kind=="paddle":
		force = sin(PI*clampf((elapsed-trap_time)/0.58,0,1))
	player += force*g.approach*u*0.118
	var height = u*0.36
	box(rect(player.x,player.y-5,height*0.72,height*0.12),Color("10123035"),16,0)
	player.y -= g.hop*rh
	var walking = not g.movement.is_empty() and not g.air and g.stun==0
	if g.bag:
		item(3,player.x-g.direction*height*0.41,player.y-height*0.34,height*0.53)
	draw_agent(g.agent,player.x,player.y,height,g.direction,walking,force*g.approach.x*0.34)
	if g.bell:
		draw_line(Vector2(player.x,top),player-Vector2(0,height),INK,7)
		item(6,player.x,player.y-height*0.56,height*1.72,false,sin(clock*15)*0.062)
	elif g.stun>0 or g.dizzy:
		for i in 3:
			var angle = i*TAU/3+clock*4
			var center = Vector2(player.x+cos(angle)*height*0.46,player.y-height+sin(angle)*height*0.11)
			var vertices = PackedVector2Array()
			for n in 8:
				vertices.append(center+Vector2.RIGHT.rotated(n*PI/4)*(16 if n%2==0 else 6))
			draw_colored_polygon(vertices,GOLD)
			vertices.append(vertices[0])
			draw_polyline(vertices,INK,2,true)
	for fx in damage_labels:
		var p = origin+fx.pos*pitch
		var k = elapsed-fx.time
		label("−"+str(fx.amount),p.x+u*0.21,p.y+u*(0.09-k*0.4),42,Color("ff5353"),0,6)
	draw_rect(Rect2(0,0,w,top),NAVY)
	draw_rect(Rect2(0,bottom,w,h-bottom),NAVY)
	draw_line(Vector2(0,top),Vector2(w,top),INK,6)
	draw_line(Vector2(0,bottom),Vector2(w,bottom),INK,6)
	controls(true)
	radar()
	var goal = "escape" if g.bag else ("retrieve" if g.dropped>=0 else "steal")
	var gy = top*0.73 if tall else top*0.45
	var goal_width = minf(font.get_string_size(word(goal),HORIZONTAL_ALIGNMENT_LEFT,-1,30).x,390)
	item(3 if g.bag else 2,w/2-goal_width/2-22,gy,47)
	label(word(goal),w/2+19,gy,30,PAPER,390)
	label(hint(),w/2,bottom+(h-bottom)*(0.165 if tall else 0.19),29,PAPER,w*0.94)
	var y = bottom+(h-bottom)*(0.48 if tall else 0.66)
	if g.state==Game.CAUGHT:
		return
	if g.bell:
		button("ring",word("bellFree")+"  "+str(g.bell),w/2,y,348,82,GOLD,30)
	else:
		var a = 105 if tall else 80
		for i in 4:
			var x = w/2+(i-1.5)*(a+18)
			button("move"+str(i),"",x,y,a,a,PAPER,25,g.can_move(DIRS[i]))
			arrow(Vector2(x,y),DIRS[i],a*0.23)

func arrow(p,v,r):
	var u = Vector2(-v.y,v.x)
	var tip = p+v*r
	for point in [p-v*r,p+u*r*0.82,p-u*r*0.82]:
		draw_line(tip,point,INK,6,true)
		draw_circle(point,3,INK)
	draw_circle(tip,3,INK)

func hint():
	if g.state==Game.CAUGHT:
		return word("dropped" if g.dropped>=0 else g.reason)
	if g.foyer>=0:
		return word("enterRight" if g.direction==1 else "enterLeft")
	if g.ambush>0:
		return word("decoy")
	if g.bell:
		return word("tap")
	if g.stun>0:
		var trap = word(notice)+"  ·  " if notice!="" and elapsed<until else ""
		return trap+word("stun")+"  %.1f s"%g.stun
	if g.chest_ready():
		return word("tapChest")
	if elapsed<until and not notice.is_empty():
		return word(notice)
	if g.dizzy:
		return word("dizzy")
	if g.movement.is_empty():
		match g.rooms[g.cell].kind:
			"boards": return word("creak")
			"bugs": return word("bugs")+"   −20 / 0.5 s"
			"snap": return word("cleared")
			"real","fake":
				if not g.bag:
					return word("recover" if g.dropped>=0 else "emptyChest")
	if g.bag:
		return word("exit" if g.can_move(Vector2.LEFT) and g.pos.x==0 or g.can_move(Vector2.RIGHT) and g.pos.x==4 else "out")
	return word("recover" if g.dropped>=0 else ("moveMobile" if tall else "move"))

func status():
	var y = h*(0.927 if tall else 0.909)
	var space = 61 if tall else 53
	for i in 3:
		var live = g.lives[i]
		var t = clampf((clock-spin_time)/0.55,0,1)
		var spin = sin(t*PI) if i==spin_id and live else 0.0
		var shake = 3*sin(clock*31) if g.lives.count(true)==1 and live else 0.0
		picture("item14",rect(57+i*space+shake,y-11*spin,space,space),false,spin*sin(PI*2*t)*0.53,1.0 if live else 0.2)
	var bw = 247 if tall else 218
	var x = w-bw-35
	box(Rect2(x,y-20,bw,40),Color("717a9a"),19,3)
	var ratio = float(g.energy)/Game.ENERGY
	if ratio>0:
		box(Rect2(x+3,y-17,(bw-6)*ratio,34),MINT if ratio>0.35 else (GOLD if ratio>0.16 else COATS[0]),17,0)
	item(15,x+3,y,61)
	label(str(g.energy)+" / 300",x+bw*0.54,y,25,INK)

func dim():
	touch_targets.clear()
	draw_rect(Rect2(0,0,w,h),Color("10132bbd"))

func finish():
	dim()
	var win = g.state==Game.WON
	var x = w/2
	var y = h/2
	box(rect(x,y,620,404),NAVY,32,5,PAPER)
	if win:
		glow(x,y-118,127)
	else:
		item(15 if g.reason=="energy" else 14,x,y-118,116)
	label(word("won" if win else "lost"),x,y-19,43,GOLD,550)
	var summary = ("带着宝箱成功逃离！" if lang else "You escaped with the treasure!") if win else word("energy" if g.reason=="energy" else ("lastFake" if g.reason=="fake" else "lastGuard"))
	label(summary,x,y+41,26,PAPER,544)
	button("restart",word("start"),x,y+126,310,71,MINT,30)

func dialog():
	dim()
	var x = w/2
	var y = h/2
	if panel=="help":
		var bw = minf(825,w-56)
		var bh = h-80
		box(rect(x,y,bw,bh),NAVY,27,4,PAPER)
		label(word("help"),x,93,37,GOLD)
		button("close","×",x+bw/2-53,93,62,62,PAPER,37)
		help_text.position = Vector2(x-bw/2+38,149)*unit
		help_text.size = Vector2(bw-76,bh-146)*unit
		help_text.add_theme_font_size_override("normal_font_size",maxi(13,roundi(25*unit)))
		help_text.show()
	elif panel=="pause":
		box(rect(x,y,544,466),NAVY,32,5,PAPER)
		label(word("paused"),x,y-151,41,GOLD)
		button("close",word("resume"),x,y-46,350,74,MINT,29)
		button("help",word("help"),x,y+48,350,74,PAPER,29)
		button("confirm",word("restart"),x,y+142,350,74,COATS[0],29)
	elif panel=="confirm":
		box(rect(x,y,639,366),NAVY,32,5,PAPER)
		label(word("confirm"),x,y-100,39,GOLD)
		label(word("confirmText"),x,y-16,23,PAPER,585)
		button("close",word("cancel"),x-145,y+91,265,76,PAPER,26)
		button("restart",word("restart"),x+145,y+91,265,76,COATS[0],26)

func close_panel():
	help_text.hide()
	panel = "pause" if panel in ["help","confirm"] and g.state==Game.PLAY else ""

func activate(action: String):
	touch_targets.clear()
	match action:
		"lang":
			lang = 1-lang
			save_options()
		"mute":
			sounds.muted = not sounds.muted
			save_options()
			sounds.play("choose")
		"help":
			panel = "help"
			help_text.text = Words.GUIDE[lang]
			help_text.scroll_to_line(0)
		"pause","confirm": panel = action
		"close": close_panel()
		"restart": restart()
		"map":
			if g.state==Game.REVEAL:
				g.state = Game.PLAY
			elif g.state==Game.PLAY:
				map_open = not map_open
		"ring": g.tap()
		"chest": g.open_chest()
		_:
			if action.begins_with("agent"):
				g.choose(action.right(1).to_int())
				notice = ""
			elif action.begins_with("door"):
				if g.agent<0:
					notice = "chooseFirst"
					until = elapsed+1.6
				else:
					g.enter(action.right(1).to_int())
			elif action.begins_with("move"):
				g.move(DIRS[action.right(1).to_int()])
	queue_redraw()

func pointer_up(p: Vector2):
	if not dragging:
		return
	dragging = false
	var v = p-press
	if v.length()>39:
		if panel=="" and not map_open and g.state==Game.PLAY:
			g.move(Vector2(signf(v.x),0) if absf(v.x)>absf(v.y) else Vector2(0,signf(v.y)))
		return
	for i in range(touch_targets.size()-1,-1,-1):
		var target = touch_targets[i]
		if target[0].has_point(p) and target[0].grow(7).has_point(press):
			activate(target[1])
			return
	if panel!="" or map_open or g.state!=Game.PLAY:
		return
	if g.bell:
		g.tap()
	elif g.foyer>=0 and signf(p.x-w/2)==g.direction:
		g.move(Vector2(g.direction,0))
	elif g.bag and p.y>h*0.2 and p.y<h*0.72:
		if p.x<w*0.16 and g.pos.x==0:
			g.move(Vector2.LEFT)
		elif p.x>w*0.84 and g.pos.x==4:
			g.move(Vector2.RIGHT)

func _input(event):
	if event is InputEventMouseButton and event.button_index==MOUSE_BUTTON_LEFT:
		if event.pressed:
			press = event.position/unit
			dragging = true
		else:
			pointer_up(event.position/unit)
	if event is InputEventKey and event.pressed and not event.echo:
		handle_key(event.keycode)

func handle_key(key):
	if key==KEY_ESCAPE:
		if panel!="":
			close_panel()
		elif map_open:
			map_open = false
		elif g.state==Game.PLAY:
			panel = "pause"
		return
	if panel!="":
		return
	if g.state in [Game.LOST,Game.WON]:
		if key in [KEY_SPACE,KEY_ENTER,KEY_R]:
			restart()
		return
	if key==KEY_M or ((map_open or g.state==Game.REVEAL) and key in [KEY_ENTER,KEY_SPACE]):
		activate("map")
		return
	if map_open:
		return
	if g.state==Game.PICK:
		if key in [KEY_1,KEY_2,KEY_3]:
			g.choose(key-KEY_1)
		elif key>=KEY_A and key<=KEY_F:
			g.enter(key-KEY_A)
		return
	match key:
		KEY_UP,KEY_W: g.move(Vector2.UP)
		KEY_DOWN,KEY_S: g.move(Vector2.DOWN)
		KEY_LEFT,KEY_A: g.move(Vector2.LEFT)
		KEY_RIGHT,KEY_D: g.move(Vector2.RIGHT)
		KEY_SPACE,KEY_ENTER:
			if g.bell:
				g.tap()
			else:
				g.open_chest()
