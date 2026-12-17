import { Worker } from 'node:worker_threads';
import type { checkRun } from './challenges';

let busy = false;

// One simulation at a time on the shared CPU. Never queue request bodies.
export function submitRun(...args: Parameters<typeof checkRun>): Promise<ReturnType<typeof checkRun>> | null {
  if (busy) return null;
  const worker = new Worker(new URL('./check-worker.mjs', import.meta.url), {
    workerData: args, resourceLimits: { maxOldGenerationSizeMb: 80 },
  });
  busy = true;
  return new Promise<ReturnType<typeof checkRun>>((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error('Challenge timeout')), 10_000);
    worker.once('message', resolve);
    worker.once('error', reject);
    worker.once('exit', () => {
      clearTimeout(timer);
      busy = false;
      reject(new Error('Challenge stopped'));
    });
  }).finally(() => worker.terminate());
}
