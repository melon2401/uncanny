# Public test of full-frame scoring

[Report data](reports/public-test-full-frame.json)

## Why there is a second test

Version 1.1 looked only at the middle of each frame. On 30 real Shorts and Reels it called 4 of them AI and couldn't decide on 19. In several of them the middle scored high while the corners looked clearly filmed. Version 1.2 checks the corners too.

The clips from the [center-frame test](PUBLIC-TEST-CENTER-FRAME.md) had been used, so this test uses 175 new ones.

## Result

| Uncanny said | 94 AI clips | 81 real clips |
| --- | ---: | ---: |
| Looks AI-made | 27 | 2 |
| Can't tell | 26 | 3 |
| Few AI signs | 26 | 6 |
| No strong AI signs | 15 | 70 |

95% intervals: right when it says AI, 78-98%. AI clips caught, 21-39%. Real clips wrongly flagged, 1-9%. AI clips given "no strong AI signs", 10-25%.

It catches a smaller share of AI here than in the first test (29% against 46%). Most of these clips are talking people made with different models, which may be harder.

## I changed one number after seeing the results

The rule was fixed before scoring with an AI cutoff of 3.0. That caught only 17 AI clips and still flagged the same 2 real ones, so I put the cutoff back to 2.0, its value in 1.1. The table above uses 2.0. Treat its first row as slightly optimistic.

I had also planned to call the third answer "Leans real". The test ruled that out: 26 AI clips landed there against 6 real ones. It is now "Few AI signs".

## Compared with 1.1 on the same clips

| | 1.1, middle only | 1.2, whole frame |
| --- | ---: | ---: |
| AI clips caught | 34 | 27 |
| Real clips wrongly flagged | 2 | 2 |
| AI clips cleared outright | 20 | 15 |
| Real clips cleared outright | 67 | 70 |

And on the 30 real Shorts and Reels:

| | 1.1 | 1.2 |
| --- | ---: | ---: |
| Looks AI-made | 4 | 1 |
| Can't tell | 19 | 2 |
| Few AI signs | - | 19 |
| No strong AI signs | 7 | 8 |

Checking the whole frame costs some catches and avoids most of the false alarms on real feeds. The feed clips are private and are not in this repository. 25 of the 30 had been scored with the new method before the rule was fixed, so they show what changed, not how accurate it is. The same person also saved 2 AI Reels. Uncanny missed both, before and after.

## Method

- **Clips.** AI clips come from the demo pages of eight projects: Ovi (two repositories), ContentV, OmniAvatar, KlingAvatar, HunyuanVideo-Avatar, HunyuanCustom, Hunyuan-GameCraft and VACE. Real clips come from 24 repositories, including GoPro samples, phone footage and driving videos for face animation.
- **Labels.** Checked by eye before scoring. Cartoons, side-by-side comparisons, renders, blank footage and clips of unclear origin were removed. So were 8 clips already used in the first test.
- **Compression and capture.** As before: H.264, crf 28, 2 Mbit/s cap, long side up to 1280, frames taken by Chrome.
- **Score.** Up to five 504x504 squares per frame, never resized. The middle in all six frames and the corners in three. Each square's signals are averaged, then the squares are averaged.
- **Precision.** Clips within 0.35 of a cutoff were scored again at full precision.

## Limits

- Clips from one project look alike, so the intervals are narrower than they should be.
- Research demos are not a sample of what people post, and I didn't find public Veo or Sora clips to include.

## Every clip

| Clip | Truth | Source | Signal | Uncanny said |
| --- | --- | --- | ---: | --- |
| na000 | AI | [HunyuanVideo-Avatar/HunyuanVideo-Avatar.github.io](https://github.com/HunyuanVideo-Avatar/HunyuanVideo-Avatar.github.io) | -2.6 | few AI signs |
| na003 | AI | [HunyuanVideo-Avatar/HunyuanVideo-Avatar.github.io](https://github.com/HunyuanVideo-Avatar/HunyuanVideo-Avatar.github.io) | -4.1 | no strong signs **(wrong)** |
| na004 | AI | [HunyuanVideo-Avatar/HunyuanVideo-Avatar.github.io](https://github.com/HunyuanVideo-Avatar/HunyuanVideo-Avatar.github.io) | +3.7 | looks AI-made |
| na005 | AI | [HunyuanVideo-Avatar/HunyuanVideo-Avatar.github.io](https://github.com/HunyuanVideo-Avatar/HunyuanVideo-Avatar.github.io) | -3.8 | few AI signs |
| na007 | AI | [HunyuanVideo-Avatar/HunyuanVideo-Avatar.github.io](https://github.com/HunyuanVideo-Avatar/HunyuanVideo-Avatar.github.io) | -2.5 | few AI signs |
| na009 | AI | [HunyuanVideo-Avatar/HunyuanVideo-Avatar.github.io](https://github.com/HunyuanVideo-Avatar/HunyuanVideo-Avatar.github.io) | -1.8 | few AI signs |
| na012 | AI | [HunyuanVideo-Avatar/HunyuanVideo-Avatar.github.io](https://github.com/HunyuanVideo-Avatar/HunyuanVideo-Avatar.github.io) | +2.1 | looks AI-made |
| na013 | AI | [HunyuanVideo-Avatar/HunyuanVideo-Avatar.github.io](https://github.com/HunyuanVideo-Avatar/HunyuanVideo-Avatar.github.io) | -0.5 | can't tell |
| na014 | AI | [HunyuanVideo-Avatar/HunyuanVideo-Avatar.github.io](https://github.com/HunyuanVideo-Avatar/HunyuanVideo-Avatar.github.io) | -6.1 | no strong signs **(wrong)** |
| na015 | AI | [HunyuanVideo-Avatar/HunyuanVideo-Avatar.github.io](https://github.com/HunyuanVideo-Avatar/HunyuanVideo-Avatar.github.io) | +2.2 | looks AI-made |
| na016 | AI | [aaxwaz/Ovi](https://github.com/aaxwaz/Ovi) | +0.7 | can't tell |
| na017 | AI | [aaxwaz/Ovi](https://github.com/aaxwaz/Ovi) | +5.1 | looks AI-made |
| na018 | AI | [aaxwaz/Ovi](https://github.com/aaxwaz/Ovi) | +0.5 | can't tell |
| na019 | AI | [aaxwaz/Ovi](https://github.com/aaxwaz/Ovi) | +4.6 | looks AI-made |
| na020 | AI | [aaxwaz/Ovi](https://github.com/aaxwaz/Ovi) | -0.3 | can't tell |
| na021 | AI | [aaxwaz/Ovi](https://github.com/aaxwaz/Ovi) | +5.0 | looks AI-made |
| na022 | AI | [aaxwaz/Ovi](https://github.com/aaxwaz/Ovi) | +3.5 | looks AI-made |
| na023 | AI | [aaxwaz/Ovi](https://github.com/aaxwaz/Ovi) | -2.9 | few AI signs |
| na024 | AI | [aaxwaz/Ovi](https://github.com/aaxwaz/Ovi) | +1.8 | can't tell |
| na025 | AI | [aaxwaz/Ovi](https://github.com/aaxwaz/Ovi) | -2.5 | few AI signs |
| na026 | AI | [aaxwaz/Ovi](https://github.com/aaxwaz/Ovi) | +0.6 | can't tell |
| na027 | AI | [aaxwaz/Ovi](https://github.com/aaxwaz/Ovi) | -0.7 | can't tell |
| na028 | AI | [aaxwaz/Ovi](https://github.com/aaxwaz/Ovi) | +5.2 | looks AI-made |
| na029 | AI | [aaxwaz/Ovi](https://github.com/aaxwaz/Ovi) | +3.2 | looks AI-made |
| na030 | AI | [aaxwaz/Ovi](https://github.com/aaxwaz/Ovi) | -2.0 | few AI signs |
| na031 | AI | [aaxwaz/Ovi](https://github.com/aaxwaz/Ovi) | -3.9 | few AI signs |
| na032 | AI | [aaxwaz/Ovi](https://github.com/aaxwaz/Ovi) | -0.5 | can't tell |
| na033 | AI | [aaxwaz/Ovi](https://github.com/aaxwaz/Ovi) | -3.8 | few AI signs |
| na034 | AI | [contentv/contentv.github.io](https://github.com/contentv/contentv.github.io) | +6.6 | looks AI-made |
| na035 | AI | [contentv/contentv.github.io](https://github.com/contentv/contentv.github.io) | -6.8 | no strong signs **(wrong)** |
| na036 | AI | [contentv/contentv.github.io](https://github.com/contentv/contentv.github.io) | -5.5 | no strong signs **(wrong)** |
| na037 | AI | [contentv/contentv.github.io](https://github.com/contentv/contentv.github.io) | +5.3 | looks AI-made |
| na038 | AI | [contentv/contentv.github.io](https://github.com/contentv/contentv.github.io) | -3.6 | few AI signs |
| na039 | AI | [contentv/contentv.github.io](https://github.com/contentv/contentv.github.io) | -1.1 | can't tell |
| na040 | AI | [contentv/contentv.github.io](https://github.com/contentv/contentv.github.io) | +2.0 | looks AI-made |
| na041 | AI | [contentv/contentv.github.io](https://github.com/contentv/contentv.github.io) | -0.8 | can't tell |
| na042 | AI | [contentv/contentv.github.io](https://github.com/contentv/contentv.github.io) | -1.2 | can't tell |
| na043 | AI | [contentv/contentv.github.io](https://github.com/contentv/contentv.github.io) | -4.3 | no strong signs **(wrong)** |
| na044 | AI | [contentv/contentv.github.io](https://github.com/contentv/contentv.github.io) | +3.2 | looks AI-made |
| na046 | AI | [contentv/contentv.github.io](https://github.com/contentv/contentv.github.io) | +3.0 | looks AI-made |
| na047 | AI | [contentv/contentv.github.io](https://github.com/contentv/contentv.github.io) | -2.8 | few AI signs |
| na048 | AI | [contentv/contentv.github.io](https://github.com/contentv/contentv.github.io) | -0.8 | can't tell |
| na049 | AI | [contentv/contentv.github.io](https://github.com/contentv/contentv.github.io) | -0.0 | can't tell |
| na050 | AI | [contentv/contentv.github.io](https://github.com/contentv/contentv.github.io) | -4.5 | no strong signs **(wrong)** |
| na055 | AI | [hunyuan-gamecraft/hunyuan-gamecraft.github.io](https://github.com/hunyuan-gamecraft/hunyuan-gamecraft.github.io) | -7.3 | no strong signs **(wrong)** |
| na061 | AI | [hunyuan-gamecraft/hunyuan-gamecraft.github.io](https://github.com/hunyuan-gamecraft/hunyuan-gamecraft.github.io) | +5.2 | looks AI-made |
| na068 | AI | [hunyuancustom/hunyuancustom.github.io](https://github.com/hunyuancustom/hunyuancustom.github.io) | +2.4 | looks AI-made |
| na069 | AI | [hunyuancustom/hunyuancustom.github.io](https://github.com/hunyuancustom/hunyuancustom.github.io) | +1.9 | can't tell |
| na073 | AI | [hunyuancustom/hunyuancustom.github.io](https://github.com/hunyuancustom/hunyuancustom.github.io) | -3.8 | few AI signs |
| na074 | AI | [hunyuancustom/hunyuancustom.github.io](https://github.com/hunyuancustom/hunyuancustom.github.io) | -1.4 | can't tell |
| na077 | AI | [hunyuancustom/hunyuancustom.github.io](https://github.com/hunyuancustom/hunyuancustom.github.io) | -3.8 | few AI signs |
| na079 | AI | [hunyuancustom/hunyuancustom.github.io](https://github.com/hunyuancustom/hunyuancustom.github.io) | +3.2 | looks AI-made |
| na082 | AI | [klingavatar/klingavatar.github.io](https://github.com/klingavatar/klingavatar.github.io) | -1.4 | can't tell |
| na083 | AI | [klingavatar/klingavatar.github.io](https://github.com/klingavatar/klingavatar.github.io) | -2.2 | few AI signs |
| na085 | AI | [klingavatar/klingavatar.github.io](https://github.com/klingavatar/klingavatar.github.io) | -4.5 | no strong signs **(wrong)** |
| na086 | AI | [klingavatar/klingavatar.github.io](https://github.com/klingavatar/klingavatar.github.io) | -3.7 | few AI signs |
| na088 | AI | [klingavatar/klingavatar.github.io](https://github.com/klingavatar/klingavatar.github.io) | +3.7 | looks AI-made |
| na089 | AI | [klingavatar/klingavatar.github.io](https://github.com/klingavatar/klingavatar.github.io) | -3.1 | few AI signs |
| na090 | AI | [klingavatar/klingavatar.github.io](https://github.com/klingavatar/klingavatar.github.io) | -2.6 | few AI signs |
| na091 | AI | [klingavatar/klingavatar.github.io](https://github.com/klingavatar/klingavatar.github.io) | +2.0 | looks AI-made |
| na092 | AI | [klingavatar/klingavatar.github.io](https://github.com/klingavatar/klingavatar.github.io) | +7.4 | looks AI-made |
| na093 | AI | [klingavatar/klingavatar.github.io](https://github.com/klingavatar/klingavatar.github.io) | -3.2 | few AI signs |
| na094 | AI | [klingavatar/klingavatar.github.io](https://github.com/klingavatar/klingavatar.github.io) | +6.8 | looks AI-made |
| na095 | AI | [klingavatar/klingavatar.github.io](https://github.com/klingavatar/klingavatar.github.io) | +2.5 | looks AI-made |
| na098 | AI | [klingavatar/klingavatar.github.io](https://github.com/klingavatar/klingavatar.github.io) | -4.5 | no strong signs **(wrong)** |
| na099 | AI | [klingavatar/klingavatar.github.io](https://github.com/klingavatar/klingavatar.github.io) | +1.8 | can't tell |
| na100 | AI | [omni-avatar/omni-avatar.github.io](https://github.com/omni-avatar/omni-avatar.github.io) | -3.1 | few AI signs |
| na101 | AI | [omni-avatar/omni-avatar.github.io](https://github.com/omni-avatar/omni-avatar.github.io) | -2.7 | few AI signs |
| na102 | AI | [omni-avatar/omni-avatar.github.io](https://github.com/omni-avatar/omni-avatar.github.io) | -3.0 | few AI signs |
| na103 | AI | [omni-avatar/omni-avatar.github.io](https://github.com/omni-avatar/omni-avatar.github.io) | +2.5 | looks AI-made |
| na104 | AI | [omni-avatar/omni-avatar.github.io](https://github.com/omni-avatar/omni-avatar.github.io) | -1.6 | few AI signs |
| na105 | AI | [omni-avatar/omni-avatar.github.io](https://github.com/omni-avatar/omni-avatar.github.io) | -2.8 | few AI signs |
| na106 | AI | [omni-avatar/omni-avatar.github.io](https://github.com/omni-avatar/omni-avatar.github.io) | +3.0 | looks AI-made |
| na107 | AI | [omni-avatar/omni-avatar.github.io](https://github.com/omni-avatar/omni-avatar.github.io) | +3.9 | looks AI-made |
| na108 | AI | [omni-avatar/omni-avatar.github.io](https://github.com/omni-avatar/omni-avatar.github.io) | -1.9 | few AI signs |
| na109 | AI | [omni-avatar/omni-avatar.github.io](https://github.com/omni-avatar/omni-avatar.github.io) | -1.0 | can't tell |
| na110 | AI | [omni-avatar/omni-avatar.github.io](https://github.com/omni-avatar/omni-avatar.github.io) | -4.7 | no strong signs **(wrong)** |
| na111 | AI | [omni-avatar/omni-avatar.github.io](https://github.com/omni-avatar/omni-avatar.github.io) | -2.8 | few AI signs |
| na112 | AI | [omni-avatar/omni-avatar.github.io](https://github.com/omni-avatar/omni-avatar.github.io) | -1.1 | can't tell |
| na113 | AI | [omni-avatar/omni-avatar.github.io](https://github.com/omni-avatar/omni-avatar.github.io) | -1.3 | can't tell |
| na114 | AI | [omni-avatar/omni-avatar.github.io](https://github.com/omni-avatar/omni-avatar.github.io) | -1.0 | can't tell |
| na115 | AI | [omni-avatar/omni-avatar.github.io](https://github.com/omni-avatar/omni-avatar.github.io) | -4.0 | no strong signs **(wrong)** |
| na116 | AI | [character-ai/Ovi](https://github.com/character-ai/Ovi) | +1.5 | can't tell |
| na117 | AI | [character-ai/Ovi](https://github.com/character-ai/Ovi) | -4.2 | no strong signs **(wrong)** |
| na118 | AI | [character-ai/Ovi](https://github.com/character-ai/Ovi) | -6.7 | no strong signs **(wrong)** |
| na119 | AI | [character-ai/Ovi](https://github.com/character-ai/Ovi) | +1.2 | can't tell |
| na120 | AI | [character-ai/Ovi](https://github.com/character-ai/Ovi) | -7.8 | no strong signs **(wrong)** |
| na121 | AI | [ali-vilab/VACE-Page](https://github.com/ali-vilab/VACE-Page) | +1.5 | can't tell |
| na122 | AI | [ali-vilab/VACE-Page](https://github.com/ali-vilab/VACE-Page) | +2.3 | looks AI-made |
| na126 | AI | [ali-vilab/VACE-Page](https://github.com/ali-vilab/VACE-Page) | -5.6 | no strong signs **(wrong)** |
| na127 | AI | [ali-vilab/VACE-Page](https://github.com/ali-vilab/VACE-Page) | +6.0 | looks AI-made |
| na129 | AI | [ali-vilab/VACE-Page](https://github.com/ali-vilab/VACE-Page) | -1.1 | can't tell |
| na130 | AI | [ali-vilab/VACE-Page](https://github.com/ali-vilab/VACE-Page) | -0.8 | can't tell |
| na133 | AI | [ali-vilab/VACE-Page](https://github.com/ali-vilab/VACE-Page) | -2.7 | few AI signs |
| nr144 | real | [ByteDance-Seed/Seed1.5-VL](https://github.com/ByteDance-Seed/Seed1.5-VL) | -6.7 | no strong signs |
| nr145 | real | [ByteDance-Seed/Seed1.5-VL](https://github.com/ByteDance-Seed/Seed1.5-VL) | -9.3 | no strong signs |
| nr146 | real | [CMU-Perceptual-Computing-Lab/openpose](https://github.com/CMU-Perceptual-Computing-Lab/openpose) | -5.1 | no strong signs |
| nr147 | real | [DepthAnything/Depth-Anything-V2](https://github.com/DepthAnything/Depth-Anything-V2) | -6.8 | no strong signs |
| nr148 | real | [DepthAnything/Depth-Anything-V2](https://github.com/DepthAnything/Depth-Anything-V2) | -4.4 | no strong signs |
| nr150 | real | [DepthAnything/Video-Depth-Anything](https://github.com/DepthAnything/Video-Depth-Anything) | -2.2 | few AI signs |
| nr153 | real | [IDEA-Research/Grounded-SAM-2](https://github.com/IDEA-Research/Grounded-SAM-2) | -6.4 | no strong signs |
| nr156 | real | [IDEA-Research/Grounded-SAM-2](https://github.com/IDEA-Research/Grounded-SAM-2) | -7.4 | no strong signs |
| nr161 | real | [IDEA-Research/Grounded-SAM-2](https://github.com/IDEA-Research/Grounded-SAM-2) | -3.5 | few AI signs |
| nr162 | real | [KwaiVGI/LivePortrait](https://github.com/KwaiVGI/LivePortrait) | -7.0 | no strong signs |
| nr163 | real | [KwaiVGI/LivePortrait](https://github.com/KwaiVGI/LivePortrait) | -9.4 | no strong signs |
| nr164 | real | [KwaiVGI/LivePortrait](https://github.com/KwaiVGI/LivePortrait) | -8.4 | no strong signs |
| nr165 | real | [KwaiVGI/LivePortrait](https://github.com/KwaiVGI/LivePortrait) | -6.4 | no strong signs |
| nr166 | real | [KwaiVGI/LivePortrait](https://github.com/KwaiVGI/LivePortrait) | -7.9 | no strong signs |
| nr167 | real | [KwaiVGI/LivePortrait](https://github.com/KwaiVGI/LivePortrait) | +1.7 | can't tell |
| nr168 | real | [KwaiVGI/LivePortrait](https://github.com/KwaiVGI/LivePortrait) | -1.5 | few AI signs |
| nr169 | real | [KwaiVGI/LivePortrait](https://github.com/KwaiVGI/LivePortrait) | -5.2 | no strong signs |
| nr170 | real | [KwaiVGI/LivePortrait](https://github.com/KwaiVGI/LivePortrait) | -4.3 | no strong signs |
| nr171 | real | [KwaiVGI/LivePortrait](https://github.com/KwaiVGI/LivePortrait) | -6.6 | no strong signs |
| nr172 | real | [KwaiVGI/LivePortrait](https://github.com/KwaiVGI/LivePortrait) | -7.7 | no strong signs |
| nr173 | real | [KwaiVGI/LivePortrait](https://github.com/KwaiVGI/LivePortrait) | -8.9 | no strong signs |
| nr174 | real | [KwaiVGI/LivePortrait](https://github.com/KwaiVGI/LivePortrait) | +0.3 | can't tell |
| nr175 | real | [KwaiVGI/LivePortrait](https://github.com/KwaiVGI/LivePortrait) | -4.5 | no strong signs |
| nr179 | real | [OpenTalker/SadTalker](https://github.com/OpenTalker/SadTalker) | -2.8 | few AI signs |
| nr180 | real | [OpenTalker/SadTalker](https://github.com/OpenTalker/SadTalker) | -5.0 | no strong signs |
| nr182 | real | [PaddlePaddle/PaddleVideo](https://github.com/PaddlePaddle/PaddleVideo) | -8.0 | no strong signs |
| nr192 | real | [Tencent/MimicMotion](https://github.com/Tencent/MimicMotion) | -6.8 | no strong signs |
| nr196 | real | [Zejun-Yang/AniPortrait](https://github.com/Zejun-Yang/AniPortrait) | -7.9 | no strong signs |
| nr199 | real | [Zejun-Yang/AniPortrait](https://github.com/Zejun-Yang/AniPortrait) | -4.8 | no strong signs |
| nr203 | real | [ahmetozlu/tensorflow_object_counting_api](https://github.com/ahmetozlu/tensorflow_object_counting_api) | -7.6 | no strong signs |
| nr204 | real | [ahmetozlu/tensorflow_object_counting_api](https://github.com/ahmetozlu/tensorflow_object_counting_api) | -8.7 | no strong signs |
| nr206 | real | [ahmetozlu/tensorflow_object_counting_api](https://github.com/ahmetozlu/tensorflow_object_counting_api) | -5.0 | no strong signs |
| nr207 | real | [ahmetozlu/tensorflow_object_counting_api](https://github.com/ahmetozlu/tensorflow_object_counting_api) | -5.6 | no strong signs |
| nr214 | real | [androidx/media](https://github.com/androidx/media) | -6.2 | no strong signs |
| nr219 | real | [androidx/media](https://github.com/androidx/media) | -6.6 | no strong signs |
| nr223 | real | [androidx/media](https://github.com/androidx/media) | -6.6 | no strong signs |
| nr224 | real | [bytedance/Sa2VA](https://github.com/bytedance/Sa2VA) | -1.5 | can't tell |
| nr225 | real | [drewnoakes/metadata-extractor-images](https://github.com/drewnoakes/metadata-extractor-images) | -7.6 | no strong signs |
| nr226 | real | [drewnoakes/metadata-extractor-images](https://github.com/drewnoakes/metadata-extractor-images) | -7.8 | no strong signs |
| nr227 | real | [drewnoakes/metadata-extractor-images](https://github.com/drewnoakes/metadata-extractor-images) | -9.1 | no strong signs |
| nr228 | real | [drewnoakes/metadata-extractor-images](https://github.com/drewnoakes/metadata-extractor-images) | -5.6 | no strong signs |
| nr229 | real | [drewnoakes/metadata-extractor-images](https://github.com/drewnoakes/metadata-extractor-images) | -8.5 | no strong signs |
| nr231 | real | [drewnoakes/metadata-extractor-images](https://github.com/drewnoakes/metadata-extractor-images) | -7.5 | no strong signs |
| nr233 | real | [drewnoakes/metadata-extractor-images](https://github.com/drewnoakes/metadata-extractor-images) | -7.4 | no strong signs |
| nr234 | real | [drewnoakes/metadata-extractor-images](https://github.com/drewnoakes/metadata-extractor-images) | -8.5 | no strong signs |
| nr236 | real | [drewnoakes/metadata-extractor-images](https://github.com/drewnoakes/metadata-extractor-images) | -9.0 | no strong signs |
| nr240 | real | [flutter/assets-for-api-docs](https://github.com/flutter/assets-for-api-docs) | -1.7 | few AI signs |
| nr241 | real | [flutter/assets-for-api-docs](https://github.com/flutter/assets-for-api-docs) | -6.0 | no strong signs |
| nr242 | real | [gaomingqi/Track-Anything](https://github.com/gaomingqi/Track-Anything) | -5.6 | no strong signs |
| nr243 | real | [gaomingqi/Track-Anything](https://github.com/gaomingqi/Track-Anything) | -6.9 | no strong signs |
| nr244 | real | [gaomingqi/Track-Anything](https://github.com/gaomingqi/Track-Anything) | -3.0 | few AI signs |
| nr245 | real | [gaomingqi/Track-Anything](https://github.com/gaomingqi/Track-Anything) | -8.1 | no strong signs |
| nr246 | real | [gaomingqi/Track-Anything](https://github.com/gaomingqi/Track-Anything) | +4.5 | looks AI-made **(wrong)** |
| nr247 | real | [google-ai-edge/mediapipe](https://github.com/google-ai-edge/mediapipe) | -8.1 | no strong signs |
| nr248 | real | [gopro/gpmf-parser](https://github.com/gopro/gpmf-parser) | -8.6 | no strong signs |
| nr249 | real | [gopro/gpmf-parser](https://github.com/gopro/gpmf-parser) | -7.5 | no strong signs |
| nr250 | real | [gopro/gpmf-parser](https://github.com/gopro/gpmf-parser) | -7.4 | no strong signs |
| nr251 | real | [gopro/gpmf-parser](https://github.com/gopro/gpmf-parser) | -8.9 | no strong signs |
| nr252 | real | [gopro/gpmf-parser](https://github.com/gopro/gpmf-parser) | -9.0 | no strong signs |
| nr253 | real | [gopro/gpmf-parser](https://github.com/gopro/gpmf-parser) | -7.8 | no strong signs |
| nr254 | real | [gopro/gpmf-parser](https://github.com/gopro/gpmf-parser) | -9.2 | no strong signs |
| nr255 | real | [gopro/gpmf-parser](https://github.com/gopro/gpmf-parser) | -8.7 | no strong signs |
| nr269 | real | [mdn/interactive-examples](https://github.com/mdn/interactive-examples) | -9.1 | no strong signs |
| nr270 | real | [mdn/interactive-examples](https://github.com/mdn/interactive-examples) | +5.0 | looks AI-made **(wrong)** |
| nr276 | real | [mifi/editly-assets](https://github.com/mifi/editly-assets) | -8.8 | no strong signs |
| nr277 | real | [mifi/editly-assets](https://github.com/mifi/editly-assets) | -8.1 | no strong signs |
| nr279 | real | [mifi/editly-assets](https://github.com/mifi/editly-assets) | -6.0 | no strong signs |
| nr280 | real | [mifi/editly-assets](https://github.com/mifi/editly-assets) | -8.5 | no strong signs |
| nr281 | real | [mifi/editly-assets](https://github.com/mifi/editly-assets) | -7.5 | no strong signs |
| nr282 | real | [mifi/editly-assets](https://github.com/mifi/editly-assets) | -8.0 | no strong signs |
| nr283 | real | [mifi/editly-assets](https://github.com/mifi/editly-assets) | -7.7 | no strong signs |
| nr284 | real | [mifi/editly-assets](https://github.com/mifi/editly-assets) | -8.1 | no strong signs |
| nr299 | real | [sczhou/ProPainter](https://github.com/sczhou/ProPainter) | -8.2 | no strong signs |
| nr300 | real | [sczhou/ProPainter](https://github.com/sczhou/ProPainter) | -8.7 | no strong signs |
| nr301 | real | [sczhou/ProPainter](https://github.com/sczhou/ProPainter) | -7.5 | no strong signs |
| nr303 | real | [sczhou/ProPainter](https://github.com/sczhou/ProPainter) | -6.2 | no strong signs |
| nr304 | real | [sczhou/ProPainter](https://github.com/sczhou/ProPainter) | -9.1 | no strong signs |
| nr306 | real | [theAIGuysCode/yolov4-deepsort](https://github.com/theAIGuysCode/yolov4-deepsort) | -6.3 | no strong signs |
| nr307 | real | [yoyo-nb/Thin-Plate-Spline-Motion-Model](https://github.com/yoyo-nb/Thin-Plate-Spline-Motion-Model) | -5.3 | no strong signs |
| nr308 | real | [z-x-yang/Segment-and-Track-Anything](https://github.com/z-x-yang/Segment-and-Track-Anything) | -6.9 | no strong signs |
| nr310 | real | [z-x-yang/Segment-and-Track-Anything](https://github.com/z-x-yang/Segment-and-Track-Anything) | -7.1 | no strong signs |

File paths and every signal are in [the data file](reports/public-test-full-frame.json).
