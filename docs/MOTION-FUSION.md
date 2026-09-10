# Does watching the motion help?

Commercial checkers such as Reality Defender describe combining several models, including ones for motion and sound, instead of relying on single frames. I built the motion half and tested it beside WaveRep. **It isn't in the extension, because it didn't clearly help.**

## What it measures

- 42 numbers per clip: camera shake, how smooth the movement is, how noise carries over between frames, and how sharply the clip changes direction ([code](../detector/motion_signals.py)).
- How each part of the picture moves through a small general vision model, DINOv2-S, over 16 frames in two seconds.

A logistic model turns those into one motion score. That score is then added to WaveRep's at half weight.

## Results

Everything was chosen on 790 development copies from 62 sources, always scoring sources the model hadn't trained on. The settings were locked before scoring the [current generator benchmark](BENCHMARK-CURRENT-GENERATORS.md) (101 AI, 100 real).

| AUC | WaveRep | Motion | Both |
| --- | ---: | ---: | ---: |
| Development, social compression | 0.924 | 0.795 | 0.948 |
| Benchmark, original files | 0.984 | 0.694 | 0.979 |
| Benchmark, messenger copies | 0.739 | 0.678 | 0.781 |

AI clips caught, with the cutoff set to flag 3% of the benchmark's real clips:

| | WaveRep | Both |
| --- | ---: | ---: |
| Original files | 91 of 101 | 89 of 101 |
| Messenger copies | 18 of 101 | 24 of 101 |

The change in AUC could be nothing in either case: −0.016 to +0.006 on originals and −0.014 to +0.098 on messenger copies (95% bootstrap intervals). These cutoffs were set on the benchmark itself to compare the two fairly, so they don't match the shipped extension's catch rate.

## What I take from it

- Motion barely loses strength under heavy compression (0.694 to 0.678), while WaveRep drops a lot (0.984 to 0.739). It's the right kind of signal for bad copies, just too weak in this form.
- A second model and a motion tracker would make every check slower and the download bigger. Six more clips in 101 on one kind of copy, with an interval that includes zero, doesn't pay for that.
- A control that looked only at average picture content, with no motion, scored 0.889 on the development clips. So development scores partly reward recognising the source, and the benchmark numbers are the ones to trust.
- Added 26 December: these development copies were all converted to 30 fps, which leaves uneven repeats in 24 fps clips, mostly AI ones. Part of the development score may be that and not motion. The benchmark kept its own frame rates. See [the follow-up](PATCH-MOTION.md).
- This benchmark has now informed a decision about motion. A later version needs new clips for its final test.

Scores for every clip are in [the data file](reports/motion-fusion.json).
