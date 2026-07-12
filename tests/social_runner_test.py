import contextlib
import csv
import io
import json
from pathlib import Path
import tempfile
from types import SimpleNamespace
import unittest
from unittest.mock import patch
from detector.run_social_training import prepare_plan,run
from detector.training_data import digest,SLOP_REPO,SLOP_REVISION
from tests.slop_selection_test import fixture


class SocialRunnerTests(unittest.TestCase):
    def setUp(self):
        self.temp=tempfile.TemporaryDirectory();self.addCleanup(self.temp.cleanup)
        self.folder=Path(self.temp.name)
        records=fixture()
        for row in records:row.update(width="480",height="720")
        self.manifest=self.folder/"manifest.csv"
        with self.manifest.open("w",newline="") as stream:
            writer=csv.DictWriter(stream,fieldnames=list(records[0]))
            writer.writeheader();writer.writerows(records)
        self.info=SimpleNamespace(siblings=[SimpleNamespace(rfilename=r["file_name"],size=int(r["size_bytes"]),
                                                           lfs=SimpleNamespace(sha256=r["sha256"])) for r in records])

    def prepared(self):
        fake=SimpleNamespace(hf_hub_download=lambda *a,**k:str(self.manifest),
                             HfApi=lambda:SimpleNamespace(dataset_info=lambda *a,**k:self.info))
        with patch.dict("sys.modules",{"huggingface_hub":fake}):
            return prepare_plan(self.folder,1_000_000)

    def test_documented_schema_plan_preparation_and_resume(self):
        path,plan=self.prepared()
        self.assertEqual(plan["dataset"],SLOP_REPO)
        self.assertEqual(plan["revision"],SLOP_REVISION)
        self.assertEqual(plan["status"],"locked_research_protocol")
        self.assertTrue(plan["match_resolution"])
        self.assertEqual(len(plan["rows"]),36)
        self.assertEqual(self.prepared()[1],plan)

    def test_checksum_disagreement_fails_before_plan_is_written(self):
        for f in self.info.siblings:f.lfs.sha256="0"*64
        with self.assertRaisesRegex(ValueError,"checksums/sizes disagree"):
            self.prepared()
        self.assertFalse((self.folder/"plan.json").exists())

    def test_stages_lock_candidate_before_test_and_require_real_artifacts(self):
        plan_path,plan=self.prepared();calls=[]
        candidate=self.folder/"fusion-v1/candidate.json"
        report=candidate.parent/"test-report.json"
        def child(command,**kwargs):
            script=Path(command[1]).name;args=command[2:];calls.append((script,args))
            if script=="train_fusion.py" and args[0]=="train":
                candidate.parent.mkdir(exist_ok=True)
                candidate.write_text(json.dumps({"plan_sha256":digest(plan_path)}))
            if "test" in args:self.assertTrue(candidate.exists())
            if script=="train_fusion.py" and args[0]=="evaluate":
                report.write_text(json.dumps({"candidate_sha256":digest(candidate)}))
        with patch("detector.run_social_training.prepare_plan",return_value=(plan_path,plan)), \
             patch("detector.run_social_training.download"), \
             patch("detector.run_social_training.subprocess.run",side_effect=child), \
             patch("detector.run_social_training.shutil.disk_usage",return_value=SimpleNamespace(free=10**12)), \
             contextlib.redirect_stdout(io.StringIO()):
            self.assertEqual(run(self.folder,"cpu",1_000_000),0)
        self.assertEqual(json.loads((self.folder/"run-status.json").read_text())["stage"],"complete_research_evaluation")
        self.assertEqual(len(calls),6)

    def test_missing_candidate_never_starts_test(self):
        plan_path,plan=self.prepared()
        with patch("detector.run_social_training.prepare_plan",return_value=(plan_path,plan)), \
             patch("detector.run_social_training.download"), \
             patch("detector.run_social_training.subprocess.run") as child, \
             patch("detector.run_social_training.shutil.disk_usage",return_value=SimpleNamespace(free=10**12)), \
             contextlib.redirect_stdout(io.StringIO()):
            with self.assertRaisesRegex(RuntimeError,"without producing a candidate"):
                run(self.folder,"cpu",1_000_000)
        self.assertEqual(child.call_count,3)


if __name__=="__main__":unittest.main()
