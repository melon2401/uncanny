import json
import unittest
from pathlib import Path
from statistics import fmean, pstdev

try:
    import torch
    from detector import patch_motion
except ImportError:
    torch = None

REPORT = Path(__file__).parents[1] / 'docs/reports/patch-motion.json'


def auc(rows):
    ai, real = ([s for label, s in rows if label == want] for want in ('ai', 'real'))
    return sum((a > r) + (a == r) / 2 for a in ai for r in real) / (len(ai) * len(real))


class Report(unittest.TestCase):
    def test_published_numbers_follow_from_the_clips(self):
        clips = json.loads(REPORT.read_text())['clips']
        z = {k: (fmean(c[k] for c in clips), pstdev(c[k] for c in clips)) for k in ('waverep', 'patch_motion')}
        both = lambda c: sum(w * (c[k] - z[k][0]) / z[k][1] for k, w in (('waverep', 1), ('patch_motion', 0.5)))
        for copy, alone, fused in (('original', 0.984, 0.979), ('messenger', 0.739, 0.779)):
            rows = [c for c in clips if c['copy'] == copy]
            self.assertEqual(len(rows), 201)
            self.assertAlmostEqual(auc([(c['label'], c['waverep']) for c in rows]), alone, delta=0.0011)
            self.assertAlmostEqual(auc([(c['label'], both(c)) for c in rows]), fused, delta=0.0011)


@unittest.skipIf(torch is None, 'needs torch and opencv-python')
class Signals(unittest.TestCase):
    def test_opposite_moves_survive_only_when_patches_are_kept(self):
        step = torch.arange(8.)[:, None, None]
        side = torch.tensor([1., -1.]).repeat(98)[None, :, None]
        found = patch_motion.signals(step * side * torch.ones(8, 196, 16))
        self.assertAlmostEqual(found['averaged'].exp().mean().item(), 0.001, places=4)
        self.assertAlmostEqual(found['profile'].exp().mean().item(), 1.001, places=3)
        self.assertAlmostEqual(found['unity'][0].item(), 1, places=3)

    def test_independent_patches_do_not_read_as_one_block(self):
        torch.manual_seed(0)
        self.assertLess(patch_motion.signals(torch.randn(8, 196, 256))['unity'][0].item(), 0.3)

    def test_the_model_keeps_time_and_place_apart(self):
        model = patch_motion.VideoModel(width=768, depth=1).eval()
        with torch.inference_mode():
            self.assertEqual(tuple(model(torch.zeros(1, 3, 16, 224, 224)).shape), (1, 8, 196, 768))
        self.assertIsNone(patch_motion.measure(model, []))


if __name__ == '__main__':
    unittest.main()
