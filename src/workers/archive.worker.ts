import { processArchiveRequest } from './archiveWorkerTask';

import type { WorkerRequest } from './archiveWorker.types';

self.onmessage = ({ data }: MessageEvent<WorkerRequest>) =>
  processArchiveRequest(data, (reply) => self.postMessage(reply));
