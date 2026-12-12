# floating_view

**Live URL: https://downloadliang.github.io/floating-view/**

A minimal 3D showcase page: an armored character floating in a procedural
space-station cabin, with a paper sheet, a pen and a spanner drifting around
her. Everything turns on its own - no controls, no UI.

- three.js r160, all libraries vendored locally in `libs/`
- `girl_floating.glb` + a seamless dance take, looping with the BGM
- the character and all three props keep a continuous three-axis rotation
  around their own centres (layered sine waves, no frame-to-frame jumps)
- background music: `audio/floating_bgm.mp3`, looping
- responsive framing - the subject stays fully inside the frame at any aspect
  ratio

No build step: serve the folder over any static HTTP server.

```
python3 -m http.server 8000
```
