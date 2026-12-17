/**
 * Generates synthetic GPR B-scan radargram images client-side using HTML5 Canvas.
 * These are strictly synthetic demonstration visuals for UI testing when no field
 * B-scan image is uploaded yet.
 */
export interface SyntheticTargetSpec {
  apexXNorm: number; // 0..1
  apexYNorm: number; // 0..1
  spread: number;    // hyperbola width factor
  amplitude: number; // 0..1
}

export function generateSyntheticBScanDataUrl(
  width = 960,
  height = 540,
  targets: SyntheticTargetSpec[] = [
    { apexXNorm: 0.24, apexYNorm: 0.34, spread: 0.14, amplitude: 0.92 },
    { apexXNorm: 0.56, apexYNorm: 0.52, spread: 0.18, amplitude: 0.85 },
    { apexXNorm: 0.79, apexYNorm: 0.41, spread: 0.12, amplitude: 0.78 },
  ]
): string {
  if (typeof document === 'undefined') {
    return '';
  }

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';

  const imgData = ctx.createImageData(width, height);
  const data = imgData.data;

  // Deterministic pseudo-noise helper so radargram looks authentic & stable
  const hash = (x: number, y: number) => {
    const n = Math.sin(x * 12.9898 + y * 78.233) * 43758.5453;
    return n - Math.floor(n);
  };

  for (let y = 0; y < height; y++) {
    const yn = y / height;
    // Horizontal soil layer / direct air-ground wave banding
    const directWave = Math.exp(-Math.pow((yn - 0.06) * 28, 2)) * Math.sin(yn * 180) * 0.65;
    const strata1 = Math.sin(yn * 48 + 0.4) * 0.11;
    const strata2 = Math.sin(yn * 115) * 0.06;

    for (let x = 0; x < width; x++) {
      const xn = x / width;
      let signal = directWave + strata1 + strata2;

      // Subtle lateral undulation
      signal += Math.sin(xn * 18 + yn * 25) * 0.04;

      // Superpose Ricker-like hyperbolic reflections for buried utilities
      for (const t of targets) {
        const dx = (xn - t.apexXNorm) / t.spread;
        const hyperbolaY = Math.sqrt(t.apexYNorm * t.apexYNorm + dx * dx * 0.085);
        const dy = (yn - hyperbolaY) * 42;
        if (Math.abs(dy) < 3.6) {
          // Ricker wavelet envelope
          const ricker = (1 - 2 * Math.PI * Math.PI * 0.18 * dy * dy) * Math.exp(-dy * dy * 1.15);
          const lateralFade = Math.exp(-dx * dx * 0.85);
          signal += ricker * t.amplitude * lateralFade;
        }
      }

      // Clutter noise
      const noise = (hash(x, y) - 0.5) * 0.16;
      const val = Math.max(-1, Math.min(1, signal + noise));

      // Map bipolar GPR amplitude to dark-navy / slate / cyan-white palette
      const idx = (y * width + x) * 4;
      if (val >= 0) {
        data[idx] = Math.round(14 + val * 210);
        data[idx + 1] = Math.round(28 + val * 222);
        data[idx + 2] = Math.round(48 + val * 207);
      } else {
        const neg = -val;
        data[idx] = Math.round(14 * (1 - neg * 0.8));
        data[idx + 1] = Math.round(28 + neg * 15);
        data[idx + 2] = Math.round(48 + neg * 55);
      }
      data[idx + 3] = 255;
    }
  }

  ctx.putImageData(imgData, 0, 0);

  // Subtle watermark inside synthetic image
  ctx.fillStyle = 'rgba(34, 211, 238, 0.55)';
  ctx.font = '600 13px monospace';
  ctx.fillText('SYNTHETIC SAMPLE B-SCAN (DEMO REFERENCE ONLY)', 16, height - 16);

  return canvas.toDataURL('image/png');
}
