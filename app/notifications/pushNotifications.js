// Generic fallback for platforms without a dedicated notification module.
// Android and iOS use pushNotifications.native.js; web uses pushNotifications.web.js.
export function configurePushNotifications() {}

export async function registerForPushNotificationsAsync() {
  return null;
}
