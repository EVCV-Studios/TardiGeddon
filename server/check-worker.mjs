import { parentPort, workerData } from 'node:worker_threads';
import { tsImport } from 'tsx/esm/api';

const { checkRun } = await tsImport('./challenges.ts', import.meta.url);
parentPort.postMessage(checkRun(...workerData));
