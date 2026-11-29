# Rendering on Ryan's PC

`render-all.mjs` does the heavy, browser-bound steps of a batch on a real machine, in parallel: GLB exports, the scoped verify and the review media (stills plus one clip per package). The cloud sandbox has 2 CPUs and queues every browser step through two slots; Ryan's PC has 16 threads and an RTX 4060 Ti, so the same work runs 8 at a time and the video is encoded on the GPU.

## One-time setup (Windows, PowerShell, in the repo folder)

```
npm ci
npx playwright install chromium
winget install Gyan.FFmpeg        # then open a new terminal so ffmpeg is on PATH
```

`node_modules` is about the size of a small game install. The repo lives in OneDrive, so consider excluding `node_modules` from sync, or keeping the working clone outside OneDrive.

## Run it

```
# everything the batch branch added since main
node tools/batch/local/render-all.mjs --since origin/main

# one clip per package, using the batch's package map ({"b9-01": [ids], ...})
node tools/batch/local/render-all.mjs --packages docs\batches\batch9\packages.json

# only some steps, or a fixed worker count
node tools/batch/local/render-all.mjs --ids push-up,cocoons --skip export --jobs 6
```

| Option | Default | Meaning |
| --- | --- | --- |
| `--jobs N` | threads / 2, at most 8 | Parallel Chrome workers. Each worker holds the whole library page (about 65 MB of data), so leave memory headroom. |
| `--out DIR` | `..\gym-media` | Where stills (`frames\`), clips (`clips\`), `verify.txt` and `timing.txt` go. Kept out of the repo. |
| `--skip a,b` | none | Leave out `export`, `verify` or `render`. |
| `--encoder` | `h264_nvenc` if it works | Also `h264_qsv`, `h264_amf` or `libx264`. Clips from one encoder join with `ffmpeg -f concat -c copy`; do not mix encoders in one joined video. |

The script assembles `player.html` once and restores it at the end. Chrome renders with ANGLE on Direct3D 11 (GPU), falling back to software rendering if the GPU path fails. Every run appends its phase times to `timing.txt` for the batch timing log.

## Where it fits in a batch

1. Helpers in the sandbox author and verify (`tools/batch/vids.mjs`) and commit. They skip exports and renders.
2. The integrator bundles the batch branch to the PC (`tools/batch/PUSH.md`).
3. On the PC: fetch the branch, check it out, run `render-all.mjs --packages ...`.
4. The new GLBs are committed on the PC and the media folder goes back to the sandbox (or straight into the review page).

Tested in the sandbox (Linux, software rendering, libx264) on 4 exercises; not yet run on the PC.
