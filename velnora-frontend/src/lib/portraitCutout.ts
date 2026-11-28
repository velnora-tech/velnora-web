const wasm = 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/wasm';
const model = 'https://storage.googleapis.com/mediapipe-models/image_segmenter/selfie_segmenter/float16/1/selfie_segmenter.tflite';

export async function removePortraitBackground(source: HTMLCanvasElement) {
  const { FilesetResolver, ImageSegmenter } = await import('@mediapipe/tasks-vision');
  const files = await FilesetResolver.forVisionTasks(wasm);
  const bytes = await fetch(model, { signal: AbortSignal.timeout(10000) });
  if (!bytes.ok) throw new Error('Portrait model could not be loaded.');
  const segmenter = await ImageSegmenter.createFromOptions(files, {
    baseOptions: { modelAssetBuffer: new Uint8Array(await bytes.arrayBuffer()) },
    runningMode: 'IMAGE',
    outputCategoryMask: false,
    outputConfidenceMasks: true,
  });
  try {
    let cutoutMask: HTMLCanvasElement | undefined;
    segmenter.segment(source, (result) => {
      // The binary model may expose only its foreground confidence channel.
      const masks = result.confidenceMasks;
      const foreground = masks?.length === 1 ? masks[0] : masks?.[1];
      if (!foreground) return;
      const layer = document.createElement('canvas');
      layer.width = foreground.width;
      layer.height = foreground.height;
      const context = layer.getContext('2d')!;
      const pixels = context.createImageData(layer.width, layer.height);
      const confidence = foreground.getAsFloat32Array();
      let foregroundPixels = 0;
      for (let i = 0; i < confidence.length; i++) {
        const value = confidence[i];
        if (value >= .5) foregroundPixels++;
        pixels.data[4 * i + 3] = 255 * Math.max(0, Math.min(1, (value - .25) / .5));
      }
      const coverage = foregroundPixels / confidence.length;
      if (coverage < .05 || coverage > .97) return;
      context.putImageData(pixels, 0, 0);
      cutoutMask = layer;
    });
    if (!cutoutMask) throw new Error('A clear portrait could not be detected.');
    const output = document.createElement('canvas');
    output.width = source.width;
    output.height = source.height;
    const context = output.getContext('2d')!;
    context.drawImage(source, 0, 0);
    context.globalCompositeOperation = 'destination-in';
    context.drawImage(cutoutMask, 0, 0, output.width, output.height);
    return output;
  } finally {
    segmenter.close();
  }
}
