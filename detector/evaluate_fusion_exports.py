"""Check a locked fusion candidate against every saved labeled export locally."""
import argparse
import base64
import io
import json
from pathlib import Path
import time
import numpy as np
from PIL import Image
try:
    from .evaluate_trained_exports import samples
    from .trained_features import Embedder,clip_feature
    from .wave_batch import analyze_images
    from .train_fusion import score,wave_features
    from .train_visual import metrics
    from .training_data import DEFAULT,digest
except ImportError:
    from evaluate_trained_exports import samples
    from trained_features import Embedder,clip_feature
    from wave_batch import analyze_images
    from train_fusion import score,wave_features
    from train_visual import metrics
    from training_data import DEFAULT,digest


def run(candidate,folder,device):
    model=json.loads(candidate.read_text());groups=samples(folder)
    embedder=Embedder(device) if model["family"]=="combined" else None
    details=[];latencies=[]
    for i,(group,examples) in enumerate(groups.items(),1):
        captures=[]
        for path,sample in examples:
            images=[]
            for frame in sample["frames"]:
                data=frame["data"]
                if not data.startswith("data:image/jpeg;base64,"):raise ValueError("Expected JPEG frames")
                with Image.open(io.BytesIO(base64.b64decode(data.split(",",1)[1],validate=True))) as im:
                    images.append(im.convert("RGB"))
            start=time.monotonic()
            wave=analyze_images(images,6)
            context=clip_feature(embedder(images)) if embedder else np.zeros(1024)
            signal=float(score(model,context,wave_features(wave["frames"])))
            latencies.append(time.monotonic()-start)
            captures.append(dict(file=path.name,score=signal,ai_flag=signal>=model["threshold"],
                                 waverep_ai_flag=wave["label"]=="AI-like visual signal"))
        label=examples[0][1]["label"];aggregate=all if label=="ai" else any
        details.append(dict(source_id=group,label=label,ai_flag=aggregate(c["ai_flag"] for c in captures),
                            waverep_ai_flag=aggregate(c["waverep_ai_flag"] for c in captures),captures=captures))
        print(f"Fusion regression {i}/{len(groups)}",flush=True)
    y=[int(d["label"]=="ai") for d in details]
    return dict(evaluation="already_seen_user_labeled_regression_not_independent",candidate_sha256=digest(candidate),
                family=model["family"],candidate=metrics(y,[d["ai_flag"] for d in details]),
                waverep=metrics(y,[d["waverep_ai_flag"] for d in details]),details=details,
                captures_evaluated=sum(len(d["captures"]) for d in details),
                median_warm_inference_seconds=float(np.median(latencies[1:])) if len(latencies)>1 else None,
                production_ready=False)


if __name__=="__main__":
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument("--candidate",type=Path,default=DEFAULT.parent/"fusion-v1/candidate.json")
    p.add_argument("--folder",type=Path,default=Path("captures"))
    p.add_argument("--device",choices=["cpu","mps"],default="mps")
    a=p.parse_args()
    result=run(a.candidate,a.folder,a.device)
    (a.candidate.parent/"regression-report.json").write_text(json.dumps(result,indent=2)+"\n")
    print(json.dumps({k:v for k,v in result.items() if k!="details"},indent=2))
