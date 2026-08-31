"""Fine-tune the last layers of WaveRep on recent AI video and real footage.

Runs in Google Colab (see uncanny_colab.ipynb). Writes uncanny-trained.pt and results.json.
Set SMOKE=1 for a two-minute dry run on a few clips.

WaveRep is by GRIP-UNINA: non-profit use only, https://github.com/grip-unina/WaveRep-SyntheticVideoDetection
"""
import collections, csv, glob, hashlib, io, json, os, random, re, subprocess, time, urllib.parse, urllib.request
from concurrent.futures import ThreadPoolExecutor

import numpy as np
import timm
import torch
from PIL import Image

SMOKE = bool(os.environ.get('SMOKE'))
GPU = torch.cuda.is_available()
DEVICE = 'cuda' if GPU else 'cpu'
SIDE, BLOCKS, EPOCHS, BATCH = 504, 4, (1 if SMOKE else 4), (2 if SMOKE else 16)
WEIGHTS = 'https://www.grip.unina.it/download/prog/WaveRep_SynthVideoDet/weights_dinov2_G4.ckpt'
WEIGHTS_MD5 = '8bf19e6f68a92bed600dd97fbed3f2cd'
HF = 'https://huggingface.co/datasets/'
SETS = ['text-2-video-human-preferences-veo3', 'text-2-video-human-preferences-veo3.1', 'text-2-video-human-preferences-seedance-1-pro',
        'image-to-video-human-preference-seedance-1-pro', 'text-2-video-human-preferences-moonvalley-marey', 'text-2-video-human-preferences-wan2.1',
        'text-2-video-human-preferences-pika2.2', 'text-2-video-human-preferences-genmo-mochi-1', '1k-ranked-videos-coherence']
# Never trained on. They stand in for generators and people the detector hasn't met.
HELD_OUT = re.compile('veo31|sora|marey|VerticalVideo|Vlog|PexelsB')
random.seed(0); np.random.seed(0); torch.manual_seed(0)


def get(url, tries=4):
    for i in range(tries):
        try:
            return urllib.request.urlopen(url, timeout=90).read()
        except Exception:
            if i == tries - 1: raise
            time.sleep(3 * (i + 1))


def listing(repo):
    return [s['rfilename'] for s in json.loads(get(f'https://huggingface.co/api/datasets/{repo}'))['siblings']]


# 1. The clips ---------------------------------------------------------------
def choose():
    ai = collections.defaultdict(dict)
    for name in SETS:
        for file in listing('Rapidata/' + name):
            base = file.split('/')[-1].lower()
            found = re.match(r'[a-z]+[a-z0-9.\-]*', re.sub(r'^\d+_', '', base))
            if base.endswith('.mp4') and found:
                ai[found.group(0)].setdefault(base, f'{HF}Rapidata/{name}/resolve/main/{urllib.parse.quote(file)}')
    rows = []
    for group, files in sorted(ai.items()):
        # Hailuo 02 is in the final benchmark, so it stays out of training altogether.
        if len(files) < 15 or group.startswith('hailuo'): continue
        for base in random.sample(sorted(files), min(2 if SMOKE else 75, len(files))):
            rows.append(dict(label=1, group=group, url=files[base]))
    real, token = [], ''
    while True:
        page = json.loads(get('https://storage.googleapis.com/storage/v1/b/ugc-dataset/o?prefix=original_videos_h264/&maxResults=1000&fields=items(name),nextPageToken&pageToken=' + token))
        real += [i['name'] for i in page.get('items', []) if i['name'].endswith('.mp4')]
        token = page.get('nextPageToken', '')
        if not token: break
    real = [n for n in real if not re.search('Animation|Gaming|LyricVideo|/VR_|2160P', n)]
    random.shuffle(real)
    for n in real[:12 if SMOKE else 700]:
        rows.append(dict(label=0, group=n.split('/')[-1].split('_')[0], url='https://storage.googleapis.com/ugc-dataset/' + urllib.parse.quote(n)))
    stock = sorted(f for f in listing('faridlab/deepaction_v1') if f.startswith('Pexels/') and f.endswith('.mp4'))
    for i, f in enumerate(stock[:4] if SMOKE else stock):
        rows.append(dict(label=0, group='PexelsB' if i % 2 else 'PexelsA', url=f'{HF}faridlab/deepaction_v1/resolve/main/{f}'))
    for i, row in enumerate(rows):
        # The same random recompression for AI and real, so neither can be spotted by its file quality.
        row.update(id=f'{i:04}', short=random.choice([480, 576, 720, 720, 1080]), crf=random.choice([20, 23, 26, 28, 31]), codec=random.choice(['libx264', 'libx264', 'libvpx-vp9']))
    return rows


def run(*args, timeout=200):
    subprocess.run(['ffmpeg', '-v', 'error', '-y', *map(str, args)], check=True, capture_output=True, timeout=timeout)


def prepare(row):
    out = f'frames/{row["id"]}'
    if os.path.exists(out + '_2.jpg'): return True
    source, small = f'tmp/{row["id"]}.mp4', f'tmp/{row["id"]}.mkv'
    try:
        if 'ugc-dataset' in row['url']: source, start = row['url'], 3
        else:
            open(source, 'wb').write(get(row['url'])); start = .3
        s = row['short']
        scale = f"scale='if(gt(iw,ih),-2,min({s},iw))':'if(gt(iw,ih),min({s},ih),-2)',scale=trunc(iw/2)*2:trunc(ih/2)*2,fps=30"
        codec = ['libx264', '-preset', 'veryfast', '-crf', row['crf']] if row['codec'] == 'libx264' else ['libvpx-vp9', '-deadline', 'realtime', '-cpu-used', 8, '-crf', row['crf'] + 8, '-b:v', 0]
        run('-ss', start, '-i', source, '-t', 2.6, '-map', '0:v:0', '-vf', scale, '-c:v', *codec, '-pix_fmt', 'yuv420p', '-an', small)
        run('-i', small, '-vf', "select='eq(n,8)+eq(n,38)+eq(n,68)'", '-vsync', 0, '-q:v', 2, '-start_number', 0, out + '_%d.jpg')
        return os.path.exists(out + '_2.jpg')
    except Exception:
        return False
    finally:
        for path in (f'tmp/{row["id"]}.mp4', small):
            if os.path.exists(path): os.remove(path)


def workers(function, items, what, n=8):
    done, start = [], time.time()
    with ThreadPoolExecutor(n) as pool:
        for i, result in enumerate(pool.map(function, items), 1):
            done.append(result)
            if i % 50 == 0 or i == len(items): print(f'{what}: {i}/{len(items)}, {(time.time() - start) / 60:.0f} min', flush=True)
    return done


# 2. The model ---------------------------------------------------------------
def build():
    if not os.path.exists('waverep.ckpt') or hashlib.md5(open('waverep.ckpt', 'rb').read()).hexdigest() != WEIGHTS_MD5:
        print('Downloading WaveRep (346 MB)')
        open('waverep.ckpt', 'wb').write(get(WEIGHTS))
        assert hashlib.md5(open('waverep.ckpt', 'rb').read()).hexdigest() == WEIGHTS_MD5, 'The WaveRep download is damaged. Run this again.'
    state = torch.load('waverep.ckpt', map_location='cpu', weights_only=True)
    if 'state_dict' in state: state = {k[6:]: v for k, v in state['state_dict'].items() if k.startswith('model.')}
    model = timm.create_model('vit_base_patch14_reg4_dinov2.lvd142m', num_classes=1, pretrained=False, img_size=SIDE)
    model.load_state_dict(state, strict=True)
    for p in model.parameters(): p.requires_grad = False
    trained = [*model.blocks[-BLOCKS:], model.norm, model.fc_norm, model.head]
    for part in trained:
        for p in part.parameters(): p.requires_grad = True
    return model.to(DEVICE)


MEAN = torch.tensor([.485, .456, .406]).view(3, 1, 1); STD = torch.tensor([.229, .224, .225]).view(3, 1, 1)


def square(image, x, y):
    # Zero padding for small frames, no resizing: the same as the extension.
    w, h = image.size; W, H = max(w, SIDE), max(h, SIDE)
    if (W, H) != (w, h):
        canvas = Image.new('RGB', (W, H)); canvas.paste(image, ((W - w) // 2, (H - h) // 2)); image = canvas
    left, top = round((W - SIDE) * x), round((H - SIDE) * y)
    return image.crop((left, top, left + SIDE, top + SIDE))


def tensor(image):
    return (torch.from_numpy(np.array(image, np.uint8)).permute(2, 0, 1).float() / 255 - MEAN) / STD


def squares(size):
    w, h = size
    if max(w, h) <= 560: return [(.5, .5)]
    return [(.5, .5)] + [(x, y) for x in ((0, 1) if w > 560 else (0,)) for y in ((0, 1) if h > 560 else (0,))]


class Training(torch.utils.data.Dataset):
    def __init__(self, rows):
        self.rows = rows
    def __len__(self): return len(self.rows)
    def __getitem__(self, i):
        row = self.rows[i]
        image = Image.open(f'frames/{row["id"]}_{random.randrange(3)}.jpg').convert('RGB')
        image = square(image, random.random(), random.random())
        if random.random() < .5: image = image.transpose(Image.FLIP_LEFT_RIGHT)
        if random.random() < .5:
            buffer = io.BytesIO(); image.save(buffer, 'JPEG', quality=random.randint(60, 95)); image = Image.open(buffer).convert('RGB')
        return tensor(image), float(row['label'])


def balanced(rows):
    # Equal AI and real, and equal shares for every generator and kind of footage.
    count = collections.Counter((r['label'], r['group']) for r in rows)
    kinds = collections.Counter(label for label, _ in count)
    return [1 / (count[r['label'], r['group']] * kinds[r['label']]) for r in rows]


@torch.inference_mode()
def score(model, paths_per_clip, what):
    """The extension's whole-frame signal: the middle and each corner, averaged over frames, then over squares."""
    model.eval(); out = []
    for i, paths in enumerate(paths_per_clip, 1):
        frames = [Image.open(p).convert('RGB') for p in paths]; places = squares(frames[0].size)
        batch = torch.stack([tensor(square(f, *p)) for f in frames for p in places]).to(DEVICE)
        with torch.autocast(DEVICE, torch.float16, enabled=GPU): signal = model(batch)[:, -1]
        out.append(float(signal.float().mean()))
        if i % 200 == 0 or i == len(paths_per_clip): print(f'{what}: {i}/{len(paths_per_clip)}', flush=True)
    return np.array(out)


def caught(labels, scores, allowed=.03):
    """Share of AI caught when at most `allowed` of real clips are wrongly flagged."""
    real = np.sort(scores[labels == 0])[::-1]
    cutoff = real[min(int(allowed * len(real)), len(real) - 1)]
    return float((scores[labels == 1] > cutoff).mean()), float(cutoff)


def auc(labels, scores):
    ai, real = scores[labels == 1], scores[labels == 0]
    return float(((ai[:, None] > real[None]).mean() + .5 * (ai[:, None] == real[None]).mean()))


# 3. The final benchmark: never used to choose anything -------------------------
def benchmark():
    repo = HF + 'wasitaigeneratedcom/frontier-image-video-bench-2026-10/resolve/main/'
    rows = [r for r in csv.DictReader(io.StringIO(get(repo + 'metadata.csv').decode())) if r['media'] == 'video']
    if SMOKE: rows = random.sample(rows, 2)
    def fetch(r):
        key = f'bench/{r["variant"]}_{r["id"]}'
        try:
            if not os.path.exists(key + '_5.jpg'):
                open(key + '.mp4', 'wb').write(get(repo + r['file']))
                seconds = float(subprocess.check_output(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', key + '.mp4']))
                for k in range(6): run('-ss', seconds * (.1 + .8 * k / 5), '-i', key + '.mp4', '-frames:v', 1, '-q:v', 2, f'{key}_{k}.jpg')
                os.remove(key + '.mp4')
            return [f'{key}_{k}.jpg' for k in (0, 2, 4)]
        except Exception: return None
    paths = workers(fetch, rows, 'Benchmark clips')
    return [(r, p) for r, p in zip(rows, paths) if p]


def main():
    for folder in ('frames', 'tmp', 'bench'): os.makedirs(folder, exist_ok=True)
    print('Graphics card:', torch.cuda.get_device_name() if GPU else 'NONE. In Colab: Runtime > Change runtime type > T4 GPU, then run again.')
    assert GPU or SMOKE, 'No graphics card'
    rows = json.load(open('clips.json')) if os.path.exists('clips.json') else choose()
    json.dump(rows, open('clips.json', 'w'))
    rows = [r for r, ok in zip(rows, workers(prepare, rows, 'Training clips')) if ok]
    train = [r for r in rows if not HELD_OUT.search(r['group'])]; dev = [r for r in rows if HELD_OUT.search(r['group'])]
    if SMOKE: dev = [r for r in dev if r['label']][:2] + [r for r in dev if not r['label']][:2]
    print(len(train), 'to train on,', len(dev), 'held out')
    model = build()
    names = [n for n, p in model.named_parameters() if p.requires_grad]
    before = {n: p.detach().clone() for n, p in model.named_parameters() if p.requires_grad}
    dev_paths = [[f'frames/{r["id"]}_{k}.jpg' for k in range(3)] for r in dev]; labels = np.array([r['label'] for r in dev])
    results = {'dev_groups': [r['group'] for r in dev], 'dev_labels': labels.tolist(), 'dev': {}}
    results['dev']['0'] = score(model, dev_paths, 'Held-out clips, before').tolist()

    steps = max(1, len(train) * 2 // BATCH) * EPOCHS
    sampler = torch.utils.data.WeightedRandomSampler(balanced(train), steps * BATCH if not SMOKE else 4)
    loader = torch.utils.data.DataLoader(Training(train), BATCH, sampler=sampler, num_workers=2, drop_last=True, worker_init_fn=lambda i: random.seed(i))
    head = [p for n, p in model.named_parameters() if n.startswith('head')]; rest = [p for n, p in model.named_parameters() if p.requires_grad and not n.startswith('head')]
    optimiser = torch.optim.AdamW([{'params': rest, 'lr': 1e-5}, {'params': head, 'lr': 1e-4}], weight_decay=.05)
    schedule = torch.optim.lr_scheduler.OneCycleLR(optimiser, [1e-5, 1e-4], total_steps=max(4, len(loader)), pct_start=.1)
    scaler = torch.amp.GradScaler(DEVICE, enabled=GPU); start, total = time.time(), 0.
    model.eval()  # DINOv2 has no dropout worth keeping, and eval keeps it the same model we ship.
    for i, (x, y) in enumerate(loader, 1):
        with torch.autocast(DEVICE, torch.float16, enabled=GPU):
            loss = torch.nn.functional.binary_cross_entropy_with_logits(model(x.to(DEVICE))[:, -1].float(), y.float().to(DEVICE) * .96 + .02)
        optimiser.zero_grad(); scaler.scale(loss).backward(); scaler.unscale_(optimiser)
        torch.nn.utils.clip_grad_norm_([p for p in model.parameters() if p.requires_grad], 1.)
        scaler.step(optimiser); scaler.update(); schedule.step(); total += loss.item()
        if i % 50 == 0 or i == len(loader): print(f'Training: {i}/{len(loader)}, loss {total / min(i, 50 if i % 50 == 0 else i % 50):.3f}, {(time.time() - start) / 60:.0f} min', flush=True); total = 0.

    # Blending old and new weights often travels better to unseen video than the new weights alone.
    after = {n: p.detach().clone() for n, p in model.named_parameters() if p.requires_grad}
    def blend(a):
        with torch.no_grad():
            for n, p in model.named_parameters():
                if n in before: p.copy_(before[n] * (1 - a) + after[n] * a)
    for a in ((1.,) if SMOKE else (.33, .66, 1.)):
        blend(a); results['dev'][str(a)] = score(model, dev_paths, f'Held-out clips, blend {a}').tolist()
    table = {a: (caught(labels, np.array(s)), auc(labels, np.array(s))) for a, s in results['dev'].items()}
    print('\nHeld-out generators and people, at most 3% of real clips wrongly flagged:')
    for a, ((c, cut), u) in table.items(): print(f'  {"before training" if a == "0" else "blend " + a:16} catches {c:.0%}   AUC {u:.3f}')
    best = max((a for a in table if a != '0'), key=lambda a: table[a][0][0])
    worth_it = table[best][0][0] >= table['0'][0][0] + .10
    results.update(best=best, passed=bool(worth_it))
    print(f'\n{"PASSED" if worth_it else "NOT ENOUGH"}: training needed to add 10 points and added {100 * (table[best][0][0] - table["0"][0][0]):.0f}.')

    # The benchmark is reported either way, before and after, and changes nothing above.
    bench = benchmark(); results['bench_rows'] = [{k: r[k] for k in ('id', 'variant', 'label', 'generator')} for r, _ in bench]; results['bench'] = {}
    for a in ('0', best):
        blend(float(a)); results['bench'][a] = score(model, [p for _, p in bench], f'Benchmark, {"before" if a == "0" else "after"}').tolist()
    if not SMOKE:
        for variant in ('original', 'messenger'):
            pick = np.array([r['variant'] == variant for r, _ in bench]); y = np.array([r['label'] == 'ai' for r, _ in bench])[pick].astype(int)
            for a in ('0', best):
                s = np.array(results['bench'][a])[pick]; print(f'  {variant:10} {"before" if a == "0" else "after ":6} catches {caught(y, s)[0]:.0%} at 3% false alarms, AUC {auc(y, s):.3f}')
    json.dump(results, open('results.json', 'w'))
    torch.save({'weights': {n: p.detach().half().cpu() for n, p in model.named_parameters() if n in before}, 'results': results}, 'uncanny-trained.pt')
    print('\nDone. Saved uncanny-trained.pt', f'({os.path.getsize("uncanny-trained.pt") / 1e6:.0f} MB)')


if __name__ == '__main__':
    main()
