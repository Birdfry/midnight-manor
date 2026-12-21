extends Node
## Small offline synthesizer. WAV buffers are generated once at startup.
var muted = false
var samples = {}
var channels := []
var cursor := 0

func _ready():
	for i in 5:
		var speaker := AudioStreamPlayer.new()
		add_child(speaker)
		channels.append(speaker)
	for key in ["step","choose","enter","jump","trap","ring","treasure","caught","won"]:
		var notes = {
			"step":[130,0,115,0,130,0,115],"choose":[659,988],"enter":[330,494,659],
			"jump":[262,392,523],"trap":[185,110,65],"ring":[880,1320,1760],
			"treasure":[659,784,988,1318],"caught":[392,330,247,196],"won":[392,523,659,784,1047,1318]
		}[key]
		var duration = 0.14 if key in ["step","caught","won","ring"] else 0.09
		var wave := AudioStreamWAV.new()
		wave.format = AudioStreamWAV.FORMAT_16_BITS
		wave.mix_rate = 22050
		var buffer := PackedByteArray()
		var length = int(duration*wave.mix_rate)
		buffer.resize(2*length*notes.size())
		for j in notes.size():
			for n in length:
				var u = float(n)/length
				var level = 1550 if key=="step" else 4100
				var amp = level * minf(1.0,30*u)*pow(1-u,2)
				var phase = TAU*notes[j]*n/wave.mix_rate
				buffer.encode_s16(2*(j*length+n),int(amp*(sin(phase)+0.18*sin(phase*2))))
		wave.data = buffer
		samples[key] = wave

func play(key):
	if muted or key not in samples:
		return
	cursor = (cursor+1)%channels.size()
	channels[cursor].stream = samples[key]
	channels[cursor].play()
