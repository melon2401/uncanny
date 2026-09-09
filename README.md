# Uncanny

A Chrome extension that checks the video you're watching for signs that it was made by AI. It runs on your own computer: no server, no account, no uploads.

**[Try it in your browser](https://melon2401.github.io/uncanny/)** · [Test results](docs/PUBLIC-TEST-2026-12-25.md)

<img src="docs/images/button.png" width="560" alt="A red button beside an AI-made video of an eagle, open to show the answer Looks AI-made, the six frames checked and the signal for each one.">

## Results

**Current generators.** On [an open benchmark](docs/BENCHMARK-CURRENT-GENERATORS.md) of 12 of them, including Veo 3, Kling 3 and Seedance 2:

| | Original files | Copies compressed like a messaging app |
| --- | ---: | ---: |
| AI clips caught | **76 of 101** | 4 of 101 |
| Real clips wrongly flagged | **0 of 100** | 0 of 100 |

Heavy compression wipes out most of what it looks for. A video in your feed is usually somewhere in between.

**Research demos, compressed like social media.** 175 clips it hadn't seen: 94 from eight AI video projects and 81 filmed with cameras, all compressed the way a social app would and captured through Chrome. These were scored with 1.2.0. Since 1.2.1 the smaller ones get "can't tell" instead of a low answer.

| Uncanny said | AI clips | Real clips |
| --- | ---: | ---: |
| Looks AI-made | 27 | **2** |
| Can't tell | 26 | 3 |
| Few AI signs | 26 | 6 |
| No strong AI signs | **15** | 70 |

When it says AI, it's usually right (27 of 29, 95% interval 78–98%). But it catches only 27 of 94, so any other answer never means a video is real. The AI cutoff was adjusted once after scoring; the [write-up](docs/PUBLIC-TEST-2026-12-25.md) says why.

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
- **`apps/extension/engine.mjs`** loads the model and applies the decision rule. The website imports the same file.
- **The model** is [WaveRep](https://github.com/grip-unina/WaveRep-SyntheticVideoDetection) by GRIP-UNINA. I didn't train it. I converted it to ONNX and quantized it from 346 MB to 94 MB, with signals staying within 0.2 of the original ([script](scripts/convert_model.py)).
- **The ring is the answer.** Red means it looks AI-made, and only red comes with words on the video. Green means it found few or no AI signs, which isn't proof the video is real. Yellow means it can't tell. The button follows the page's light or dark theme.
- **The site's own label is only a note.** If YouTube, Instagram or TikTok marks the video as AI, the details say so and a green ring turns yellow. A label never turns the ring red.
- **The whole frame, not just the middle.** Version 1.1 wrongly called 4 of 30 real Shorts and Reels AI. Adding the corners brought that down to 1.

### What I tried that didn't make it

- **My own classifier** on DINOv3 features. It looked good on its test set, then caught 2 of 10 AI clips from real feeds. The cutoff was wrong for compressed video. A retuned version worked, but added a 1.2 GB download for almost no gain ([notes](docs/FUSION-RESULTS-2026-11-24.md)).
- **Adding motion.** Camera shake, smoothness and noise lose much less to heavy compression than WaveRep does, but they start out weaker. Combined with WaveRep they caught 24 of 101 messenger copies against 18, but lost two originals, and the gain could be chance ([notes](docs/MOTION-FUSION.md)).
- **Correcting for compression.** Compression pushes every signal down, so I tried measuring it and adjusting. It didn't hold up on data it hadn't seen.
- **Naive int8 quantization.** Smaller, but it changed signals by up to 10 points.

## Limits

- Crisp, professionally shot footage can be flagged by mistake.
- The test clips imitate social video. They aren't a sample of a real feed.
- A green ring can be wrong. In the research-demo test above, 41 of 94 AI clips got one of the two answers that now show green. Some of those were small videos, which can't get green any more.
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
