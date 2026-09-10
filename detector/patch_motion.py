"""How single patches of a video move, read through Meta's V-JEPA 2.1 ViT-B video model.

Not used by the extension: docs/PATCH-MOTION.md says why. The idea, keeping each patch's motion instead of
averaging patches first, is from "Rethinking the Readout" (V-PVP). This is my own code, with two signals added
(`jolt` and `unity`), and none of theirs. The model weights are Meta's (MIT licence), from a copy in safetensors form:
https://huggingface.co/mnmly/vjepa2.1-vit-base-384

    python detector/patch_motion.py model.safetensors clip.mp4      # needs torch, safetensors, opencv-python, numpy
"""
import json
import sys

import cv2
import numpy as np
import torch
import torch.nn.functional as F
from torch import nn

MEAN = torch.tensor([0.485, 0.456, 0.406]).view(3, 1, 1, 1)
STD = torch.tensor([0.229, 0.224, 0.225]).view(3, 1, 1, 1)


def read(path, count=16, rate=8, start=0.3, size=224):
    """Evenly spaced frames. Picking by clock time would make 30 fps clips step unevenly and 24 fps ones not."""
    clip = cv2.VideoCapture(path)
    fps = clip.get(cv2.CAP_PROP_FPS)
    fps = fps if 5 < fps < 121 else 30
    step = max(1, round(fps / rate))
    first = max(0, min(int(start * fps), int(clip.get(cv2.CAP_PROP_FRAME_COUNT)) - (count - 1) * step - 1))
    frames, at = [], 0
    while len(frames) < count and clip.grab():
        if at >= first and (at - first) % step == 0:
            ok, frame = clip.retrieve()
            if not ok:
                break
            height, width = frame.shape[:2]
            side = min(height, width)
            top, left = (height - side) // 2, (width - side) // 2
            how = cv2.INTER_AREA if side > size else cv2.INTER_LINEAR
            frames.append(cv2.cvtColor(cv2.resize(frame[top:top + side, left:left + side], (size, size), interpolation=how), cv2.COLOR_BGR2RGB))
        at += 1
    return frames


class Block(nn.Module):
    def __init__(self, width, heads):
        super().__init__()
        self.heads = heads
        self.norm1, self.norm2 = nn.LayerNorm(width, eps=1e-6), nn.LayerNorm(width, eps=1e-6)
        self.attn = nn.ModuleDict({'qkv': nn.Linear(width, 3 * width), 'proj': nn.Linear(width, width)})
        self.mlp = nn.ModuleDict({'fc1': nn.Linear(width, 4 * width), 'fc2': nn.Linear(4 * width, width)})

    def forward(self, x, cos, sin):
        batch, tokens, width = x.shape
        q, k, v = self.attn['qkv'](self.norm1(x)).view(batch, tokens, 3, self.heads, -1).permute(2, 0, 3, 1, 4)
        q, k = (t * cos + torch.stack((-t[..., 1::2], t[..., ::2]), -1).flatten(-2) * sin for t in (q, k))
        seen = F.scaled_dot_product_attention(q, k, v).transpose(1, 2).reshape(batch, tokens, width)
        x = x + self.attn['proj'](seen)
        return x + self.mlp['fc2'](F.gelu(self.mlp['fc1'](self.norm2(x))))


class VideoModel(nn.Module):
    """16 frames in, 8 moments x 196 patches x 768 numbers out."""

    def __init__(self, width=768, depth=12, heads=12):
        super().__init__()
        self.patch_embed = nn.ModuleDict({'proj': nn.Conv3d(3, width, (2, 16, 16), (2, 16, 16))})
        self.blocks = nn.ModuleList(Block(width, heads) for _ in range(depth))
        self.norms_block = nn.ModuleList(nn.LayerNorm(width, eps=1e-6) for _ in range(4))
        self.video_mod_embed = nn.Parameter(torch.zeros(1, 1, width))

    @staticmethod
    def positions(moments, rows, columns):
        t, h, w = torch.meshgrid(torch.arange(moments), torch.arange(rows), torch.arange(columns), indexing='ij')
        speed = 10000 ** (-torch.arange(10) / 10)
        axes = [t.flatten().float(), h.flatten() * 15 / (rows - 1), w.flatten() * 15 / (columns - 1)]
        angle = torch.cat([(a[:, None] * speed).repeat_interleave(2, 1) for a in axes] + [torch.zeros(t.numel(), 4)], 1)
        return angle.cos(), angle.sin()

    def forward(self, x):
        batch, _, frames, height, width = x.shape
        shape = frames // 2, height // 16, width // 16
        x = self.patch_embed['proj'](x).flatten(2).transpose(1, 2) + self.video_mod_embed
        cos, sin = self.positions(*shape)
        for block in self.blocks:
            x = block(x, cos, sin)
        return self.norms_block[-1](x).view(batch, shape[0], shape[1] * shape[2], -1)


def load(path):
    from safetensors.torch import load_file
    model = VideoModel()
    model.load_state_dict({k: v for k, v in load_file(path).items() if not k.startswith(('patch_embed_img', 'img_mod'))})
    return model.eval()


def signals(tokens):
    """Moments x patches x numbers -> what the patches do over time."""
    move = tokens[1:] - tokens[:-1]
    jump = move[1:] - move[:-1]
    size = move.abs().mean((0, 1))
    shared = move @ move.transpose(1, 2)
    unity = shared.square().sum((1, 2)).sqrt() / shared.diagonal(dim1=1, dim2=2).sum(1).clamp_min(1e-6)
    return {
        'averaged': (move.mean(1).abs().mean(0) + 1e-3).log(),            # the usual way, kept for comparison
        'profile': (size + 1e-3).log(),                                   # how far patches move, sizes first, then average
        'jolt': ((jump.abs().mean((0, 1)) + 1e-3) / (size + 1e-3)).log(),  # how uneven that motion is
        'unity': torch.stack([unity.mean(), unity.std()]),                # near 1 when all patches move as one block
    }


def measure(model, frames):
    if len(frames) < 12:
        return None
    frames = (frames + [frames[-1]] * 16)[:16]
    x = (torch.from_numpy(np.stack(frames)).permute(3, 0, 1, 2).float() / 255 - MEAN) / STD
    with torch.inference_mode():
        return signals(model(x[None])[0].float())


if __name__ == '__main__':
    model = load(sys.argv[1])
    for path in sys.argv[2:]:
        found = measure(model, read(path))
        print(json.dumps({'clip': path, **({k: [round(float(x), 4) for x in v[:8]] for k, v in found.items()} if found else {'error': 'too short'})}))
