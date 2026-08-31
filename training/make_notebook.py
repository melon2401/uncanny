"""Builds uncanny_colab.ipynb from finetune.py, so the two can't drift apart."""
import json
from pathlib import Path

here = Path(__file__).parent
md = lambda text: {'cell_type': 'markdown', 'metadata': {}, 'source': text}
code = lambda text: {'cell_type': 'code', 'metadata': {}, 'execution_count': None, 'outputs': [], 'source': text}
cells = [
    md('# Train Uncanny on newer AI video\n\n**Runtime > Run all.** Then leave this tab open. When it finishes, your browser downloads `uncanny-trained.pt`.\n\n'
       'It downloads about 1,900 public clips, trains the last layers of [WaveRep](https://github.com/grip-unina/WaveRep-SyntheticVideoDetection) (GRIP-UNINA, non-profit use only), and compares it with the old version on generators it never trained on.'),
    code('!nvidia-smi -L || echo "No graphics card. Choose Runtime > Change runtime type > T4 GPU, then Run all again."\n!pip install -q timm'),
    code('%%writefile finetune.py\n' + (here / 'finetune.py').read_text()),
    code('!python -u finetune.py'),
    code("from google.colab import files\nfiles.download('uncanny-trained.pt')"),
]
book = {'nbformat': 4, 'nbformat_minor': 0, 'metadata': {'accelerator': 'GPU', 'colab': {'gpuType': 'T4', 'provenance': []}, 'kernelspec': {'name': 'python3', 'display_name': 'Python 3'}}, 'cells': cells}
(here / 'uncanny_colab.ipynb').write_text(json.dumps(book, indent=1, ensure_ascii=False))
