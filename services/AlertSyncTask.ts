import * as BackgroundFetch from 'expo-background-fetch';
import * as TaskManager from 'expo-task-manager';

import { alertDeliveryService } from './AlertDeliveryService';

const ALERT_SYNC_TASK_NAME = 'background-alert-sync-task';

if (!TaskManager.isTaskDefined(ALERT_SYNC_TASK_NAME)) {
  TaskManager.defineTask(ALERT_SYNC_TASK_NAME, async () => {
    try {
      const syncedCount = await alertDeliveryService.flushPendingAlerts();

      if (syncedCount > 0) {
        return BackgroundFetch.BackgroundFetchResult.NewData;
      }

      return BackgroundFetch.BackgroundFetchResult.NoData;
    } catch {
      return BackgroundFetch.BackgroundFetchResult.Failed;
    }
  });
}

export async function registerAlertSyncTask(): Promise<void> {
  const isRegistered = await TaskManager.isTaskRegisteredAsync(ALERT_SYNC_TASK_NAME);
  if (isRegistered) {
    return;
  }

  await BackgroundFetch.registerTaskAsync(ALERT_SYNC_TASK_NAME, {
    minimumInterval: 60,
    stopOnTerminate: false,
    startOnBoot: true,
  });
}

export async function unregisterAlertSyncTask(): Promise<void> {
  const isRegistered = await TaskManager.isTaskRegisteredAsync(ALERT_SYNC_TASK_NAME);
  if (!isRegistered) {
    return;
  }

  await BackgroundFetch.unregisterTaskAsync(ALERT_SYNC_TASK_NAME);
}
