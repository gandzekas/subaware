// background.js — Service Worker for SubAware
// Handles alarms, notifications, and badge updates

const ALARM_NAME = 'subaware-daily-check';

// Create alarm on install
chrome.runtime.onInstalled.addListener(async () => {
  console.log('SubAware installed');
  await chrome.alarms.clear(ALARM_NAME);
  await chrome.alarms.create(ALARM_NAME, {
    delayInMinutes: 1,
    periodInMinutes: 1440 // daily
  });
  await updateBadge();
});

// Listen for alarm
chrome.alarms.onAlarm.addListener(async (alarm) => {
  if (alarm.name === ALARM_NAME) {
    await checkRenewals();
    await updateBadge();
  }
});

// Listen for messages from popup
chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
  if (msg.action === 'forceCheck') {
    checkRenewals().then(() => updateBadge()).then(() => sendResponse({ ok: true }));
    return true; // async
  }
  if (msg.action === 'createAlarm') {
    createSubAlarm(msg.sub).then(() => sendResponse({ ok: true }));
    return true;
  }
  if (msg.action === 'cancelAlarm') {
    cancelSubAlarm(msg.subId).then(() => sendResponse({ ok: true }));
    return true;
  }
  if (msg.action === 'getBadge') {
    updateBadge().then(() => sendResponse({ ok: true }));
    return true;
  }
});

async function createSubAlarm(sub) {
  const alarmName = `sub-${sub.id}`;
  const renewDate = new Date(sub.renewalDate);
  const remindDate = new Date(renewDate);
  remindDate.setDate(remindDate.getDate() - 3);
  // If the 3-remind date is in the past (e.g. just added), fire in 10s for demo
  const now = Date.now();
  const diff = remindDate.getTime() - now;
  if (diff < 0) {
    // Renewal within 3 days — schedule a check soon (min 1 min for MV3)
    await chrome.alarms.create(alarmName, { delayInMinutes: 1 });
  } else {
    // Clamp to minimum 1 minute for MV3
    await chrome.alarms.create(alarmName, { delayInMinutes: Math.max(1, Math.round(diff / 60000)) });
  }
}

async function cancelSubAlarm(subId) {
  const alarmName = `sub-${subId}`;
  await chrome.alarms.clear(alarmName);
}

async function checkRenewals() {
  const data = await chrome.storage.sync.get({ subscriptions: [] });
  const subs = data.subscriptions || [];
  const now = new Date();
  const threeDays = new Date(now);
  threeDays.setDate(threeDays.getDate() + 3);

  const upcoming = subs.filter(s => {
    const rd = new Date(s.renewalDate);
    return rd <= threeDays && rd >= now;
  });

  // Also check overdue
  const overdue = subs.filter(s => {
    const rd = new Date(s.renewalDate);
    return rd < now;
  });

  if (upcoming.length > 0) {
    const names = upcoming.map(s => s.name).join(', ');
    chrome.notifications.create(`renewal-${now.getTime()}`, {
      type: 'basic',
      iconUrl: 'icons/icon128.png',
      title: '🔔 Subscription Renewal Soon!',
      message: `${upcoming.length} subscription(s) renewing within 3 days: ${names}`,
      priority: 2
    });
  }

  if (overdue.length > 0) {
    chrome.notifications.create(`overdue-${now.getTime()}`, {
      type: 'basic',
      iconUrl: 'icons/icon128.png',
      title: '⚠️ Overdue Renewals',
      message: `${overdue.length} subscription(s) have passed their renewal date.`,
      priority: 2
    });
  }
}

async function updateBadge() {
  try {
    const data = await chrome.storage.sync.get({ subscriptions: [] });
    const subs = data.subscriptions || [];
    const now = new Date();
    const threeDays = new Date(now);
    threeDays.setDate(threeDays.getDate() + 3);

    const count = subs.filter(s => {
      const rd = new Date(s.renewalDate);
      return rd >= now && rd <= threeDays;
    }).length;

    if (count > 0) {
      await chrome.action.setBadgeText({ text: String(count) });
      await chrome.action.setBadgeBackgroundColor({ color: '#e74c3c' });
    } else {
      await chrome.action.setBadgeText({ text: '' });
    }
  } catch (e) {
    // context invalidated — ignore
  }
}

// Listen for notification clicks
chrome.notifications.onClicked.addListener((notificationId) => {
  chrome.action.openPopup();
  chrome.notifications.clear(notificationId);
});
