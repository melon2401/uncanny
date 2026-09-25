# Real Shorts against newer generators

The first test on the feed Uncanny is made for. It also set a new AI cutoff.

## Result

210 clips that Uncanny had never been scored on.

| Uncanny said | AI clips | Real Shorts |
| --- | ---: | ---: |
| Looks AI-made | **34** of 90 | **0** of 120 |
| Looks real | 35 of 90 | **113** of 120 |
| Can't tell | 21 of 90 | 7 of 120 |

- **Real videos called AI:** 0 of 120 (95% interval 0–3%).
- **AI caught:** 34 of 90, or 38% (95% interval 28–48%). The old cutoff caught 26.
- **AI called real:** 35 of 90. "Looks real" isn't proof.

When this was scored, "Looks real" was two answers: "No strong AI signs" below −4 (94 real, 17 AI) and "Few AI signs" from −4 to −1.5 (19 real, 18 AI). 1.4.0 merged them without moving any cutoff. The second group is a coin flip on these clips, so merging gives a clearer answer, not a more certain one.

| Generator | Looks AI-made | Can't tell | Looks real |
| --- | ---: | ---: | ---: |
| Wan 2.6 | 9 | 4 | 2 |
| LongCat | 4 | 3 | 0 |
| Hunyuan 1.5 | 4 | 3 | 0 |
| Veo 3.1 Fast | 4 | 2 | 3 |
| Veo 3.1 | 6 | 5 | 4 |
| Kling 2.6 | 4 | 3 | 8 |
| Sora 2 | 3 | 1 | 11 |
| LTX-2 | 0 | 0 | 7 |

## Clips

- **Real:** SDR videos from Google's [YouTube SFV+HDR dataset](https://arxiv.org/abs/2406.05305), which holds Shorts under CC BY 4.0. Gaming and animation are left out. The rest are spread evenly over eight topics.
- **AI:** from [Gen_videos](https://huggingface.co/datasets/aslhlf/Gen_videos), a public set of clips from newer generators.
- **Copies:** every clip was re-encoded the same way, at up to 720p with H.264 (CRF 26), then read as six frames and up to five squares, like the extension does. This ran as a script and not in Chrome.

## How the cutoff was chosen

1. I scored 80 real Shorts and 60 AI clips with the old AI cutoff of 2. None of the 80 real ones went above 0.6, so the cutoff looked stricter than it needed to be.
2. I compared lower cutoffs on those and on every earlier set.

   | Set | AI caught at 2 | AI caught at 1 | Real flagged at 2 | Real flagged at 1 |
   | --- | ---: | ---: | ---: | ---: |
   | 80 Shorts, 60 AI clips | 20 | 27 | 0 | 0 |
   | Current generators, originals (101 AI, 100 real) | 76 | 88 | 0 | 2 |
   | Current generators, messenger copies (101 AI, 100 real) | 4 | 5 | 0 | 0 |
   | Research demos (94 AI, 81 real) | 27 | 33 | 2 | 3 |

   On 30 real Shorts and Reels saved by hand, real ones called AI go from 1 to 2.
3. I fixed the cutoff at 1, along with the 210 test clips and the rule for accepting it: more AI caught, and at most 3 more real clips flagged.
4. I scored the 210 clips once.

## First live check on AI Shorts

On 26 December I ran 1.4 in Chrome on 10 YouTube Shorts I judged to be AI, 7 of them labelled as AI by YouTube. This used the videos as YouTube serves them, not copies made for a test.

- **Caught:** 8 of 10 (95% interval 49-94%).
- **Missed:** 2. One scored -6.4, as low as most real video. The other scored -1.8 and looks mixed: its first two frames read as AI and its last two as filmed.

Letting a few AI-looking frames block "Looks real" would have fixed the second one. I didn't add it, because real Shorts often have frames like that too. Ten clips chosen by hand is a small and probably easy sample, so 34 of 90 stays the main number.

## Limits

- The AI clips came straight from the generators. In a real feed they'd be edited, captioned and reposted, and Uncanny would likely catch fewer.
- The real Shorts are from 2024 or earlier. Newer ones may use more filters and AI edits.
- The real and AI clips come from different collections, so some of the difference may be the collection and not AI.
- LTX-2 and Sora 2 mostly get through.

Every clip and score is in [the data file](reports/shorts-test.json).
