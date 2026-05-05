/**
 * Notification Engine — smart reminders, missed entries, payment alerts.
 *
 * Uses @notifee/react-native for local notifications.
 * All scheduling logic is deterministic and can be re-run on app start.
 */
import notifee, {
  AndroidImportance,
  AndroidVisibility,
  RepeatFrequency,
  type TimestampTrigger,
  TriggerType,
  AuthorizationStatus,
} from '@notifee/react-native';
import { settingsStorage, storageGet, storageSet } from '../database/mmkv';

// ─── Channel IDs ──────────────────────────────────────────────────────────────

export const CHANNELS = {
  REMINDERS: 'wp_reminders',
  PAYMENTS:  'wp_payments',
  SYNC:      'wp_sync',
} as const;

// ─── Notification IDs (static, so we can cancel/update them) ─────────────────

export const NOTIF_IDS = {
  DAILY_REMINDER:    'daily_reminder',
  MISSED_ENTRY:      'missed_entry',
  PAYMENT_DUE:       (jobId: string) => `payment_due_${jobId}`,
  PAYMENT_OVERDUE:   (jobId: string) => `payment_overdue_${jobId}`,
  SYNC_COMPLETE:     'sync_complete',
  GOAL_ACHIEVED:     'goal_achieved',
  WEEKLY_SUMMARY:    'weekly_summary',
} as const;

const NOTIF_STATE_KEY = 'notif:state';

interface NotifState {
  channelsCreated: boolean;
  dailyReminderEnabled: boolean;
  lastMissedCheck: string | null;
}

// ─── Engine ───────────────────────────────────────────────────────────────────

export class NotificationEngine {
  private getState(): NotifState {
    return storageGet<NotifState>(settingsStorage, NOTIF_STATE_KEY, {
      channelsCreated: false,
      dailyReminderEnabled: false,
      lastMissedCheck: null,
    });
  }

  private saveState(state: NotifState): void {
    storageSet(settingsStorage, NOTIF_STATE_KEY, state);
  }

  // ── Bootstrap: setup channels and request permissions ─────────────────────
  async initialize(): Promise<boolean> {
    try {
      const settings = await notifee.requestPermission();
      const granted = settings.authorizationStatus >= AuthorizationStatus.AUTHORIZED;
      if (!granted) return false;

      await this.createChannels();
      this.saveState({ ...this.getState(), channelsCreated: true });
      return true;
    } catch {
      return false;
    }
  }

  private async createChannels(): Promise<void> {
    await notifee.createChannels([
      {
        id: CHANNELS.REMINDERS,
        name: 'Daily Reminders',
        importance: AndroidImportance.HIGH,
        visibility: AndroidVisibility.PUBLIC,
        vibration: true,
        sound: 'default',
      },
      {
        id: CHANNELS.PAYMENTS,
        name: 'Payment Alerts',
        importance: AndroidImportance.HIGH,
        visibility: AndroidVisibility.PUBLIC,
        vibration: true,
        badge: true,
      },
      {
        id: CHANNELS.SYNC,
        name: 'Sync Updates',
        importance: AndroidImportance.LOW,
        visibility: AndroidVisibility.PRIVATE,
      },
    ]);
  }

  // ── Daily reminder ─────────────────────────────────────────────────────────
  async scheduleDailyReminder(hour: number = 21, minute: number = 0): Promise<void> {
    try {
      await notifee.cancelNotification(NOTIF_IDS.DAILY_REMINDER);

      const now = new Date();
      const trigger = new Date();
      trigger.setHours(hour, minute, 0, 0);
      if (trigger <= now) trigger.setDate(trigger.getDate() + 1);

      const timestampTrigger: TimestampTrigger = {
        type: TriggerType.TIMESTAMP,
        timestamp: trigger.getTime(),
        repeatFrequency: RepeatFrequency.DAILY,
      };

      await notifee.createTriggerNotification(
        {
          id: NOTIF_IDS.DAILY_REMINDER,
          title: '📝 Log Today\'s Work',
          body: 'Don\'t forget to record your earnings for today.',
          android: {
            channelId: CHANNELS.REMINDERS,
            smallIcon: 'ic_notification',
            pressAction: { id: 'open_add_entry' },
            importance: AndroidImportance.HIGH,
          },
          ios: { sound: 'default', badgeCount: 1 },
        },
        timestampTrigger,
      );

      this.saveState({ ...this.getState(), dailyReminderEnabled: true });
    } catch (e) {
      console.warn('[NotifEngine] scheduleDailyReminder failed:', e);
    }
  }

  async cancelDailyReminder(): Promise<void> {
    await notifee.cancelNotification(NOTIF_IDS.DAILY_REMINDER);
    this.saveState({ ...this.getState(), dailyReminderEnabled: false });
  }

  // ── Missed entry alert ─────────────────────────────────────────────────────
  async notifyMissedEntry(missedDates: string[]): Promise<void> {
    if (!missedDates.length) return;
    const count = missedDates.length;
    await notifee.displayNotification({
      id: NOTIF_IDS.MISSED_ENTRY,
      title: `⚠️ ${count} Missed ${count === 1 ? 'Entry' : 'Entries'}`,
      body: count === 1
        ? `You haven't logged work for ${missedDates[0]}.`
        : `You haven't logged work for ${count} days. Tap to catch up.`,
      android: {
        channelId: CHANNELS.REMINDERS,
        smallIcon: 'ic_notification',
        pressAction: { id: 'open_dashboard' },
        importance: AndroidImportance.HIGH,
      },
    });
    this.saveState({ ...this.getState(), lastMissedCheck: new Date().toISOString() });
  }

  // ── Payment alerts ─────────────────────────────────────────────────────────
  async notifyPaymentDue(jobId: string, jobName: string, amount: number, symbol: string): Promise<void> {
    await notifee.displayNotification({
      id: NOTIF_IDS.PAYMENT_DUE(jobId),
      title: '💰 Payment Due',
      body: `${jobName} owes you ${symbol}${amount.toLocaleString()}`,
      android: {
        channelId: CHANNELS.PAYMENTS,
        smallIcon: 'ic_notification',
        importance: AndroidImportance.HIGH,
        pressAction: { id: 'open_job' },
      },
    });
  }

  async notifyPaymentReceived(jobName: string, amount: number, symbol: string): Promise<void> {
    await notifee.displayNotification({
      title: '✅ Payment Received',
      body: `${jobName} paid ${symbol}${amount.toLocaleString()}`,
      android: {
        channelId: CHANNELS.PAYMENTS,
        smallIcon: 'ic_notification',
        importance: AndroidImportance.DEFAULT,
      },
    });
  }

  // ── Goal achieved notification ─────────────────────────────────────────────
  async notifyGoalAchieved(symbol: string, amount: number, month: string): Promise<void> {
    await notifee.displayNotification({
      id: NOTIF_IDS.GOAL_ACHIEVED,
      title: '🎉 Monthly Goal Achieved!',
      body: `You\'ve hit your ${month} target of ${symbol}${amount.toLocaleString()}!`,
      android: {
        channelId: CHANNELS.REMINDERS,
        smallIcon: 'ic_notification',
        importance: AndroidImportance.HIGH,
      },
    });
  }

  // ── Weekly summary ─────────────────────────────────────────────────────────
  async scheduleWeeklySummary(): Promise<void> {
    try {
      const now = new Date();
      // Schedule for Sunday evening at 8pm
      const trigger = new Date();
      trigger.setHours(20, 0, 0, 0);
      // Set to next Sunday
      const daysUntilSunday = (7 - trigger.getDay()) % 7 || 7;
      trigger.setDate(trigger.getDate() + daysUntilSunday);

      const timestampTrigger: TimestampTrigger = {
        type: TriggerType.TIMESTAMP,
        timestamp: trigger.getTime(),
      };

      await notifee.createTriggerNotification(
        {
          id: NOTIF_IDS.WEEKLY_SUMMARY,
          title: '📊 Your Weekly Summary',
          body: 'Tap to see your earnings breakdown for this week.',
          android: {
            channelId: CHANNELS.REMINDERS,
            smallIcon: 'ic_notification',
            pressAction: { id: 'open_analytics' },
          },
        },
        timestampTrigger,
      );
    } catch {
      // Non-critical
    }
  }

  // ── Check if permissions granted ──────────────────────────────────────────
  async hasPermission(): Promise<boolean> {
    const settings = await notifee.getNotificationSettings();
    return settings.authorizationStatus >= AuthorizationStatus.AUTHORIZED;
  }

  // ── Cancel all ────────────────────────────────────────────────────────────
  async cancelAll(): Promise<void> {
    await notifee.cancelAllNotifications();
  }
}

export const notificationEngine = new NotificationEngine();
