# Uncanny

**Project timeline.** Development began in late January 2026, continued occasionally in February and March, and peaked in June through August. The main build wrapped up in September. Model training and testing ran alongside development.

A Chrome extension that checks the video you're watching for signs that it was made by AI. It runs on your own computer: no server, no account, no uploads.

**[Try it in your browser](https://melon2401.github.io/uncanny/)** · [Test results](docs/SHORTS-TEST.md)

<img src="docs/images/button.png" width="560" alt="A blue button beside an AI-made video of an eagle, open to show the answer Looks AI-made, the six frames checked and the signal for each one.">

## Results

**Real YouTube Shorts and newer generators.** 210 clips it had never been scored on, including Sora 2, Veo 3.1 and Kling 2.6 ([full test](docs/SHORTS-TEST.md)):

| Uncanny said | AI clips | Real Shorts |
| --- | ---: | ---: |
| Looks AI-made | **34 of 90** | **0 of 120** |
| Looks real | 35 of 90 | **113 of 120** |
| Can't tell | 21 of 90 | 7 of 120 |

It rarely accuses a real video, but it misses most AI. On 10 AI Shorts I picked by hand on YouTube it did better, catching 8. "Looks real" isn't proof: AI clips got that answer 35 times out of 90.

**Compression.** On [an open benchmark](docs/BENCHMARK-CURRENT-GENERATORS.md) of 12 generators it catches 88 of 101 original files, but only 5 of 101 copies compressed like a messaging app. It wrongly flags 2 of 100 and 0 of 100 real ones. This set helped choose the AI cutoff, so it's slightly optimistic.

**Research demos.** An [older test](docs/PUBLIC-TEST-FULL-FRAME.md) of 175 clips, scored again with today's cutoff: 33 of 94 AI clips caught, 3 of 81 real ones flagged.

## Install

1. [Download the repository](https://github.com/melon2401/uncanny/archive/refs/heads/main.zip) and unzip it.
2. Open `chrome://extensions` and turn on Developer mode.
3. Click **Load unpacked** and choose `apps/extension`.
4. Open a YouTube Short, Reel or TikTok and click the round button beside it. Click the answer to see the details.

To choose where the button appears, open its details and click **Choose sites**. You can switch off YouTube, Instagram or TikTok and add other sites. On any other page with a video, click the Uncanny icon in Chrome's toolbar.

Needs Chrome 121 or later. It uses the graphics chip through WebGPU when it can. Without one it falls back to the processor, which can take a few minutes per video.

## How it works

```
six frames, 1.1 s apart → up to five 504×504 squares, no resizing → WaveRep (ViT-B/14) → mean signal → answer
```

- **`apps/extension/bubble.mjs`** draws the button beside the video and collects frames. It sends them to one hidden extension page, so the model loads once and every tab shares it.
- **`apps/extension/engine.mjs`** loads the model, and `rule.mjs` turns its signals into an answer. The website uses the same files.
- **The model** is [WaveRep](https://github.com/grip-unina/WaveRep-SyntheticVideoDetection) by GRIP-UNINA. I didn't train it. I converted it to ONNX and quantized it from 346 MB to 94 MB, with signals staying within 0.2 of the original ([script](scripts/convert_model.py)).
- **The colour is the answer.** She turns blue when a video looks AI-made and orange when it looks real, like the two sides of the drawing. Half and half means she can't tell. The button follows the page's light or dark theme.
- **The site's own label is only a note.** If YouTube, Instagram or TikTok marks the video as AI, the details say so and "Looks real" becomes "Can't tell". A label never makes the answer AI.
- **The whole frame, not just the middle.** Version 1.1 wrongly called 4 of 30 real Shorts and Reels AI. Adding the corners brought that down to 1, or 2 with today's lower cutoff.

### What I tried that didn't make it

- **My own classifier** on DINOv3 features. It looked good on its test set, then caught 2 of 10 AI clips from real feeds. The cutoff was wrong for compressed video. A retuned version worked, but added a 1.2 GB download for almost no gain ([notes](docs/FUSION-RESULTS.md)).
- **Adding motion.** Camera shake, smoothness and noise lose much less to heavy compression than WaveRep does, but they start out weaker. Combined with WaveRep they caught 24 of 101 messenger copies against 18, but lost two originals, and the gain could be chance ([notes](docs/MOTION-FUSION.md)). A second version, which follows single patches through a video model, ended the same way ([notes](docs/PATCH-MOTION.md)).
- **Correcting for compression.** Compression pushes every signal down, so I tried measuring it and adjusting. It didn't hold up on data it hadn't seen.
- **Naive int8 quantization.** Smaller, but it changed signals by up to 10 points.

## Limits

- Crisp, professionally shot footage can be flagged by mistake.
- The test clips imitate social video. They aren't a sample of a real feed.
- "Looks real" can be wrong. In the Shorts test, 35 of 90 AI clips got it.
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
