# Current video generators

Uncanny against [an open benchmark](https://huggingface.co/datasets/wasitaigeneratedcom/frontier-image-video-bench-2026-10) of 101 AI clips from 12 current generators and 100 real ones. Each clip comes twice: the original file, and a copy compressed the way a messaging app would.

> **Updated 26 December:** the tables below are for 1.2.1. Since 1.3.1 the red cutoff is lower, which gives 88 of 101 AI caught and 2 of 100 real flagged on originals, and 5 of 101 and 0 of 100 on messenger copies. This set helped choose that cutoff, so those numbers are slightly optimistic. The clean test is [the Shorts test](SHORTS-TEST.md).

| Uncanny said | AI | Real | AI, messenger copy | Real, messenger copy |
| --- | ---: | ---: | ---: | ---: |
| Looks AI-made | 76 | 0 | 4 | 0 |
| Can't tell | 22 | 22 | 86 | 99 |
| Few AI signs | 2 | 23 | 2 | 1 |
| No strong AI signs | 1 | 55 | 9 | 0 |

On original files it caught 76 of 101 AI clips and flagged none of the 100 real ones (95% interval for false alarms: 0-4%). On messenger copies it caught 4.

**Compression matters far more than how new the generator is.** Most messenger copies are 848x478.

## By generator, original files

| Generator | Caught |
| --- | ---: |
| Veo 3 Fast | 4 of 4 |
| PixVerse 6 | 12 of 13 |
| Grok Video 1.5 | 11 of 12 |
| Luma Ray 3.2 | 10 of 11 |
| Wan 2.6 Flash | 5 of 6 |
| Hunyuan 1.5 | 4 of 5 |
| Vidu Q3 | 12 of 15 |
| Kling 3 | 9 of 12 |
| Seedance 2 Fast | 3 of 4 |
| LTX 2.3 Fast | 4 of 7 |
| Hailuo 02 | 2 of 7 |
| MiniMax H3 Turbo | 0 of 5 |

Most of these groups are small, so read them as rough.

## What changed because of this

Version 1.2.0 told people "no strong AI signs" on 70 of the 101 messenger AI clips. Since 1.2.1, a video under 600 pixels on its short side is never cleared. It gets "can't tell", with advice to raise the quality. That limit was picked after seeing these results. The AI cutoff was not touched, so the "looks AI-made" row is the same as before.

## Retraining didn't help

I trained the last four layers of WaveRep on about 1,900 clips from newer generators and real footage. On held-out generators from the same collections, it went from catching 49% to 97% at 3% false alarms. On this benchmark it got worse: AUC fell from 0.978 to 0.895 on originals and from 0.803 to 0.708 on messenger copies. It had probably learned to tell the collections apart. A one-third blend of the old and new weights was about level with the old ones, so the original weights stay.

My mistake was the check. Holding out generators isn't enough when the held-out clips come from the same collections as the training clips.

## Method

Frames were captured by Chrome and scored with the shipped rule. The training comparison used three frames per clip read with ffmpeg, so its numbers differ slightly from the table. The clips aren't in this repository; every signal is in [the data file](reports/benchmark-current-generators.json).
