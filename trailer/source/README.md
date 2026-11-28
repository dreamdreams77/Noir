# Silent-film trailer source

Made with the **1920s Silent Film** style from [lemo-opuscar](https://github.com/dreamdreams77/lemo-opuscar)
(`styles/silent-film`). These are only the files written for this film. To re-render:

1. Copy `styles/silent-film/demo/` to `films/inkbound/` in a lemo-opuscar clone.
2. Replace the copied files with these, and put `score.py` in `music/`.
3. From the library root, run in order:
   - `node films/inkbound/tools/dump_timeline.mjs`
   - `.venv/bin/python films/inkbound/music/score.py`
   - `.venv/bin/python films/inkbound/mix.py`
   - `node core/render/video.mjs films/inkbound --fps 24 --workers 4 --out films/inkbound/out/video24.mp4`
   - then mux the video with `mix.wav` (see `core/render/mux.sh`).

`TREATMENT.md` has the structure, shot list and cue map.
