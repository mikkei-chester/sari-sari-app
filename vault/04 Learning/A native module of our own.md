---
confidence: 1
topic: react-native
---
# A native module of our own

## In my own words
JavaScript can't do everything on the phone. Reading other apps' notifications needs Android's own language (Kotlin). A **native module** is a small piece of Kotlin that JavaScript can call like normal functions. Expo makes one easy: put it in the `modules/` folder and every build picks it up by itself (**autolinking**). It only exists in real builds and Sarry Dev, never in Expo Go, so the JavaScript side must check that it's there.

## Smallest example
```kotlin
// Kotlin (modules/.../MyModule.kt)
class MyModule : Module() {
  override fun definition() = ModuleDefinition {
    Name("MyModule")
    Function("hello") { name: String -> "Hi $name" }
  }
}
```
```ts
// JavaScript: null when the build doesn't have it (Expo Go)
const my = requireOptionalNativeModule<{ hello(name: string): string }>("MyModule");
const words = my !== null ? my.hello("Sarry") : "not in this build";
```

## Where I used it
- `modules/sarry-wallet-watch/`: a NotificationListenerService that keeps GCash / Maya notifications, and a module with `hasAccess`, `openAccessSettings`, `takePending` and an event for new ones
- `src/walletWatch.ts`: the JavaScript side + reading the words (`parseWalletNote`)

## Gotchas
- A new or changed native module needs a **new build** (Sarry Dev and the APK). Reloading Expo isn't enough.
- An Android **service** (code Android starts by itself) is declared in the module's own `AndroidManifest.xml`.
- Events from native to JavaScript: `Events(...)` + `sendEvent(...)`, started in `OnStartObserving`.
- Check the module exists (`requireOptionalNativeModule`), or Expo Go crashes.
