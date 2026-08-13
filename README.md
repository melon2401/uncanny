# Uncanny

A Chrome extension that checks the video you're watching for signs that it was made by AI. It runs on your own computer: no server, no account, no uploads.

**[Try it in your browser](https://melon2401.github.io/uncanny/)** · [Test results](docs/PUBLIC-TEST-2026-12-24.md)

<img src="docs/images/button.png" width="560" alt="A small round button beside a video, open to show the answer Looks AI-made, the six frames checked and the signal for each one.">

## Results

110 clips the detector was never tuned on: 65 from eight AI video generators and 45 filmed with cameras, all compressed the way a social app would and captured through Chrome.

| Uncanny said | AI clips | Real clips |
| --- | ---: | ---: |
| Looks AI-made | 30 | **0** |
| Can't tell | 27 | 5 |
| No strong AI signs | **8** | 40 |

Every clip it called AI was AI (30 of 30, 95% interval 89–100%). The price is that it often says it can't tell, and it missed 8 of 65. "No strong AI signs" never means a video is real.

## Install

1. [Download the repository](https://github.com/melon2401/uncanny/archive/refs/heads/main.zip) and unzip it.
2. Open `chrome://extensions` and turn on Developer mode.
3. Click **Load unpacked** and choose `apps/extension`.
4. Open a YouTube Short, Reel or TikTok and click the round button beside it. Click the answer to see the details.

On any other page with a video, click the Uncanny icon in Chrome's toolbar.

Needs Chrome 121 or later. It uses the graphics chip through WebGPU when it can. Without one it falls back to the processor, which took about a minute per video on a two-core test machine.

## How it works

```
six frames, 1.1 s apart → centre 504×504 crop, no resizing → WaveRep (ViT-B/14) → mean signal → AI / can't tell / no strong signs
```

- **`apps/extension/bubble.mjs`** draws the button beside the video and collects frames. It sends them to one hidden extension page, so the model loads once and every tab shares it.
- **`apps/extension/engine.mjs`** loads the model and applies the decision rule. The website imports the same file.
- **The model** is [WaveRep](https://github.com/grip-unina/WaveRep-SyntheticVideoDetection) by GRIP-UNINA. I didn't train it. I converted it to ONNX and quantized it from 346 MB to 94 MB, with signals staying within 0.2 of the original ([script](scripts/convert_model.py)).
- **Three answers, not two.** The cutoffs were set on separate development clips so that at most 5% of real clips were flagged and at most 5% of AI clips were cleared.

### What I tried that didn't make it

- **My own classifier** on DINOv3 features. It looked good on its test set, then caught 2 of 10 AI clips from real feeds. The cutoff was wrong for compressed video. A retuned version worked, but added a 1.2 GB download for almost no gain ([notes](docs/FUSION-RESULTS-2026-11-24.md)).
- **Correcting for compression.** Compression pushes every signal down, so I tried measuring it and adjusting. It didn't hold up on data it hadn't seen.
- **Naive int8 quantization.** Smaller, but it changed signals by up to 10 points.

## Limits

- Crisp, professionally shot footage can be flagged by mistake.
- The test clips imitate social video. They aren't a sample of a real feed.
- New generators may leave different traces, or none.
- WaveRep's licence allows non-profit use only.

## Development

```sh
npm test         # capture logic, and that the shipped rule reproduces the published results
npm run check
python3 -m http.server   # then open http://localhost:8000
```

`detector/` holds the earlier Python service and training experiments. The extension doesn't use it.

My code is MIT. The model and runtime keep their own licences: see [THIRD_PARTY.md](THIRD_PARTY.md) and [PRIVACY.md](PRIVACY.md).
