"""Learn forensic/context fusion while new independent social data is pending.

The former DeepAction test set is now a DEVELOPMENT check. Never report another
fit on this experiment as fresh independent evidence or deploy it automatically.
"""
import argparse
import json
from pathlib import Path
import numpy as np
try:
    from .training_data import DEFAULT,digest,SLOP_REPO
    from .train_visual import load_features,metrics
    from .extract_training import key
    from .trained_features import FEATURE_VERSION
except ImportError:
    from training_data import DEFAULT,digest,SLOP_REPO
    from train_visual import load_features,metrics
    from extract_training import key
    from trained_features import FEATURE_VERSION

VERSION="wave-logit-stats5-plus-dinov3-context-v1"


def research_gate(candidate,baseline,rows):
    creators={label:len({r["group"] for r in rows if r["label"]==label}) for label in ("ai","real")}
    return (candidate["ai_clips"]>=50 and candidate["real_clips"]>=50 and min(creators.values())>=20
            and candidate["ai_recall"]>=.8 and candidate["real_false_positive_rate"]<=.05
            and candidate["balanced_accuracy"]>baseline["balanced_accuracy"])


def wave_features(logits):
    a=np.asarray(logits,dtype=float)
    if a.shape!=(6,) or not np.isfinite(a).all():
        raise ValueError("Expected six finite forensic logits")
    return np.array([a.mean(),a.std(),a.min(),a.max(),(a>0).mean()])


def load_wave(plan_path,rows):
    values=[];flags=[]
    for row in rows:
        r=json.loads((plan_path.parent/"baseline"/(key(row)+".json")).read_text())
        if r.get("file")!=row["file"] or r.get("video_sha256")!=row["sha256"]:
            raise ValueError("Forensic feature provenance mismatch")
        values.append(wave_features(r["frames"]))
        flags.append(r["label"]=="AI-like visual signal")
    return np.asarray(values),np.asarray(flags)


def design(dino,wave,center,scale,family):
    w=(np.asarray(wave)-np.asarray(center))/np.asarray(scale)
    if w.shape[-1]!=5 or not np.isfinite(w).all():
        raise ValueError("Invalid forensic features")
    if family=="forensics_only":return w
    dino=np.asarray(dino)
    if family!="combined" or dino.shape[-1]!=1024 or not np.isfinite(dino).all():
        raise ValueError("Invalid context features or family")
    return np.concatenate([dino,w],axis=-1)


def score(model,dino,wave):
    if model["feature_version"]!=VERSION or model["dino_feature_version"]!=FEATURE_VERSION:
        raise ValueError("Unsupported fusion pipeline")
    x=design(dino,wave,model["wave_center"],model["wave_scale"],model["family"])
    coefficients=np.asarray(model["coefficients"])
    if coefficients.shape!=(x.shape[-1],) or not np.isfinite(coefficients).all():
        raise ValueError("Invalid learned coefficients")
    return x@coefficients+model["intercept"]


def train(plan_path):
    from sklearn.linear_model import LogisticRegression
    from sklearn.metrics import roc_auc_score
    out=plan_path.parent/"fusion-v1"/"candidate.json"
    if out.exists():raise ValueError("Fusion candidate already locked")
    rows,x,_,y=load_features(plan_path,{"train"})
    w,_=load_wave(plan_path,rows)
    seen=set();keep=[]
    for i,row in enumerate(rows):
        if row["sha256"] not in seen:keep.append(i);seen.add(row["sha256"])
    x,w,y=x[keep],w[keep],y[keep]
    vr,vx,_,vy=load_features(plan_path,{"validation"});vw,_=load_wave(plan_path,vr)
    center=w.mean(axis=0);scale=w.std(axis=0);scale[scale<1e-8]=1
    candidates=[]
    for family in ("forensics_only","combined"):
        tx=design(x,w,center,scale,family);validation_x=design(vx,vw,center,scale,family)
        for c in (.01,.1,1.,10.,100.):
            clf=LogisticRegression(C=c,class_weight="balanced",solver="lbfgs",max_iter=2000,random_state=0)
            clf.fit(tx,y)
            if clf.n_iter_[0]>=2000:raise ValueError("Optimizer did not converge")
            scores=clf.decision_function(validation_x)
            threshold=float(scores[vy==0].max()+1e-4)
            stats=metrics(vy,scores>=threshold)
            candidates.append(dict(family=family,C=c,clf=clf,threshold=threshold,stats=stats,
                                   auc=float(roc_auc_score(vy,scores))))
    best=max(candidates,key=lambda r:(r["stats"]["ai_recall"],r["auc"],-r["C"],r["family"]=="forensics_only"))
    clf=best["clf"]
    model=dict(schema=1,name="Uncanny learned forensic/context fusion v1",feature_version=VERSION,
               dino_feature_version=FEATURE_VERSION,plan_sha256=digest(plan_path),family=best["family"],
               wave_center=center.tolist(),wave_scale=scale.tolist(),coefficients=clf.coef_[0].tolist(),
               intercept=float(clf.intercept_[0]),threshold=best["threshold"],selected_C=best["C"],
               train_unique_clips=len(keep),validation_clips=len(vy),validation=best["stats"],
               selection="max validation recall at zero observed real false flags, then AUC, smaller C, simpler family",
               candidates=[{k:v for k,v in r.items() if k!="clf"} for r in candidates],
               status="development_candidate_requires_new_independent_evaluation")
    out.parent.mkdir(exist_ok=True);out.write_text(json.dumps(model,indent=2)+"\n")
    print(json.dumps({k:v for k,v in model.items() if k not in ("coefficients","candidates")},indent=2))


def evaluate(plan_path):
    plan=json.loads(plan_path.read_text())
    fresh=plan["dataset"]==SLOP_REPO
    folder=plan_path.parent/"fusion-v1";out=folder/("test-report.json" if fresh else "development-report.json")
    if out.exists():raise ValueError("Development comparison already recorded")
    model=json.loads((folder/"candidate.json").read_text())
    if model["plan_sha256"]!=digest(plan_path):raise ValueError("Plan changed after training")
    rows,x,_,y=load_features(plan_path,{"test"});w,baseline=load_wave(plan_path,rows)
    predictions=score(model,x,w);flags=predictions>=model["threshold"]
    candidate_stats=metrics(y,flags);baseline_stats=metrics(y,baseline)
    result=dict(evaluation="creator_separated_slop_holdout" if fresh else "consumed_deepaction_test_now_development_not_independent",
                candidate_sha256=digest(folder/"candidate.json"),candidate=candidate_stats,
                waverep=baseline_stats,production_ready=False,
                meets_research_gate=fresh and research_gate(candidate_stats,baseline_stats,rows),
                independent_groups={label:len({r["group"] for r in rows if r["label"]==label}) for label in ("ai","real")},
                limitations="Account-provenance labels; resolution bins matched but bitrate/codec confounding remains. Research-only, no automatic deployment." if fresh else "Previously inspected evaluation set: development evidence only.",
                predictions=[dict(file=r["file"],label=r["label"],score=float(s),ai_flag=bool(f))
                             for r,s,f in zip(rows,predictions,flags)])
    out.write_text(json.dumps(result,indent=2)+"\n")
    print(json.dumps({k:v for k,v in result.items() if k!="predictions"},indent=2))


if __name__=="__main__":
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument("command",choices=["train","evaluate"])
    p.add_argument("--plan",type=Path,default=DEFAULT)
    a=p.parse_args();(train if a.command=="train" else evaluate)(a.plan)
