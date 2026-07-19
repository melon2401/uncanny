// Takes six evenly spaced frames from a video file, the same way the extension takes them from a page.
export async function framesFromFile(file, count = 6) {
  const video = document.createElement('video');
  video.muted = true;
  video.preload = 'auto';
  video.src = URL.createObjectURL(file);
  const wait = (event) => new Promise((resolve, reject) => {
    video.addEventListener(event, resolve, { once: true });
    video.addEventListener('error', () => reject(new Error("This file can't be played here. Try an MP4 or WebM video.")), { once: true });
  });
  try {
    await wait('loadeddata');
    if (!video.videoWidth) throw new Error("There's no picture in this file.");
    if (!Number.isFinite(video.duration)) throw new Error("This file's length can't be read. Try an MP4 version.");
    const canvas = document.createElement('canvas');
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    const frames = [];
    for (let i = 0; i < count; i++) {
      const seeked = wait('seeked');
      video.currentTime = video.duration * (0.1 + (0.8 * i) / (count - 1));
      await seeked;
      canvas.getContext('2d').drawImage(video, 0, 0, canvas.width, canvas.height);
      frames.push({ time: video.currentTime, data: canvas.toDataURL('image/jpeg', 0.9), method: 'Video file' });
    }
    return frames;
  } finally { URL.revokeObjectURL(video.src); }
}
