import json
import unittest
from pathlib import Path

try:
    import cv2
    import numpy as np
    from detector import motion_signals
except ImportError:
    cv2 = None

REPORT = Path(__file__).parents[1] / 'docs/reports/motion-fusion.json'


def auc(clips, score):
    ai, real = ([score(c) for c in clips if c['label'] == label] for label in ('ai', 'real'))
    return sum((a > r) + (a == r) / 2 for a in ai for r in real) / (len(ai) * len(real))


class Report(unittest.TestCase):
    def test_published_numbers_follow_from_the_clips(self):
        data = json.loads(REPORT.read_text())
        (wm, ws), (mm, ms) = data['z']['waverep'], data['z']['motion']
        rules = {'waverep': lambda c: c['waverep'], 'motion': lambda c: c['motion'],
                 'fused': lambda c: (c['waverep'] - wm) / ws + 0.5 * (c['motion'] - mm) / ms}
        for copy in ('original', 'messenger'):
            clips = [c for c in data['clips'] if c['copy'] == copy]
            self.assertEqual(len(clips), 201)
            for name, rule in rules.items():
                self.assertAlmostEqual(auc(clips, rule), data['result'][copy][name]['auc'], delta=0.0011)


@unittest.skipIf(cv2 is None, 'needs opencv-python')
class Signals(unittest.TestCase):
    def clip(self, shift):
        rng = np.random.default_rng(0)
        wide = cv2.GaussianBlur(rng.integers(0, 255, (180, 520), np.uint8), (0, 0), 2)
        wide = cv2.normalize(wide, None, 0, 255, cv2.NORM_MINMAX)
        return [wide[:, 60 + shift(i):380 + shift(i)] for i in range(32)]

    def test_a_shaky_camera_reads_as_shakier_than_a_smooth_pan(self):
        smooth = motion_signals.measure(self.clip(lambda i: 2 * i))
        shaky = motion_signals.measure(self.clip(lambda i: 2 * i + (i * 7) % 5))
        self.assertEqual(list(smooth), motion_signals.NAMES)
        self.assertGreater(shaky['cam_accel'], smooth['cam_accel'] + 1)
        self.assertGreater(shaky['cam_flips'], smooth['cam_flips'])

    def test_a_cut_is_left_out_and_short_clips_are_refused(self):
        frames = self.clip(lambda i: i)
        self.assertEqual(len(motion_signals.longest_shot(frames[:12] + [255 - f for f in frames[12:]])), 20)
        self.assertIsNone(motion_signals.measure(frames[:8]))


if __name__ == '__main__':
    unittest.main()
