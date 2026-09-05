"""Motion and noise measurements for one clip, tested as a second opinion beside WaveRep.

Not used by the extension: docs/MOTION-FUSION.md says why. The ideas come from published detectors
(second-order change: D3; path curvature: ReStraV; over-regular motion: MTOR; rough or incoherent
motion: SPLIT). The code is my own. Every clip is read at the same rate and size, so neither can
give the answer away.

    python detector/motion_signals.py clip.mp4      # needs opencv-python and numpy
"""
import json
import sys

import cv2
import numpy as np

NAMES = [
    'change', 'change_spread', 'second_change', 'second_ratio', 'change_jumps',
    'tracked', 'cam_speed', 'cam_accel', 'cam_jerk', 'cam_turn', 'cam_turn_change', 'cam_zoom', 'cam_zoom_change',
    'accel_ratio', 'jerk_ratio', 'cam_memory', 'cam_flips', 'inliers', 'inliers_spread', 'misfit', 'misfit_spread',
    'flow', 'flow_accel', 'flow_ratio', 'flow_rough', 'flow_fast', 'still_area',
    'noise', 'flat_noise', 'flat_noise_carry', 'noise_carry', 'noise_flicker',
    'spectrum_1', 'spectrum_2', 'spectrum_3', 'spectrum_4', 'spectrum_5', 'spectrum_flicker',
    'curve', 'curve_spread', 'step_spread', 'step',
]


def read(path, fps=10, seconds=3.2, long_side=320):
    clip = cv2.VideoCapture(path)
    rate = clip.get(cv2.CAP_PROP_FPS)
    rate = rate if 5 < rate < 121 else 30
    start = max(0, min(0.3, clip.get(cv2.CAP_PROP_FRAME_COUNT) / rate - seconds))
    wanted = [int(round((start + i / fps) * rate)) for i in range(int(seconds * fps))]
    frames, at = [], 0
    while len(frames) < len(wanted) and clip.grab():
        while len(frames) < len(wanted) and at == wanted[len(frames)]:
            ok, frame = clip.retrieve()
            if not ok:
                return frames
            height, width = frame.shape[:2]
            scale = long_side / max(height, width)
            frame = cv2.resize(frame, (round(width * scale), round(height * scale)), interpolation=cv2.INTER_AREA)
            frames.append(cv2.cvtColor(frame, cv2.COLOR_BGR2GRAY))
        at += 1
    return frames


def longest_shot(frames):
    """A cut would look like violent motion, so keep the longest run without one."""
    change = np.array([cv2.absdiff(a, b).mean() for a, b in zip(frames, frames[1:])])
    cuts = np.where((change > 25) & (change > 4 * np.median(change) + 1e-3))[0]
    edges = [-1, *cuts, len(frames) - 1]
    longest = int(np.argmax(np.diff(edges)))
    return frames[edges[longest] + 1:edges[longest + 1] + 1]


def change(stack):
    first = np.abs(np.diff(stack, axis=0)).mean((1, 2))
    second = np.abs(stack[2:] - 2 * stack[1:-1] + stack[:-2]).mean((1, 2))
    contrast, level = stack.std() + 1e-3, first.mean() + 0.05
    return [np.log(first.mean() / contrast + 1e-4), first.std() / level, np.log(second.mean() / contrast + 1e-4),
            second.mean() / level, np.abs(np.diff(first)).mean() / level]


def camera(frames):
    """Track corners from frame to frame and fit one shift, turn and zoom to them."""
    path, inliers, misfit = [], [], []
    for a, b in zip(frames, frames[1:]):
        points, fit = cv2.goodFeaturesToTrack(a, 200, 0.01, 7), None
        if points is not None and len(points) >= 12:
            moved, status, _ = cv2.calcOpticalFlowPyrLK(a, b, points, None, winSize=(15, 15), maxLevel=3)
            good = status.ravel() == 1
            points, moved = points[good], moved[good]
            if len(points) >= 10:
                fit, inside = cv2.estimateAffinePartial2D(points, moved, ransacReprojThreshold=1.0)
                if fit is not None:
                    inliers.append(inside.mean())
                    misfit.append(np.median(np.linalg.norm((points[:, 0] @ fit[:, :2].T + fit[:, 2]) - moved[:, 0], axis=1)))
        path.append([np.nan] * 4 if fit is None else [
            fit[0, 2] + fit[0, 0] * 160 - 160 + fit[0, 1] * 90, fit[1, 2] + fit[1, 0] * 160 + fit[1, 1] * 90 - 90,
            np.arctan2(fit[1, 0], fit[0, 0]) * 160, (np.hypot(fit[0, 0], fit[1, 0]) - 1) * 160])
    path = np.array(path)
    found = np.isfinite(path).all(1)
    path = np.where(np.isfinite(path), path, 0)
    accel = np.diff(path, axis=0)
    jerk = np.diff(accel, axis=0)
    speed, a, j = (np.hypot(x[:, 0], x[:, 1]).mean() for x in (path, accel, jerk))
    sizes = [speed, a, j, *(np.abs(x[:, c]).mean() for c in (2, 3) for x in (path, accel))]
    memory = np.mean(np.sum(path[1:, :2] * path[:-1, :2], 1)) / (np.mean(np.sum(path[:, :2] ** 2, 1)) + 0.01)
    flips = (np.sign(accel[1:, 0]) != np.sign(accel[:-1, 0])).mean()
    inliers, misfit = ([np.mean(x), np.std(x)] if x else [0, 0] for x in (inliers, misfit))
    return [found.mean(), *np.log(np.array(sizes) + 0.01), a / (speed + 0.05), j / (a + 0.05), memory, flips,
            *inliers, *np.log(np.array(misfit) + 0.01)]


def flow(frames):
    small = [cv2.resize(x, None, fx=0.5, fy=0.5, interpolation=cv2.INTER_AREA) for x in frames]
    field = np.stack([cv2.calcOpticalFlowFarneback(a, b, None, 0.5, 3, 11, 3, 5, 1.1, 0) for a, b in zip(small, small[1:])])
    size = np.linalg.norm(field, axis=3)
    accel = np.linalg.norm(np.diff(field, axis=0), axis=3).mean()
    rough = np.abs(np.diff(field, axis=1)).mean() + np.abs(np.diff(field, axis=2)).mean()
    level = size.mean() + 0.05
    return [np.log(size.mean() + 0.01), np.log(accel + 0.01), accel / level, rough / level,
            np.log(np.percentile(size, 95) + 0.01), (size < 0.05).mean()]


def noise(frames):
    """What is left after smoothing each frame, and how much of it carries over to the next."""
    left = np.stack([x.astype(np.float32) - cv2.GaussianBlur(x.astype(np.float32), (0, 0), 1.2) for x in frames])
    busy = np.stack([cv2.GaussianBlur(np.abs(x), (0, 0), 3) for x in left])
    flat = busy[:-1] <= np.percentile(busy, 40)
    now, after = left[:-1][flat], left[1:][flat]
    carry = float(np.corrcoef(now, after)[0, 1]) if now.std() > 1e-3 and after.std() > 1e-3 else 1
    whole = np.mean([np.corrcoef(left[i].ravel(), left[i + 1].ravel())[0, 1] for i in range(0, len(left) - 1, 3)])
    return [np.log(left.std() + 0.01), np.log(now.std() + 0.01), carry, whole, np.log(np.std(left.std((1, 2))) + 0.001)]


def spectrum(stack, size=176):
    window, rows = np.outer(np.hanning(size), np.hanning(size)), []
    radius = np.hypot(*(np.indices((size, size)) - size // 2)).astype(int).ravel()
    for x in stack[::4]:
        side = min(x.shape)
        top, left = (x.shape[0] - side) // 2, (x.shape[1] - side) // 2
        square = cv2.resize(x[top:top + side, left:left + side], (size, size), interpolation=cv2.INTER_AREA)
        power = np.abs(np.fft.fftshift(np.fft.fft2((square - square.mean()) * window))) ** 2
        ring = np.bincount(radius, power.ravel()) / np.bincount(radius)
        rows.append([np.log(ring[a:b].mean() + 1) for a, b in ((2, 5), (5, 10), (10, 20), (20, 35), (35, 55), (55, 80))])
    rows = np.array(rows)
    return [*np.diff(rows.mean(0)), rows.std(0).mean()]


def curve(stack):
    """How sharply the clip turns as it moves through a tiny 24 by 24 picture space."""
    tiny = np.stack([cv2.resize(x, (24, 24), interpolation=cv2.INTER_AREA).ravel() for x in stack])
    tiny = (tiny - tiny.mean(1, keepdims=True)) / (tiny.std(1, keepdims=True) + 1)
    step = np.diff(tiny, axis=0)
    size = np.linalg.norm(step, axis=1) + 1e-6
    turn = np.degrees(np.arccos(np.clip((step[1:] * step[:-1]).sum(1) / (size[1:] * size[:-1]), -1, 1)))
    return [turn.mean(), turn.std(), size.std() / size.mean(), np.log(size.mean())]


def measure(frames):
    """Greyscale frames, 0.1 s apart. Returns None when there isn't a second of unbroken video."""
    if len(frames) < 14:
        return None
    frames = longest_shot(frames)
    if len(frames) < 10:
        return None
    stack = np.stack(frames).astype(np.float32)
    values = [*change(stack), *camera(frames), *flow(frames), *noise(frames), *spectrum(stack), *curve(stack)]
    return dict(zip(NAMES, (float(x) for x in np.nan_to_num(values, nan=0, posinf=9, neginf=-9)), strict=True))


if __name__ == '__main__':
    for path in sys.argv[1:]:
        print(json.dumps({'clip': path, 'signals': measure(read(path))}, indent=1))
