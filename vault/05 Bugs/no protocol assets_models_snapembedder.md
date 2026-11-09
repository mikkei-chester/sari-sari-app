---
date: 2026-11-01
status: fixed
---
# no protocol: assets_models_snapembedder

## Error message
`java.net.MalformedURLException: no protocol: assets_models_snapembedder` in `HybridAssetLoader`, as "Couldn't get Snap ready", "Couldn't load the Snap model for the camera" and "Couldn't check the camera frame". Mikkei's Error log on 2026-11-01: 198 of the last 200 lines were the camera one, in about 25 seconds, on a release build of 1.7.0.

## Cause
Only in real builds. In Sarry Dev, `require()` of the model gives a web address on the computer. In an APK it gives only a resource name. react-native-fast-tflite 3.0.1 opens it with `URL(path)`, which can't read a name without `file:` or `http:`. So Snap can't load its model in any real build with this code. Scanning barcodes doesn't use the model.

## Fix
`loadSnapModel` copies the model to a real file with `expo-asset` (`Asset.fromModule(...).downloadAsync()`) and passes `{ url: localUri }`. Read in expo-asset's source: a name with no `:` is looked up in the APK's raw resources. A failure is remembered instead of retried on every frame. The Error log counts repeats, so one problem can't push out the others.

Confirmed 2026-11-09: Mikkei's 1.8.0 APK loads the Snap model and Snap works (accuracy and calibration still to check, see [[Snap speed and accuracy]]). Was: open until tested, only a new real build can prove it. Sarry Dev still loads from the computer the first time, so it can only show nothing else broke.

## Lesson
Sarry Dev and a real APK load files differently. Snap has to be tested on a real APK too, before anyone else gets it.
