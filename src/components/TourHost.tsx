import { useEffect, useState } from "react";

import Tour from "@/components/Tour";
import { onTourRequest, TourRequest } from "@/tour";

// Shows the feature tour ON TOP of the whole app, from the root layout (like
// DialogHost). Not in a pop-up window: a pop-up is a separate window that the
// phone places differently (Expo Go vs the installed app), so the lit-up boxes
// landed in the wrong place. Here the tour and the screen share one window,
// so measuring them gives the same ruler.
// Home asks for it: openTour({ steps, scrollBy, onDone }) in src/tour.ts.
export default function TourHost() {
  const [request, setRequest] = useState<TourRequest | null>(null);

  useEffect(() => {
    return onTourRequest(setRequest);
  }, []);

  if (request === null) {
    return null;
  }
  return <Tour visible steps={request.steps} onDone={request.onDone} scrollBy={request.scrollBy} />;
}
