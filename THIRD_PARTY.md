# Research and dependencies

- [WaveRep](https://github.com/grip-unina/WaveRep-SyntheticVideoDetection), Corvi et al.,
  “Seeing What Matters: Generalizable AI-generated Video Detection with Forensic-Oriented
  Augmentation.” Main G4 checkpoint and original preprocessing. Research/nonprofit
  license: detector/licenses/WaveRep.txt. Original source revision and weight checksums
  are documented in docs/WAVEREP-2026-11-16.md. Weights are downloaded separately.
- [STALL](https://github.com/OmerBenHayun/STALL), Ben Hayun et al., spatial-temporal
  reference scoring, adapted in detector/stall_score.py. CC BY-NC 4.0:
  detector/licenses/STALL.txt. Calibration downloaded separately.
- [DINOv3](https://github.com/facebookresearch/dinov3), Meta, optional research
  backbone. Official approved Hugging Face weights; Meta's DINOv3 license applies.
- [DeepAction v1](https://huggingface.co/datasets/faridlab/deepaction_v1), Matyas
  Bohacek and Hany Farid, “Human Action CLIPS: Detecting AI-generated Human Motion”
  (2024). Used in the frozen-feature training pilot. AI footage: CC BY 4.0;
  real footage: Pexels License. Dataset files are downloaded separately, kept
  local and excluded from releases. See docs/TRAINING-PILOT.md for the pinned
  revision, selection and evaluation protocol.
- [timm](https://github.com/huggingface/pytorch-image-models), PyTorch, torchvision,
  NumPy and Pillow provide the inference/runtime components under their respective
  licenses. Installed separately, not vendored in the release.
- Legacy detector comparisons retain attribution in detector/EVALUATION.md.

The Uncanny author did not train the above foundation models. The application
integrates pretrained models, evaluates behavior and presents local evidence.
The training pilot fits a separate logistic-regression classifier on frozen
DINOv3 features; it does not fine-tune the foundation model.

## Shipped in the extension

- **WaveRep G4** (`apps/extension/model/`): GRIP-UNINA, University of Naples Federico II. Modified: converted to ONNX and quantized. Non-profit and informational use only; see `LICENSE-WaveRep.txt` beside the model.
- **ONNX Runtime Web 1.31.1** (`apps/extension/runtime/`): Microsoft, MIT.
- **Quiz images** (`site/img/`): single frames from the public demo material of SAM 2, Pyramid Flow, InfinityStar, Self Forcing and CogVideoX, shown to discuss the test. Sources are listed in the test report.
- The AI-made frames behind the website's first screen come from [Rapidata](https://huggingface.co/Rapidata)'s
  text-to-video preference sets, Apache 2.0. Frames were cropped and recompressed.
