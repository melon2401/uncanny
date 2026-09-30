# Public test of center-frame scoring

[Report data](reports/public-test-center-frame.json)

## Result

| Uncanny said | 65 AI clips | 45 real clips |
| --- | ---: | ---: |
| Looks AI-made | 30 | 0 |
| Can't tell | 27 | 5 |
| No strong AI signs | 8 | 40 |

95% intervals: right when it says AI, 89-100%. AI clips caught, 35-58%. Real clips wrongly flagged, 0-8%.

## Method

- **Clips.** AI clips are samples published by the makers of eight generators. Real clips are camera footage from the demo folders of 12 video research projects. Development and test clips come from different projects.
- **Labels.** Checked by eye before anything was scored. 15 clips were removed: blank or title-card footage, and clips whose origin was unclear. One "real" clip turned out to be from Sora.
- **Compression.** Every clip was re-encoded to imitate a social app: H.264, crf 28, 2 Mbit/s cap, long side up to 1280.
- **Capture.** Frames were taken in Chrome with the extension's own code.
- **Rule.** Mean of six signals. Above 2.0 is AI, below -4.0 is no strong signs. Set on development clips to keep both average error rates at or below 5%.

## This was the second run

The first run used frames extracted with OpenCV and cutoffs of 1.0 and -3.5. It gave 34 AI clips caught, 1 real clip wrongly flagged and 9 missed. Chrome decodes colours slightly differently, which lowers the signals, so I reset the cutoffs on development clips captured by Chrome and ran the test again. The test clips were not used to choose either rule, but they had been seen once.

The browser model was compared with the original on 14 frames (largest difference 0.17). The scores below come from the original weights.

## Limits

- Each source has only a few clips, so results per generator are rough.
- Research demos are not a sample of what people post.
- A separate check of 41 real stock clips, with the first run's looser cutoff, wrongly flagged 10. Shrinking those frames before scoring made it 17, which is why the extension no longer resizes.

## Every clip

| Clip | Truth | Source | Signal | Uncanny said |
| --- | --- | --- | ---: | --- |
| ta072 | AI | [lumiere](https://github.com/lumiere-video/lumiere-video.github.io) | +1.1 | can't tell |
| ta073 | AI | [lumiere](https://github.com/lumiere-video/lumiere-video.github.io) | +1.1 | can't tell |
| ta074 | AI | [lumiere](https://github.com/lumiere-video/lumiere-video.github.io) | -7.4 | no strong signs **(wrong)** |
| ta075 | AI | [lumiere](https://github.com/lumiere-video/lumiere-video.github.io) | +5.2 | looks AI-made |
| ta076 | AI | [lumiere](https://github.com/lumiere-video/lumiere-video.github.io) | -7.2 | no strong signs **(wrong)** |
| ta077 | AI | [lumiere](https://github.com/lumiere-video/lumiere-video.github.io) | +3.7 | looks AI-made |
| ta078 | AI | [lumiere](https://github.com/lumiere-video/lumiere-video.github.io) | +6.0 | looks AI-made |
| ta079 | AI | [lumiere](https://github.com/lumiere-video/lumiere-video.github.io) | -2.2 | can't tell |
| ta080 | AI | [lumiere](https://github.com/lumiere-video/lumiere-video.github.io) | +6.2 | looks AI-made |
| ta081 | AI | [lumiere](https://github.com/lumiere-video/lumiere-video.github.io) | -0.6 | can't tell |
| ta082 | AI | [lumiere](https://github.com/lumiere-video/lumiere-video.github.io) | -8.2 | no strong signs **(wrong)** |
| ta083 | AI | [lumiere](https://github.com/lumiere-video/lumiere-video.github.io) | -2.3 | can't tell |
| ta084 | AI | [lumiere](https://github.com/lumiere-video/lumiere-video.github.io) | +0.1 | can't tell |
| ta085 | AI | [lumiere](https://github.com/lumiere-video/lumiere-video.github.io) | -5.2 | no strong signs **(wrong)** |
| ta086 | AI | [pyramid-flow](https://github.com/pyramid-flow/pyramid-flow.github.io) | +4.7 | looks AI-made |
| ta087 | AI | [pyramid-flow](https://github.com/pyramid-flow/pyramid-flow.github.io) | +3.3 | looks AI-made |
| ta088 | AI | [pyramid-flow](https://github.com/pyramid-flow/pyramid-flow.github.io) | +4.2 | looks AI-made |
| ta089 | AI | [pyramid-flow](https://github.com/pyramid-flow/pyramid-flow.github.io) | +1.2 | can't tell |
| ta090 | AI | [pyramid-flow](https://github.com/pyramid-flow/pyramid-flow.github.io) | -1.8 | can't tell |
| ta091 | AI | [pyramid-flow](https://github.com/pyramid-flow/pyramid-flow.github.io) | +9.2 | looks AI-made |
| ta092 | AI | [pyramid-flow](https://github.com/pyramid-flow/pyramid-flow.github.io) | -3.5 | can't tell |
| ta093 | AI | [pyramid-flow](https://github.com/pyramid-flow/pyramid-flow.github.io) | +3.3 | looks AI-made |
| ta094 | AI | [pyramid-flow](https://github.com/pyramid-flow/pyramid-flow.github.io) | +7.4 | looks AI-made |
| ta095 | AI | [pyramid-flow](https://github.com/pyramid-flow/pyramid-flow.github.io) | +2.1 | looks AI-made |
| ta096 | AI | [pyramid-flow](https://github.com/pyramid-flow/pyramid-flow.github.io) | +1.6 | can't tell |
| ta097 | AI | [pyramid-flow](https://github.com/pyramid-flow/pyramid-flow.github.io) | -0.0 | can't tell |
| ta098 | AI | [wan2.1](https://github.com/self-forcing/self-forcing.github.io) | +6.4 | looks AI-made |
| ta099 | AI | [wan2.1](https://github.com/self-forcing/self-forcing.github.io) | -4.1 | no strong signs **(wrong)** |
| ta100 | AI | [wan2.1](https://github.com/self-forcing/self-forcing.github.io) | +5.9 | looks AI-made |
| ta101 | AI | [skyreels2](https://github.com/self-forcing/self-forcing.github.io) | -1.2 | can't tell |
| ta102 | AI | [skyreels2](https://github.com/self-forcing/self-forcing.github.io) | +7.0 | looks AI-made |
| ta103 | AI | [skyreels2](https://github.com/self-forcing/self-forcing.github.io) | +9.1 | looks AI-made |
| ta104 | AI | [self-forcing](https://github.com/self-forcing/self-forcing.github.io) | -0.0 | can't tell |
| ta105 | AI | [self-forcing](https://github.com/self-forcing/self-forcing.github.io) | +5.2 | looks AI-made |
| ta106 | AI | [self-forcing](https://github.com/self-forcing/self-forcing.github.io) | +5.0 | looks AI-made |
| ta107 | AI | [self-forcing](https://github.com/self-forcing/self-forcing.github.io) | +8.0 | looks AI-made |
| ta108 | AI | [self-forcing](https://github.com/self-forcing/self-forcing.github.io) | -1.0 | can't tell |
| ta109 | AI | [self-forcing](https://github.com/self-forcing/self-forcing.github.io) | -0.6 | can't tell |
| ta110 | AI | [self-forcing](https://github.com/self-forcing/self-forcing.github.io) | +5.2 | looks AI-made |
| ta111 | AI | [self-forcing](https://github.com/self-forcing/self-forcing.github.io) | +5.5 | looks AI-made |
| ta112 | AI | [self-forcing](https://github.com/self-forcing/self-forcing.github.io) | -2.7 | can't tell |
| ta113 | AI | [self-forcing](https://github.com/self-forcing/self-forcing.github.io) | -3.9 | can't tell |
| ta114 | AI | [self-forcing](https://github.com/self-forcing/self-forcing.github.io) | +5.0 | looks AI-made |
| ta115 | AI | [self-forcing](https://github.com/self-forcing/self-forcing.github.io) | -1.8 | can't tell |
| ta116 | AI | [kandinsky5](https://github.com/kandinskylab/kandinsky-5) | -6.2 | no strong signs **(wrong)** |
| ta117 | AI | [kandinsky5](https://github.com/kandinskylab/kandinsky-5) | -3.5 | can't tell |
| ta118 | AI | [kandinsky5](https://github.com/kandinskylab/kandinsky-5) | +4.4 | looks AI-made |
| ta119 | AI | [kandinsky5](https://github.com/kandinskylab/kandinsky-5) | -5.7 | no strong signs **(wrong)** |
| ta120 | AI | [kandinsky5](https://github.com/kandinskylab/kandinsky-5) | -2.5 | can't tell |
| ta121 | AI | [kandinsky5](https://github.com/kandinskylab/kandinsky-5) | +0.1 | can't tell |
| ta122 | AI | [kandinsky5](https://github.com/kandinskylab/kandinsky-5) | +0.7 | can't tell |
| ta123 | AI | [kandinsky5](https://github.com/kandinskylab/kandinsky-5) | -2.1 | can't tell |
| ta124 | AI | [kandinsky5](https://github.com/kandinskylab/kandinsky-5) | -1.1 | can't tell |
| ta125 | AI | [kandinsky5](https://github.com/kandinskylab/kandinsky-5) | +2.8 | looks AI-made |
| ta126 | AI | [kandinsky5](https://github.com/kandinskylab/kandinsky-5) | +4.9 | looks AI-made |
| ta127 | AI | [kandinsky5](https://github.com/kandinskylab/kandinsky-5) | +0.0 | can't tell |
| ta128 | AI | [cogvideox](https://github.com/zai-org/CogVideo) | +4.3 | looks AI-made |
| ta129 | AI | [cogvideox](https://github.com/zai-org/CogVideo) | +3.4 | looks AI-made |
| ta130 | AI | [cogvideox](https://github.com/zai-org/CogVideo) | +7.1 | looks AI-made |
| ta131 | AI | [cogvideox](https://github.com/zai-org/CogVideo) | -6.5 | no strong signs **(wrong)** |
| ta132 | AI | [infinitystar](https://github.com/FoundationVision/InfinityStar) | +0.9 | can't tell |
| ta133 | AI | [infinitystar](https://github.com/FoundationVision/InfinityStar) | +4.2 | looks AI-made |
| ta134 | AI | [infinitystar](https://github.com/FoundationVision/InfinityStar) | +2.3 | looks AI-made |
| ta135 | AI | [infinitystar](https://github.com/FoundationVision/InfinityStar) | -0.1 | can't tell |
| ta136 | AI | [infinitystar](https://github.com/FoundationVision/InfinityStar) | +3.5 | looks AI-made |
| tr189 | real | [DAMO-NLP-SG/Video-LLaMA](https://github.com/DAMO-NLP-SG/Video-LLaMA) | -2.6 | can't tell |
| tr190 | real | [DAMO-NLP-SG/Video-LLaMA](https://github.com/DAMO-NLP-SG/Video-LLaMA) | -7.9 | no strong signs |
| tr191 | real | [DAMO-NLP-SG/Video-LLaMA](https://github.com/DAMO-NLP-SG/Video-LLaMA) | -6.8 | no strong signs |
| tr192 | real | [DAMO-NLP-SG/Video-LLaMA](https://github.com/DAMO-NLP-SG/Video-LLaMA) | -9.6 | no strong signs |
| tr193 | real | [DAMO-NLP-SG/Video-LLaMA](https://github.com/DAMO-NLP-SG/Video-LLaMA) | -5.7 | no strong signs |
| tr194 | real | [DAMO-NLP-SG/Video-LLaMA](https://github.com/DAMO-NLP-SG/Video-LLaMA) | -5.4 | no strong signs |
| tr196 | real | [DAMO-NLP-SG/VideoLLaMA3](https://github.com/DAMO-NLP-SG/VideoLLaMA3) | -8.9 | no strong signs |
| tr197 | real | [DAMO-NLP-SG/VideoLLaMA3](https://github.com/DAMO-NLP-SG/VideoLLaMA3) | -7.6 | no strong signs |
| tr198 | real | [DAMO-NLP-SG/VideoLLaMA3](https://github.com/DAMO-NLP-SG/VideoLLaMA3) | -6.6 | no strong signs |
| tr201 | real | [OpenGVLab/Ask-Anything](https://github.com/OpenGVLab/Ask-Anything) | -8.5 | no strong signs |
| tr202 | real | [OpenGVLab/Ask-Anything](https://github.com/OpenGVLab/Ask-Anything) | -8.2 | no strong signs |
| tr203 | real | [OpenGVLab/Ask-Anything](https://github.com/OpenGVLab/Ask-Anything) | -9.3 | no strong signs |
| tr204 | real | [OpenGVLab/Ask-Anything](https://github.com/OpenGVLab/Ask-Anything) | -6.0 | no strong signs |
| tr205 | real | [OpenGVLab/Ask-Anything](https://github.com/OpenGVLab/Ask-Anything) | -8.5 | no strong signs |
| tr206 | real | [PKU-YuanGroup/Video-LLaVA](https://github.com/PKU-YuanGroup/Video-LLaVA) | -9.4 | no strong signs |
| tr207 | real | [PKU-YuanGroup/Video-LLaVA](https://github.com/PKU-YuanGroup/Video-LLaVA) | -7.3 | no strong signs |
| tr208 | real | [PKU-YuanGroup/Video-LLaVA](https://github.com/PKU-YuanGroup/Video-LLaVA) | -6.5 | no strong signs |
| tr210 | real | [PKU-YuanGroup/Video-LLaVA](https://github.com/PKU-YuanGroup/Video-LLaVA) | -5.3 | no strong signs |
| tr211 | real | [PKU-YuanGroup/Video-LLaVA](https://github.com/PKU-YuanGroup/Video-LLaVA) | -3.2 | can't tell |
| tr213 | real | [QwenLM/Qwen3-VL](https://github.com/QwenLM/Qwen3-VL) | -4.5 | no strong signs |
| tr214 | real | [QwenLM/Qwen3-VL](https://github.com/QwenLM/Qwen3-VL) | -6.1 | no strong signs |
| tr215 | real | [dmlc/decord](https://github.com/dmlc/decord) | -7.6 | no strong signs |
| tr216 | real | [dmlc/decord](https://github.com/dmlc/decord) | -4.3 | no strong signs |
| tr217 | real | [dmlc/decord](https://github.com/dmlc/decord) | -8.1 | no strong signs |
| tr218 | real | [facebookresearch/co-tracker](https://github.com/facebookresearch/co-tracker) | -6.3 | no strong signs |
| tr219 | real | [facebookresearch/co-tracker](https://github.com/facebookresearch/co-tracker) | -8.0 | no strong signs |
| tr220 | real | [facebookresearch/co-tracker](https://github.com/facebookresearch/co-tracker) | -9.0 | no strong signs |
| tr221 | real | [facebookresearch/co-tracker](https://github.com/facebookresearch/co-tracker) | -7.0 | no strong signs |
| tr222 | real | [facebookresearch/co-tracker](https://github.com/facebookresearch/co-tracker) | -8.9 | no strong signs |
| tr223 | real | [facebookresearch/co-tracker](https://github.com/facebookresearch/co-tracker) | -8.6 | no strong signs |
| tr224 | real | [facebookresearch/co-tracker](https://github.com/facebookresearch/co-tracker) | -8.9 | no strong signs |
| tr225 | real | [facebookresearch/co-tracker](https://github.com/facebookresearch/co-tracker) | -9.6 | no strong signs |
| tr226 | real | [facebookresearch/sam2](https://github.com/facebookresearch/sam2) | -7.6 | no strong signs |
| tr227 | real | [facebookresearch/sam2](https://github.com/facebookresearch/sam2) | -5.4 | no strong signs |
| tr228 | real | [facebookresearch/sam2](https://github.com/facebookresearch/sam2) | -2.8 | can't tell |
| tr229 | real | [facebookresearch/sam2](https://github.com/facebookresearch/sam2) | +1.0 | can't tell |
| tr230 | real | [facebookresearch/sam2](https://github.com/facebookresearch/sam2) | -6.1 | no strong signs |
| tr231 | real | [facebookresearch/sam2](https://github.com/facebookresearch/sam2) | -7.8 | no strong signs |
| tr232 | real | [facebookresearch/sam2](https://github.com/facebookresearch/sam2) | -9.8 | no strong signs |
| tr235 | real | [facebookresearch/vggt](https://github.com/facebookresearch/vggt) | -4.5 | no strong signs |
| tr237 | real | [facebookresearch/vggt](https://github.com/facebookresearch/vggt) | -8.1 | no strong signs |
| tr238 | real | [facebookresearch/vggt](https://github.com/facebookresearch/vggt) | -2.5 | can't tell |
| tr239 | real | [ifzhang/ByteTrack](https://github.com/ifzhang/ByteTrack) | -9.6 | no strong signs |
| tr240 | real | [hkchengrex/Cutie](https://github.com/hkchengrex/Cutie) | -7.0 | no strong signs |
| tr241 | real | [rese1f/MovieChat](https://github.com/rese1f/MovieChat) | -4.1 | no strong signs |

File paths and all six signals per clip are in [the data file](reports/public-test-center-frame.json).
