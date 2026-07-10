import unittest
import numpy as np
from detector.train_fusion import wave_features,design,score,VERSION,research_gate
from detector.trained_features import FEATURE_VERSION


class FusionTests(unittest.TestCase):
    def test_good_scores_from_few_creators_do_not_pass_research_gate(self):
        candidate=dict(ai_clips=50,real_clips=50,ai_recall=1.,real_false_positive_rate=0.,balanced_accuracy=1.)
        baseline=dict(balanced_accuracy=.8)
        rows=[dict(label=label,group=label) for label in ("ai","real") for _ in range(50)]
        self.assertFalse(research_gate(candidate,baseline,rows))
        rows=[dict(label=label,group=f"{label}-{i}") for label in ("ai","real") for i in range(50)]
        self.assertTrue(research_gate(candidate,baseline,rows))

    def test_nonfinite_or_wrong_count_forensics_are_rejected(self):
        for x in ([0]*5,[0,0,0,0,0,float('nan')]):
            with self.assertRaises(ValueError):wave_features(x)

    def test_frame_order_does_not_change_visual_fusion(self):
        logits=[-8,-2,0,1,4,12]
        np.testing.assert_array_equal(wave_features(logits),wave_features(logits[::-1]))

    def test_inference_uses_saved_training_scale(self):
        model=dict(feature_version=VERSION,dino_feature_version=FEATURE_VERSION,family="forensics_only",
                   wave_center=[10]*5,wave_scale=[2]*5,coefficients=[1]*5,intercept=3)
        # Inference must not fit a new mean/variance to the incoming clip.
        self.assertEqual(float(score(model,np.zeros(1024),np.full(5,12))),8)
        self.assertEqual(float(score(model,np.zeros(1024),np.full(5,14))),13)

    def test_combined_inference_preserves_context_contribution(self):
        model=dict(feature_version=VERSION,dino_feature_version=FEATURE_VERSION,family="combined",
                   wave_center=[0]*5,wave_scale=[1]*5,coefficients=[1]+[0]*1023+[1]*5,intercept=0)
        context=np.zeros(1024);context[0]=2
        self.assertEqual(float(score(model,context,np.ones(5))),7)
        with self.assertRaises(ValueError):score(model,np.zeros(10),np.ones(5))


if __name__=="__main__":unittest.main()
