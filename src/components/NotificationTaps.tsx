import { Href, router } from "expo-router";
import * as Notifications from "expo-notifications";
import { useEffect } from "react";

// When a Sarry reminder is TAPPED, open the screen it's about (its data.route:
// /low-stock, /today, /backup). useLastNotificationResponse also catches the
// tap that OPENED the app.
export default function NotificationTaps() {
  const response = Notifications.useLastNotificationResponse();

  useEffect(() => {
    const route = response?.notification.request.content.data?.route;
    if (typeof route === "string") {
      // A short wait so the app (and the lock screen) is ready first
      const timer = setTimeout(() => router.push(route as Href), 600);
      return () => clearTimeout(timer);
    }
  }, [response]);

  return null;
}
