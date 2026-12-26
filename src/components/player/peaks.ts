const cache = new Map<string, Promise<number[]>>();

export function loadPeaks(url: string, bars = 80): Promise<number[]> {
  const cached = cache.get(url);
  if (cached) return cached;

  const job = (async () => {
    const res = await fetch(url);
    if (!res.ok) throw new Error(`Could not fetch audio (${res.status})`);

    const audioCtx = new AudioContext();
    try {
      const audioBuffer = await audioCtx.decodeAudioData(
        await res.arrayBuffer()
      );
      const channel = audioBuffer.getChannelData(0);
      const blockSize = Math.floor(channel.length / bars);

      const peaks: number[] = [];
      for (let i = 0; i < bars; i++) {
        let max = 0;
        for (let j = 0; j < blockSize; j++) {
          const v = Math.abs(channel[i * blockSize + j]);
          if (v > max) max = v;
        }
        peaks.push(max);
      }
      const top = Math.max(...peaks) || 1;
      return peaks.map((p) => Number((p / top).toFixed(2)));
    } finally {
      await audioCtx.close();
    }
  })();

  cache.set(url, job);
  job.catch(() => cache.delete(url)); // allow a retry if it failed
  return job;
}