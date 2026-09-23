# Changelog

## 1.4.1 (2026-12-26)

- Her eyes follow the mouse with no delay, on the website and in the extension.
- The website has one scan line instead of two. The background stays still, and the page no longer drops frames as the mouse moves, in Safari too.

## 1.4.0 (2026-12-26)

- Real videos now get a clear answer: "Looks real". It replaces "Few AI signs" and "No strong AI signs". Real Shorts got one of those two 113 times out of 120. Neither sounded like a yes. AI clips got them too, 35 of 90 times, and the details say so.
- The scan colours are back. Blue is AI, orange is real, half and half is can't tell. They replace the red, green and yellow rings.

## 1.3.1 (2026-12-26)

- Catches more AI. The red cutoff was stricter than it needed to be, so it went from 2 to 1. On 210 clips it had never been scored on, AI marked red went from 26 to 34 of 90, and real YouTube Shorts wrongly marked red stayed at 0 of 120.
- Tested on real YouTube Shorts for the first time: 113 of 120 get green.
- Wrote and tested a detector for how single patches of a video move. The gain wasn't clear, so it isn't included.

## 1.3.0 (2026-12-25)

- The ring around the button is now the answer: red for AI, green for few or no AI signs, yellow for can't tell. Only red shows words. Hover for the rest.
- The button and its details follow the page's light or dark theme.
- New settings page to switch the button off on YouTube, Instagram or TikTok, or add other sites.
- A site's own AI label is now a note. It can turn green into yellow but never makes the answer AI.
- Tested adding motion signals to the detector. The gain wasn't clear, so the model is unchanged.

## 1.2.1 (2026-12-25)

- Videos under 600 pixels on the short side are no longer cleared. They get "can't tell" and advice to raise the quality.
- Tested on 12 current generators, including Veo 3 and Kling 3: 76 of 101 AI clips caught and 0 of 100 real clips flagged on original files, 4 of 101 caught on messenger copies.
- Tried retraining the detector. It did worse on outside data, so the model is unchanged.

## 1.2.0 (2026-12-25)

- Checks the corners of the frame as well as the middle. On 30 real Shorts and Reels, wrong "AI" answers went from 4 to 1 and "can't tell" from 19 to 2.
- New answer, "Few AI signs", for videos that used to come back as "can't tell".
- Shows the label when YouTube, Instagram or TikTok already marks a video as AI.
- Tested on 175 new public clips. It catches fewer AI clips than 1.1 did on the same set (27 against 34).

## 1.1.0 (2026-12-25)

- Replaced the side panel with a small button beside the video. It shows the answer in a few words and opens for details.
- The model loads once and is shared by every tab.

## 1.0.0 (2026-12-24)

- The detector runs inside Chrome. No Python, Terminal or separate download.
- Works on any page with a video, and on video files.
- New cutoffs with a "can't tell" answer, tested on 110 public clips.
- Frames are no longer shrunk before checking.
- New panel and website. The doll follows the scan and ends as the verdict.
- Removed the experimental motion check from the extension.

## Unreleased research — 2026-11-24

- Completed combined WaveRep/DINOv3 training and all 23 saved-export checks.
- Rejected the candidate: fewer false flags but substantially worse AI detection
  on saved social videos. Published aggregate results without private media.
- Added resumable social-data training with provenance, resolution matching,
  artifact verification and independent-creator count checks. Dataset access is
  still required; no automatic model deployment.
- 68 Python checks pass, including orchestration and feature-normalization tests.

## Unreleased research — 2026-11-17

- Trained a frozen-DINOv3 classifier with a pinned, checksum-verified DeepAction subset.
- Completed independent public test comparison and all 23 saved-export regressions.
- Rejected the candidate for deployment: fewer public false alarms but more AI misses.
- Published aggregate results and reproducibility metadata; private media/weights remain local.
- Prepared creator-separated SLOP metadata selection, pending the user's access approval.

## 0.4.1 — 2026-11-16

- Replaced the floating toolbar popup with a native docked Chrome side panel.
- Responsive panel layout and fresh active-tab selection before capture.
- Chrome 116+ required; added sidePanel permission.
- Layout verified at 300/340/440px; native toolbar action covered by automated test.


## 0.4.0-beta.1 — 2026-11-16

First packaged experimental portfolio release for macOS + unpacked Chrome.

- Main WaveRep G4 visual analysis with local GPU inference and disagreement abstention.
- Optional DINOv3/STALL motion research with 32-frame capture and disclosed 16-frame selection.
- One launcher, readiness checks, offline recovery and optional private sample export.
- Polished compact dark/orange/blue popup, results above advanced controls, compact result mascot.
- Model setup helper, privacy documentation, measured development results and license notices.
- 60 automated tests plus live model/endpoint checks. Not a validated production detector.

Not included: Chrome Web Store publication, phone app, audio detection, cloud service,
validated general accuracy, commercial rights to restricted models, bundled model weights.
