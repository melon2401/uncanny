# Combined classifier: rejected after social-video regression

[Report data](reports/fusion-v1.json)

The trained combination improved the controlled development comparison but
missed eight of ten user-labeled AI sources. It is **not deployed**. The main app
continues using WaveRep; neither candidate has established reliable social-video
accuracy. No threshold was changed to make these results look better.

| Already-inspected set | Measure | WaveRep | First DINOv3 head | Combined head |
| --- | --- | ---: | ---: | ---: |
| DeepAction development | AI clips flagged | 116/120 | 82/120 | 98/120 |
| DeepAction development | Real clips falsely flagged | 7/20 | 2/20 | 0/20 |
| Saved user exports | AI sources flagged | 7/10 | 6/10 | 2/10 |
| Saved user exports | Real sources falsely flagged | 1/13 | 1/13 | 0/13 |

These are flag counts. Unflagged content is not certified real. The DeepAction set
was inspected during the first experiment and is now development data, not a fresh
holdout for this model. User labels are not independently authenticated. Source
URLs were grouped, but unknown reuploads may remain. All 23 labeled exports were
included; six frames were selected uniformly from each motion export.

The selected family uses both 1024 DINOv3 context features and five WaveRep signal
statistics. It was trained on 359 unique public videos and selected using 120
validation entries; user exports were excluded. On that validation set it flagged
80/100 AI clips and 0/20 real clips. The drop to 2/10 AI detections on user exports
shows that the selected model/threshold does not transfer adequately to these
social-media examples. It does not isolate one definitive cause.

Warm combined inference had a median of about 2.69 seconds per six-frame sample on
this Mac during regression testing (capture and initial load excluded). Speed is
usable; classification quality remains the limiting issue.

## Completed implementation

- Batched forensic feature extraction with bounded CPU prefetch and verified
  cache provenance. Existing completed work resumes rather than recomputing.
- Learned forensic/context fusion with training-only normalization and validation
  selection. Checkpoint and reports are locked, with a separate rejection record.
- [Resumable SLOP protocol](FUSION-AND-SOCIAL-PROTOCOL.md): official creator splits,
  original provenance, matched resolution bins, checksum verification, an 8 GB
  download cap, and a single held-out evaluation after candidate selection.
- Added runner checks for missing artifacts, mismatched checkpoints and sufficient
  independent creators. 68 Python tests pass, including mocked stage-order tests;
  the full workflow has not run on real gated SLOP data.

## Actual remaining dependency

The existing Hugging Face login was valid with a read token, but SLOP
returned HTTP 403/GatedRepoError. No gated manifest or videos were downloaded.
The user has been asked whether the web page shows pending, approved or unsubmitted.
Do not infer approval from their DINOv3 access or silently change accounts.

After approval, run the preparation-only command in the protocol first. Inspect
the real metadata audit, selected counts and sizes before starting the download.
Do not describe fixture tests as a completed SLOP training/evaluation run.

[Aggregate machine-readable results](reports/fusion-v1.json) omit private frame
data, source URLs and sample identifiers. Detailed local results remain under
`.models/training/deepaction-v1/fusion-v1/`.
