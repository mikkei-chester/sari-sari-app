import { Href, router } from "expo-router";
import { useEffect } from "react";

import { Notifications } from "@/notify";

// When a Sarry reminder is TAPPED, open the screen it's about (its data.route:
// /low-stock, /today, /backup). useLastNotificationResponse also catches the
// tap that OPENED the app.
export default function NotificationTaps() {
  // Expo Go: notifications aren't loaded (see src/notify.ts), nothing to do
  if (Notifications === null) {
    return null;
  }
  return <TapListener />;
}

// Its own component, because a hook can't be skipped with an if
function TapListener() {
  const response = Notifications!.useLastNotificationResponse(); // ! = "not null here", checked above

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
