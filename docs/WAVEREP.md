# WaveRep G4 development comparison and local upgrade

Official source: https://github.com/grip-unina/WaveRep-SyntheticVideoDetection
Pinned source revision: 0fd6010759c14b572b7842a28fa9f85fe1ddd2fd.
Checkpoint: official weights_dinov2_G4.ckpt, verified against authors' published
MD5 8bf19e6f68a92bed600dd97fbed3f2cd. timm 1.0.22 is isolated under ignored
.models/waverep-deps. Original license retained in detector/licenses/WaveRep.txt;
research/nonprofit use only, not an unrestricted commercial model.

Input processing matches the authors' center crop 504, tensor conversion and
ImageNet normalization. Complete checkpoint loads strictly; no extra pretrained
weights are downloaded. Short portrait inputs are zero-padded by CenterCrop.
Most current 405x720 captures require padding, a deployment limitation to evaluate.
Six evenly spaced saved frames were evaluated per capture, versus the upstream
demo's all-frame video mean. No footage was uploaded.

## Raw upstream mean-logit rule (>0 means synthetic)

- Eleven motion captures, including cuts/animation (no screening exclusions):
  4/5 AI detected, 1/6 real falsely flagged. Animated explainer not falsely flagged.
- Earlier nine-video image benchmark: 3/4 AI detected, 0/5 real falsely flagged.
- Two older image development captures: AI positive, real negative.
- Model warm inference on six frames: approximately 1.3–1.5 seconds on this Mac's
  GPU, first measured sample 1.85–2.20 seconds after model load.

All labels are user supplied. These are inspected development samples, not fresh
independent confirmation. Do not combine datasets into a population accuracy claim.

## Conservative display policy

Use the signed raw logits and mean direction. Positive or negative labels require
at least 5/6 frame signs to agree; otherwise abstain. Fewer than three distinct
frames abstains. This adapts the pre-existing consistency concept to this model,
and was examined on these results: it is not independently calibrated/validated.
Positive label is 'AI-like visual signal'; negative is 'No strong AI evidence',
with an explicit warning that generated content can be missed. No percentage or
'real' verdict is emitted. Raw logits remain inspectable in details.

- Motion set: 4 AI flagged, 1 AI missed; 5 real negative, 1 real inconclusive.
- Earlier nine-image set: 2 AI flagged, 1 AI missed, 1 AI inconclusive;
  5 real negative. The safeguard reduces recall versus the raw authors' rule.
- Older image pair: 1 AI flagged, 1 real negative.

This is a provisional local experimental upgrade, not a declaration of reliable
production accuracy. Keep animation, compression, mixed and edited content in
future testing. Never count inconclusive AI as successful detection.

## Runtime

Start-Uncanny.command now starts detector/visual_server.py on 8767 using the research
Python and cached WaveRep weights. The old Community Forensics server.py is kept
for explicit rollback. STALL remains the separate motion experiment on 8768.
All inference is local; images remain in memory. The checkpoint and captures are
ignored by Git. Research adapter: detector/compare_waverep.py.

Verification: 45 Python tests and 15 extension tests passed. Live HTTP results
matched offline frame logits within 1e-4 for one AI sample and the real sample
that the raw mean rule falsely flagged; the latter correctly abstained under the
new display policy. Both services started via the unified launcher on MPS.

Local dependency setup used:

```sh
/opt/anaconda3/bin/python3 -m pip install --no-deps --target .models/waverep-deps timm==1.0.22
curl --fail --location https://www.grip.unina.it/download/prog/WaveRep_SynthVideoDet/weights_dinov2_G4.ckpt --output .models/waverep-g4.ckpt
```

This assumes the existing research Python dependencies. Weight checksum is checked
at model load. See the upstream license before reuse; no commercial permission is
implied by the repository's general MIT license.

### Subsequent failure report

A newly supplied, user-labeled real video received an AI-like flag (five positive
frames, no padding). An approximate replay at the previous capture resolution also
flagged it. See FALSE-POSITIVE.md. The earlier small-set zero-false-flag
observation is not a general reliability claim; a new false positive is confirmed
against the supplied label. No threshold or label exception was added to hide it.
