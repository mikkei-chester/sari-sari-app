---
confidence: 1
topic: react-native
---
# Camera and permissions

## In my own words (one or two sentences)
A phone app must ask before using the camera. `useCameraPermissions` tells me if it's allowed and gives a function that shows the "Allow camera?" popup. `CameraView` shows the camera and can read barcodes.

## Smallest example
```tsx
const [permission, requestPermission] = useCameraPermissions();
if (permission === null) return null;               // still checking
if (!permission.granted) return <Button title="Allow" onPress={requestPermission} />;

<CameraView
  barcodeScannerSettings={{ barcodeTypes: ["ean13", "upc_a"] }}
  onBarcodeScanned={(result) => console.log(result.data)}
/>
```

## Where I used it in the app
- `src/app/scan.tsx`: Barcode 1 test screen ([[Store feedback 2026-10-18]])

## Gotchas
- `onBarcodeScanned` fires many times a second. Pass `undefined` to pause after the first code.
- `result.data` is the code as **text** (keep it text; leading zeros matter).
