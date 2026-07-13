# Next adaptation run — fixed before new candidate results

2026-11-17. This continues the supervised-training path while SLOP approval is
pending. It does not change the live app or claim that the failed first candidate
is adequate. Both existing local services passed readiness checks today.

## Learn how to combine evidence

Extract five fixed forensic features from WaveRep's six frame logits: mean,
standard deviation, minimum, maximum and positive fraction. Train a class-balanced
logistic head on either these five features alone or these features plus the 1024
frozen DINOv3 context features. Fit forensic-feature standardization on training
only. Deduplicate the training entries by content hash. Use the normal capture
view for this experiment; do not mix augmented DINO features with unaugmented
forensic features.

Select family and C (`0.01, 0.1, 1, 10, 100`) on validation only. Each candidate's
threshold is the largest real validation score plus `1e-4`, allowing a small
numerical margin. Rank by AI recall, then AUC, smaller C and simpler family. Do not
move the threshold after seeing test/regression outcomes. Neither model receives
hashtags, file names, creator identities or dataset labels as input features.

The original DeepAction test has already been inspected. The next result on it is
explicitly a **development comparison**, not a new independent accuracy estimate.
The first trained candidate and its failed test report remain unchanged. A better
development result alone does not qualify this candidate for deployment.

WaveRep batch-size 6 was checked against existing batch-size-1 cached outputs on
three additional real/generated clips (Pexels, Veo, Runway) plus an initial clip;
all logits and labels matched in those checks. A warm timing pair was 1.47 seconds
at batch 1 and 1.43 seconds at batch 6: this is not evidence of a large speedup.

## Approved SLOP experiment

The user is requesting access; the saved HF account still received GatedRepoError
at the start of this work. No access bypass or paid API is used. After approval:

```sh
/opt/anaconda3/bin/python3 detector/run_social_training.py --prepare-only
/opt/anaconda3/bin/python3 detector/run_social_training.py
```

The runner checks access to pinned revision
`da3622290e616ba9ee53b623d3bf472b6571d66c`, audits metadata, downloads only a verified
subset, extracts training features, locks the selected head, then evaluates the
untouched official test subset. All metadata/media/weights stay under ignored
`.models/training/slop-v1`. `run-status.json` records the current stage and allows
resuming instead of starting the workflow over. Default download cap: 8 GB; it
stops for review if the selected subset exceeds that cap or disk space is low.

Preserve official creator-disjoint splits. Exclude missing creator identity,
substituted provenance and X footage. Reject cross-split exact-content duplicates
and creator/label conflicts. Cap at three clips per creator per platform/label
cell, up to 100/30/50 clips per class/platform in train/validation/test respectively.
Match real and AI counts within native short-side resolution bins (<360, 360–719,
720+), separately for each split/platform. Resolution metadata is only used for
selection; it is never fed to the classifier. This is at most 720 videos, subject
to eligible creator counts and matched-resolution availability.

The new research gate is at least 80% AI recall, no more than 5% real false flags,
and higher balanced flag accuracy than the current WaveRep policy on this new
holdout, with at least 50 clips and 20 independent creators in each class. This
minimum sample-size guard was added on 2026-11-24, before any SLOP data access.
Also review creator counts, per-platform behavior, bitrate/codec
confounding and all saved regressions before any personal research-mode switch.
This gate is not a production accuracy guarantee; licensing remains research-only,
labels rely on account provenance, and the Instagram/TikTok subset does not test
YouTube coverage. The runner never deploys a candidate automatically.

Until approval, the actual gated manifest cannot be checked. Selection and runner
tests use synthetic fixtures; do not describe a real SLOP training run as complete.
