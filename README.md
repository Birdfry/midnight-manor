# Midnight Manor

An editable 2D heist game for Godot 4.8, using GDScript and the Compatibility renderer. The game runs offline.

## Play

1. Open Godot 4.8. Choose **Import** and select the project ZIP, or unzip it and select **project.godot**.
2. Allow the first asset import to finish. Press **F5** to play.
3. Choose an agent and tap a yellow door. Take a step inward when ready. The crew has 300 shared energy. The clock pauses in the entrance.
4. Tap a chest to open it. If you have the real treasure, leave through any open green door. If caught carrying it, your next agent must reach the glowing room to recover it.

## Controls

| Action | Touch or mouse | Keyboard |
| --- | --- | --- |
| Pick an agent | Tap a card | 1, 2, 3 |
| Choose a door | Tap an entrance | A/B top, C/D middle, E/F bottom |
| Walk or jump | Swipe or tap an arrow | Arrows or WASD |
| Open chest or tap free of a bell | Tap the chest or the screen during a bell | Space or Enter |
| Inspect rooms or start escape | Tap the minimap or green button | M |
| Pause or resume | Tap the pause button | Esc |

Tap **EN** to switch between English and Chinese. The question mark opens the full trap and movement guide. Sound and language choices persist locally.

## Edit the game

- **main.tscn** is the launch scene. The game draws its rooms and UI at runtime. Press F5 to see the board.
- **heist.gd** contains room generation, timing, trap rules, dog routes, capture and recovery. Change the constants at the top to tune the balance.
- **manor.gd** draws the game, lays out buttons, and handles input. The folder **art** contains the individual character frames, props, rooms and fonts.
- **effects.gd** generates short sound effects locally. **words.gd** contains the two languages and field guide.
- New runs use a randomized layout. For reproducible debugging use Game.new(2026) in restart().

## Automated tests

Run these commands in the extracted project folder using the Godot 4.8 executable.

```sh
godot --headless --import
godot --headless --script tests/rules.gd
godot --headless --script tests/scene.gd
```

The first suite checks the rules and 500 randomized layouts. The second runs the scene in portrait and landscape and sends pointer and keyboard inputs.

## Credits

Game art adapted from the original Midnight Manor browser project. The Nunito font and the subset of Noto Sans CJK used for Simplified Chinese are included with their SIL Open Font License notices in **art**. The Godot engine is installed separately.
