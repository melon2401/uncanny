"""Fill missing normal-view WaveRep caches for supervised fusion; no downloads."""
import argparse
import json
from pathlib import Path
import time
from collections import deque
from concurrent.futures import ThreadPoolExecutor
try:
    from .training_data import DEFAULT,digest,validate
    from .trained_features import video_frames
    from .extract_training import key
    from .wave_batch import analyze_images
except ImportError:
    from training_data import DEFAULT,digest,validate
    from trained_features import video_frames
    from extract_training import key
    from wave_batch import analyze_images


def extract(plan_path,batch_size,splits=("train","validation")):
    plan=validate(json.loads(plan_path.read_text()))
    cache=plan_path.parent/"baseline"
    cache.mkdir(exist_ok=True)
    rows=[r for r in plan["rows"] if r["split"] in splits]
    start=time.monotonic()
    pending=[]
    for i,row in enumerate(rows,1):
        out=cache/(key(row)+".json")
        if out.exists():
            old=json.loads(out.read_text())
            if old.get("file")!=row["file"] or old.get("video_sha256")!=row["sha256"]:
                raise ValueError("Existing cache provenance mismatch")
            continue
        pending.append((i,row,out))
    def decode(entry):
        i,row,out=entry
        video=plan_path.parent/"videos"/row["file"]
        if digest(video)!=row["sha256"]:
            raise ValueError("Video checksum mismatch")
        images,_=video_frames(video)
        return i,row,out,images
    # Bound prefetched image memory to three clips; never eagerly queue an entire
    # corpus of decoded frames. Decode on CPU while the GPU scores the prior clip.
    iterator=iter(pending)
    with ThreadPoolExecutor(max_workers=2) as pool:
        queue=deque(pool.submit(decode,item) for item in [next(iterator,None) for _ in range(3)] if item is not None)
        for_done=0
        while queue:
            i,row,out,images=queue.popleft().result()
            following=next(iterator,None)
            if following is not None:queue.append(pool.submit(decode,following))
            result=analyze_images(images,batch_size)
            result.update(file=row["file"],video_sha256=row["sha256"])
            tmp=out.with_suffix(".tmp")
            tmp.write_text(json.dumps(result,indent=2))
            tmp.replace(out)
            for_done+=1
            if for_done%20==0 or for_done==len(pending):
                print(f"Forensic training features {len(rows)-len(pending)+for_done}/{len(rows)}, elapsed {time.monotonic()-start:.0f}s",flush=True)


if __name__=="__main__":
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument("--plan",type=Path,default=DEFAULT)
    p.add_argument("--batch-size",type=int,choices=[1,2,3,6],default=3)
    p.add_argument("--splits",nargs="+",choices=["train","validation","test"],default=["train","validation"])
    a=p.parse_args();extract(a.plan,a.batch_size,a.splits)
