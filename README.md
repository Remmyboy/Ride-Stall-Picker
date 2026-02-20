# Ride & Stall Picker for OpenRCT2

An eyedropper tool for [OpenRCT2](https://openrct2.org/). Click any ride or stall on the map to pick it, then stamp down copies wherever you like.

## Features

- **Pick any ride or stall** — click to sample it from the map
- **Ghost preview** — see a translucent preview as you move the cursor
- **Rotation** — rotate the direction via the HUD button or a configurable shortcut
- **Multi-place** — keep clicking to place copies; press Escape when done
- **HUD overlay** — shows what you've picked and the current direction

## Installation

1. Download `RidePicker.js`
2. Place it in your OpenRCT2 plugin folder:
   - **Windows:** `%USERPROFILE%\Documents\OpenRCT2\plugin`
   - **macOS:** `~/Library/Application Support/OpenRCT2/plugin`
   - **Linux:** `~/.config/OpenRCT2/plugin`
3. Restart OpenRCT2 (or load a save)

## Usage

1. Press **F9** or go to **Map menu → Ride/Stall Picker**
2. Click on a ride or stall to pick it
3. Move your cursor to see the ghost preview
4. Click to place a copy — keep clicking to place more
5. Use the **Rotate >>** button in the HUD to change direction
6. Press **Escape** to cancel

### Shortcuts

Both shortcuts can be rebound in **Options → Shortcuts**:

| Action | Default |
|---|---|
| Activate Ride/Stall Picker | F9 |
| Rotate Picked Ride/Stall | Unbound |

## Compatibility

- Tested on **OpenRCT2 v0.4.3+** (Plugin API v34+)
- Works with rides, stalls, and flat rides
- Single-tile placement only (does not clone multi-tile track layouts)

## Known Limitations

- Placed copies use default colours rather than copying from the original
- Does not open the construction window (not exposed by the plugin API)
- Multi-tile rides (e.g. coasters) will only place the individual track piece you clicked on

## Licence

MIT
