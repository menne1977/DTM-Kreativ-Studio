"""Erzeugt die KI-Hochskalier-Modelle (Real-ESRGAN, SRVGGNetCompact) als ONNX für die App."""
import os, urllib.request, torch, torch.nn as nn, torch.nn.functional as F

class SRVGGNetCompact(nn.Module):
    def __init__(self, num_feat=64, num_conv=16, upscale=4):
        super().__init__()
        self.upscale = upscale
        self.body = nn.ModuleList()
        self.body.append(nn.Conv2d(3, num_feat, 3, 1, 1))
        self.body.append(nn.PReLU(num_parameters=num_feat))
        for _ in range(num_conv):
            self.body.append(nn.Conv2d(num_feat, num_feat, 3, 1, 1))
            self.body.append(nn.PReLU(num_parameters=num_feat))
        self.body.append(nn.Conv2d(num_feat, 3 * upscale * upscale, 3, 1, 1))
        self.upsampler = nn.PixelShuffle(upscale)

    def forward(self, x):
        out = x
        for layer in self.body:
            out = layer(out)
        out = self.upsampler(out)
        return out + F.interpolate(x, scale_factor=self.upscale, mode='nearest')

BASE = 'https://github.com/xinntao/Real-ESRGAN/releases/download/v0.2.5.0/'
MODELS = {'foto': ('realesr-general-x4v3', 32), 'foto_entrauscht': ('realesr-general-wdn-x4v3', 32), 'zeichnung': ('realesr-animevideov3', 16)}
out_dir = os.path.join(os.path.dirname(__file__), '..', 'app', 'src', 'main', 'assets', 'models')
os.makedirs(out_dir, exist_ok=True)
for name, (file, nconv) in MODELS.items():
    pth = f'/tmp/{file}.pth'
    if not os.path.exists(pth):
        urllib.request.urlretrieve(BASE + file + '.pth', pth)
    sd = torch.load(pth, map_location='cpu', weights_only=True)
    sd = sd.get('params_ema', sd.get('params', sd))
    m = SRVGGNetCompact(num_conv=nconv)
    m.load_state_dict(sd, strict=True)
    m.eval()
    x = torch.rand(1, 3, 64, 64)
    torch.onnx.export(m, x, os.path.join(out_dir, name + '.onnx'), input_names=['input'], output_names=['output'],
                      dynamic_axes={'input': {2: 'h', 3: 'w'}, 'output': {2: 'H', 3: 'W'}}, opset_version=17, dynamo=False)
    print('ok', name, os.path.getsize(os.path.join(out_dir, name + '.onnx')))
