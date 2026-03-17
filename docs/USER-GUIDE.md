# Fractal Sound Visualizer — User Guide

## Getting Started

### First Launch

1. Open the app (double-click the desktop shortcut or find it in the Start Menu)
2. You'll see a black window with a control panel on the right
3. The app will ask for **microphone permission** — click Allow
4. Play some music through your speakers or headphones — the visualizer will start responding immediately

### The Interface

The window has three parts:

- **Visualizer** — The main fullscreen display
- **Control Panel** — Collapsible sidebar on the right (click the hamburger icon to toggle)
- **Title Bar** — Minimize, maximize, and close buttons at the top

---

## Visualizer Themes

Use the **VISUALIZER > Theme** dropdown to switch between modes:

### Mandelbrot Fractal

A deep-zoom into the Mandelbrot set. The fractal:
- **Grows from a seed** — In silence, it's a tiny glowing point. As music plays, it expands into full complexity
- **Auto-navigates** — Drifts between famous regions (Seahorse Valley, Elephant Valley, spiral arms)
- **Zooms on beats** — Strong kicks trigger zoom punches toward the fractal boundary
- **Rotates with bass** — Low-end frequencies drive slow rotation
- **Shifts color with melody** — Mid-range frequencies cycle through the color palette

### Pulse Reactor

A hyper-responsive visualizer with six layers:
- **Frequency rings** — Seven concentric rings, one per frequency band, pulsing and waving
- **Central orb** — Glows with overall energy, flashes on transients
- **Spectrum bars** — 64 radial bars showing the frequency spectrum
- **Beat bursts** — Kick = expanding ring, snare = angular flash lines, hi-hat = sparkle particles
- **Waveform ribbon** — Horizontal wave through the center driven by all frequencies
- **Background pulse** — Subtle energy glow that breathes with the music

---

## Audio Input

### Microphone Mode (Default)

The app starts in mic mode. It captures whatever audio your microphone picks up — play music through speakers and it will visualize it.

**Tips:**
- Move speakers closer to the mic for stronger response
- Increase the **Master sensitivity** slider if the visuals are too subtle
- The mic does NOT play back through your speakers (no feedback loop)

### File Mode

1. Click **FILE** in the Audio Source section
2. Either:
   - **Drag and drop** an audio file onto the drop zone
   - Click **Browse...** to open a file picker
3. Supported formats: **MP3, WAV, OGG, FLAC**
4. Playback controls appear:
   - **Play/Pause** button
   - **Scrub bar** — Click or drag anywhere to jump to that point in the song
   - **Time display** — Shows current position / total duration

### Volume Meter

The colored bar at the bottom of the Audio Source section shows the current input level in real-time. If it's not moving, the app isn't receiving audio.

---

## Camera Overlay

Show yourself DJing behind the visuals:

1. Click **TEST CAMERA** to preview your webcam in the control panel
   - Green "Camera OK" = working
   - Red error message = camera not available or permission denied
2. Check **Show on Visualizer** to overlay your camera on the main display
3. Adjust **Opacity** (default 30%) — lower = more subtle, higher = more visible
4. Choose a **Blend Mode**:
   - **Screen** (default) — Your bright areas show through dark backgrounds. Best for most situations.
   - **Lighten** — Only pixels brighter than the visualizer show through
   - **Overlay** — High contrast blend, dramatic look
   - **Normal** — Simple transparency, no blending

**Note:** The camera image is mirrored (like a mirror/selfie) so your movements look natural.

---

## Controls

### Sensitivity

| Control | What It Does |
|---------|-------------|
| **Master** | Overall audio sensitivity multiplier (0-200%). Turn up if visuals are too subtle. |
| **Attack/Decay** | How fast visuals respond. Low = snappy/reactive. High = smooth/flowing. |
| **Beat Threshold** | How strong a beat must be to trigger beat effects. Low = more beats detected. High = only strong beats. |
| **Per-Band** | Click to expand. Individual sensitivity for each of the 7 frequency bands. |

### Fractal (Mandelbrot mode)

| Control | What It Does |
|---------|-------------|
| **Min Iterations** | Minimum fractal detail level (shown during silence) |
| **Max Iterations** | Maximum detail level (shown at full volume) — higher = more intricate but slower |
| **Auto-Zoom** | When checked, the fractal auto-navigates and zooms with the music |
| **Zoom Speed** | How fast auto-zoom moves between interesting regions |

**Manual navigation** (when Auto-Zoom is unchecked):
- **Scroll wheel** — Zoom in/out
- **Click and drag** — Pan around the fractal

### Colors

| Control | What It Does |
|---------|-------------|
| **Palette** | Choose from 4 preset color schemes |
| **Color Speed** | How fast colors cycle through the palette |
| **Glow Intensity** | Brightness of the glow/bloom effect on edges |
| **Background** | Darkness of the background (lower = darker) |

### Performance

| Control | What It Does |
|---------|-------------|
| **Resolution** | Render resolution multiplier (25-200%). Lower = faster, higher = sharper. |
| **Show FPS** | Toggle the frames-per-second counter |

**Performance tips:**
- If the visualizer feels laggy, lower the **Resolution** to 50-75%
- In Mandelbrot mode, lower **Max Iterations** to reduce GPU load
- Pulse Reactor mode is generally lighter on the GPU than Mandelbrot

---

## Keyboard Shortcuts

- **Click the hamburger icon** (top-right of panel) to show/hide the control panel

---

## Troubleshooting

### No audio response
- Check the **volume meter** — if it's not moving, no audio is being received
- Make sure you allowed microphone permission
- Try switching to **FILE** mode and loading a song directly
- Increase the **Master sensitivity** slider

### Low FPS / stuttering
- Lower the **Resolution** slider
- In Mandelbrot mode, reduce **Max Iterations**
- Close other GPU-heavy applications

### Camera not working
- Click **TEST CAMERA** first to check if it's detected
- Make sure no other app is using the camera
- Check Windows camera permissions (Settings > Privacy > Camera)

### App won't start
- Make sure your graphics drivers are up to date (WebGL 2 required)
- Try running from source: `npm start` to see error messages in the console

---

## Uninstalling

Open Windows Settings > Apps > Fractal Sound Visualizer > Uninstall

Or use the uninstaller in the Start Menu under "Fractal Sound Visualizer".
