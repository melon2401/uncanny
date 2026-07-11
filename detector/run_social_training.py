"""Resume the approved, local-only SLOP research experiment end to end.

No access bypass, no paid API, no publishing dataset metadata or automatic app
deployment. The official manifest must be accessible through the user's HF login.
"""
import argparse
import csv
import json
from pathlib import Path
import shutil
import subprocess
import sys

try:
    from .training_data import ROOT,SLOP_REPO,SLOP_REVISION,digest,validate,download
    from .prepare_slop import prepare
except ImportError:
    from training_data import ROOT,SLOP_REPO,SLOP_REVISION,digest,validate,download
    from prepare_slop import prepare

FOLDER=ROOT/".models/training/slop-v1"


def prepare_plan(folder,max_bytes):
    from huggingface_hub import hf_hub_download,HfApi
    plan_path=folder/"plan.json"
    if plan_path.exists():
        plan=validate(json.loads(plan_path.read_text()))
        if not plan.get("match_resolution"):raise ValueError("Expected the fixed resolution-matched protocol")
    else:
        manifest=Path(hf_hub_download(SLOP_REPO,"manifest.csv",repo_type="dataset",revision=SLOP_REVISION,
                                     local_dir=folder/"metadata"))
        with manifest.open(newline="") as stream:selection=prepare(list(csv.DictReader(stream)),match_resolution=True)
        info=HfApi().dataset_info(SLOP_REPO,revision=SLOP_REVISION,files_metadata=True)
        files={f.rfilename:f for f in info.siblings}
        for row in selection["rows"]:
            f=files.get(row["file"])
            if not f or not f.lfs or f.lfs.sha256!=row["sha256"] or f.size!=row["bytes"]:
                raise ValueError("Manifest and official video checksums/sizes disagree")
        plan=validate({**selection,"schema":1,"revision":SLOP_REVISION,"manifest_sha256":digest(manifest),
                       "license":"SLOP Research License; no media/metadata redistribution",
                       "status":"locked_research_protocol",
                       "protocol":"fusion-v1-trained-on-official-train-selected-on-validation-single-test-v1"})
        if sum(r["bytes"] for r in plan["rows"])>max_bytes:
            raise ValueError("Selection exceeds the configured download cap; review aggregate sizes before downloading")
        folder.mkdir(parents=True,exist_ok=True)
        plan_path.write_text(json.dumps(plan,indent=2)+"\n")
    if sum(r["bytes"] for r in plan["rows"])>max_bytes:raise ValueError("Download cap exceeded")
    return plan_path,plan


def run(folder,device,max_bytes,prepare_only=False):
    folder.mkdir(parents=True,exist_ok=True)
    state_path=folder/"run-status.json"
    def state(stage,**extra):
        data=dict(stage=stage,**extra)
        tmp=state_path.with_suffix(".tmp");tmp.write_text(json.dumps(data,indent=2)+"\n");tmp.replace(state_path)
        print(json.dumps(data),flush=True)
    def command(script,*args):
        subprocess.run([sys.executable,str(ROOT/"detector"/script),*map(str,args)],cwd=ROOT,check=True)
    state("checking_access")
    try:
        plan_path,plan=prepare_plan(folder,max_bytes)
    except Exception as e:
        from huggingface_hub.errors import GatedRepoError
        if isinstance(e,GatedRepoError):
            state("awaiting_dataset_access",message="The saved HF login cannot access SLOP yet. No videos downloaded.")
            return 2
        state("preparation_failed",error_type=type(e).__name__)
        raise
    state("plan_ready",plan_sha256=digest(plan_path),summary=plan["summary"])
    if prepare_only:return 0
    required=sum(r["bytes"] for r in plan["rows"])+5_000_000_000
    if shutil.disk_usage(folder).free<required:raise ValueError("Insufficient free disk space")
    state("downloading_verified_subset");download(plan_path)
    common=("--plan",plan_path)
    state("extracting_training_context")
    command("extract_training.py",*common,"--splits","train","validation","--device",device)
    state("extracting_training_forensics")
    command("extract_wave_training.py",*common,"--batch-size","6")
    candidate=folder/"fusion-v1/candidate.json"
    state("fitting_candidate")
    if not candidate.exists():command("train_fusion.py","train",*common)
    if not candidate.exists():raise RuntimeError("Training exited without producing a candidate")
    if json.loads(candidate.read_text())["plan_sha256"]!=digest(plan_path):raise ValueError("Existing candidate belongs to a different plan")
    state("extracting_untouched_test_context")
    command("extract_training.py",*common,"--splits","test","--device",device)
    state("extracting_untouched_test_forensics")
    command("extract_wave_training.py",*common,"--splits","test","--batch-size","6")
    state("evaluating_locked_candidate")
    report=folder/"fusion-v1/test-report.json"
    if not report.exists():command("train_fusion.py","evaluate",*common)
    if not report.exists():raise RuntimeError("Evaluation exited without producing a report")
    if json.loads(report.read_text())["candidate_sha256"]!=digest(candidate):raise ValueError("Test already consumed by a different candidate")
    state("complete_research_evaluation",report="fusion-v1/test-report.json",production_deployed=False)
    return 0


if __name__=="__main__":
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument("--device",choices=["cpu","mps"],default="mps")
    p.add_argument("--max-download-gb",type=float,default=8)
    p.add_argument("--prepare-only",action="store_true")
    a=p.parse_args()
    if a.max_download_gb<=0:p.error("Download cap must be positive")
    try:
        result=run(FOLDER,a.device,int(a.max_download_gb*1e9),a.prepare_only)
    except Exception as error:
        status_path=FOLDER/"run-status.json"
        previous=json.loads(status_path.read_text()) if status_path.exists() else {}
        status_path.parent.mkdir(parents=True,exist_ok=True)
        status_path.write_text(json.dumps(dict(stage="failed",failed_stage=previous.get("stage"),
                                               error_type=type(error).__name__),indent=2)+"\n")
        raise
    raise SystemExit(result)
