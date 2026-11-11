---
date: 2026-10-28
status: fixed
---
# Camera is not active

## Error message
Red error in Sarry Dev (live camera, Scan to sell / Counter Mode):
`androidx.camera.core.CameraControl$OperationCanceledException: Camera is not active`

## Cause
VisionCamera sets zoom (1×) and the flashlight (off) as soon as the camera is set up, and again when flipping front/back. Android's camera often isn't running yet at that moment, so it cancels the request. `LiveScanner` had no `onError`, so VisionCamera's default handler used `console.error`, which the dev build shows as a red error. Harmless: the camera opens anyway, and zoom and flashlight are already at their defaults.

## Fix
`onError={onCameraError}` on the `<Camera>` in `src/components/LiveScanner.tsx`: skip "Camera is not active", `console.log` anything else. JavaScript only, so no new build is needed (tested 2026-10-29).

## Second error: "Camera is disabled, probably due to a device policy!"
Logged (by the new handler) when leaving the app. Cause: the camera had `isActive={true}` always, and Android (9+) blocks the camera for apps that aren't on screen. Fix: `isActive={cameraOn}` = `useIsFocused()` (screen showing) AND `AppState` is `"active"` (app in front). Tested 2026-10-29.

## Lesson
VisionCamera reports problems through `onError`. Without one, every small hiccup becomes a red error. Give native components an error handler that sorts harmless from real.
