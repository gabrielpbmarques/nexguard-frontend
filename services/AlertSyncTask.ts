import * as BackgroundFetch from 'expo-background-fetch';
import * as TaskManager from 'expo-task-manager';

import { alertDeliveryService } from './AlertDeliveryService';
import { audioSyncService } from './AudioSyncService';

const ALERT_SYNC_TASK_NAME = 'background-alert-sync-task';

if (!TaskManager.isTaskDefined(ALERT_SYNC_TASK_NAME)) {
  TaskManager.defineTask(ALERT_SYNC_TASK_NAME, async () => {
    try {
      const syncedCount = await alertDeliveryService.flushPendingAlerts();
      await audioSyncService.syncPendingAudios();

      if (syncedCount > 0) {
        return BackgroundFetch.BackgroundFetchResult.NewData;
      }

      return BackgroundFetch.BackgroundFetchResult.NoData;
    } catch {
      return BackgroundFetch.BackgroundFetchResult.Failed;
    }
  });
}
