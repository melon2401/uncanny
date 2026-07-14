"""Convert the official WaveRep checkpoint into the model the extension runs.

    pip install torch timm onnx onnxruntime
    python scripts/convert_model.py weights_dinov2_G4.ckpt apps/extension/model/waverep-g4-int8.onnx

Plain dynamic quantization changed the signals by up to 10 points. Quantizing the
weights in blocks of 32 keeps them within 0.2, checked on 14 frames.
"""
import sys

import onnx
import timm
import torch
from onnxruntime.quantization.matmul_nbits_quantizer import MatMulNBitsQuantizer

source, target = sys.argv[1:3]
model = timm.create_model('vit_base_patch14_reg4_dinov2.lvd142m', num_classes=1, pretrained=False, img_size=504)
state = torch.load(source, map_location='cpu', weights_only=True)
if 'state_dict' in state:
    state = {key[6:]: value for key, value in state['state_dict'].items() if key.startswith('model.')}
model.load_state_dict(state, strict=True)


class Signal(torch.nn.Module):
    def __init__(self):
        super().__init__()
        self.model = model.eval().half()

    def forward(self, pixels):
        return self.model(pixels.half())[:, -1:].float()


half = target + '.fp16'
torch.onnx.export(Signal().eval(), (torch.randn(1, 3, 504, 504),), half, input_names=['pixels'],
                  output_names=['logit'], opset_version=17, dynamo=False)
quantizer = MatMulNBitsQuantizer(onnx.load(half), bits=8, block_size=32, is_symmetric=True)
quantizer.process()
quantizer.model.save_model_to_file(target)
