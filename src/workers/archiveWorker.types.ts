import type { ArchiveData, Progress } from '../features/archive/types';
import type { ArchiveErrorCode } from '../features/archive/archiveErrors';
import type { ActivityReport } from '../core/analytics/activity';
import type { EngagementReport } from '../core/analytics/engagement';
import type { WrappedReport } from '../core/analytics/wrapped';
export interface AnalysisReports {
  activity: ActivityReport;
  engagement: EngagementReport;
  wrapped: WrappedReport;
}

import type {
  NormalizedArchive,
  PeriodOptions,
} from '../core/normalization/types';

export type WorkerCommand =
  | { type: 'START'; file: Blob }
  | {
      type: 'NORMALIZE' | 'ACTIVITY' | 'REPORTS';
      file: Blob;
      options: PeriodOptions;
    }
  | {
      type: 'REPORTS_FILES';
      files: File[];
      options: PeriodOptions;
    };

export type WorkerRequest = { id: number } & WorkerCommand;
export type WorkerReply = { id: number } & (
  | { type: 'PROGRESS'; progress: Progress }
  | { type: 'RESULT'; data: ArchiveData }
  | { type: 'NORMALIZED_RESULT'; data: NormalizedArchive }
  | { type: 'ACTIVITY_RESULT'; data: ActivityReport }
  | { type: 'REPORTS_RESULT'; data: AnalysisReports }
  | { type: 'ERROR'; code: ArchiveErrorCode }
);
