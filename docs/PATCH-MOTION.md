# Watching single patches move

My first motion test ([notes](MOTION-FUSION.md)) was too weak to ship. A stronger published method, [Rethinking the Readout](https://github.com/manic-cui/Rethinking-the-readout) (V-PVP), says video models already see the clues, but the usual averaging hides them. So I wrote my own version of that idea. **It isn't in the extension either: it didn't clearly help.**

## What I built

[`detector/patch_motion.py`](../detector/patch_motion.py) reads 16 frames with Meta's V-JEPA 2.1 ViT-B video model and follows each of 196 patches over time.

- **Profile:** how far patches move, measured before averaging so opposite moves don't cancel out. This is the paper's idea.
- **Jolt** and **unity:** how uneven the motion is, and whether all patches move as one block. I added these two.

A logistic model turns them into one score. None of the paper's code is used. Their model builds on VideoMAE, which is for non-commercial use only. V-JEPA 2.1 is MIT licensed.

## Data

2,066 training copies: 804 from the 62 development sources and 1,262 new ones (16 AI generators, YouTube UGC and Pexels). About half are messenger-style copies.

Clips now keep their own frame rate. My earlier development copies were all converted to 30 fps, which leaves uneven repeats in 24 fps video, and most AI video is 24 fps. That probably made the development score in the first motion test look better than it was. The benchmark clips were never converted, so those results stand.

## Results

AUC, where 0.5 is guessing and 1.0 is perfect. Development scores are always on sources left out of training.

| | Averaged first | Each patch (profile) |
| --- | ---: | ---: |
| Development, normal copies | 0.760 | 0.820 |
| Development, messenger copies | 0.758 | 0.818 |
| Benchmark, original files | 0.640 | 0.652 |
| Benchmark, messenger copies | 0.652 | 0.692 |

Keeping each patch does beat averaging, and compression barely matters. But on the [benchmark](BENCHMARK-CURRENT-GENERATORS.md) of generators and real footage from elsewhere, most of the skill is gone.

Added to WaveRep at half weight, with profile, jolt and unity together:

| Benchmark | WaveRep AUC | Both | Change, 95% interval | Caught at 3% false alarms |
| --- | ---: | ---: | ---: | ---: |
| Original files | 0.984 | 0.979 | −0.019 to +0.009 | 92 → 90 of 101 |
| Messenger copies | 0.739 | 0.779 | −0.019 to +0.098 | 18 → 38 of 101 |

18 to 38 looks big, but the interval for that change runs from −10 to +36 clips, and this was the best of six variants I tried. The benchmark had already been used for the first motion test, so it counts as development data here, not as a clean final test.

## Decision

Not shipped. It would add an 87-million-parameter model to every check, for a gain that could be chance and only shows on one kind of copy. If motion is tried again, the thing to fix is the drop between development and outside clips, which points to more varied real footage in training.

Scores for every clip are in [the data file](reports/patch-motion.json).
