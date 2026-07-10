"""Offline batched WaveRep extraction, with the same pixels and decision policy."""
import hashlib


def analyze_images(images, batch_size=3):
    import torch
    from torchvision import transforms
    try:
        from .waverep import load_model
        from .visual_decision import decision
    except ImportError:
        from waverep import load_model
        from visual_decision import decision
    if len(images) != 6 or batch_size not in (1,2,3,6):
        raise ValueError("Expected six images and batch size 1, 2, 3 or 6")
    images = [im.convert("RGB") for im in images]
    distinct = len({hashlib.sha256(im.tobytes()).digest() for im in images})
    if distinct < 3:
        return decision([0.]*6,distinct)
    transform = transforms.Compose([transforms.CenterCrop((504,504)),transforms.ToTensor(),
                                     transforms.Normalize([.485,.456,.406],[.229,.224,.225])])
    tensors = torch.stack([transform(im) for im in images])
    model,device = load_model()
    logits=[]
    with torch.inference_mode():
        for i in range(0,6,batch_size):
            logits.extend(model(tensors[i:i+batch_size].to(device))[:,-1].cpu().tolist())
    return {**decision(logits,distinct),"device":device,"padded_frames":sum(min(im.size)<504 for im in images),
            "input_dimensions":[list(im.size) for im in images],"capture_pipeline":"visual-1280-v1",
            "inference_batch_size":batch_size}
