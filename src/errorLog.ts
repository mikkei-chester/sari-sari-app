// Error log for testers: problems are written to a small file on the phone,
// so a problem during real use in the store isn't lost. More → Error log
// shows them and can share them (Messenger, Drive...). Offline, no server.
//
// It's a FILE (not the database) on purpose: it still works when the
// database is the thing that broke.
import Constants from "expo-constants";
import { File, Paths } from "expo-file-system";
import * as Sharing from "expo-sharing";

export type LoggedError = {
  at: string; // when, e.g. "2026-10-28 15:21:07" (phone time)
  message: string; // what happened
  repeats?: number; // how many times in a row (left out = once)
};

const MAX_ENTRIES = 200; // the newest 200 are kept

function logFile(): File {
  return new File(Paths.document, "error-log.json");
}

// The list in memory (null = not read from the file yet)
let entries: LoggedError[] | null = null;

function loadEntries(): LoggedError[] {
  if (entries !== null) {
    return entries;
  }
  try {
    const file = logFile();
    entries = file.exists ? (JSON.parse(file.textSync()) as LoggedError[]) : [];
  } catch {
    entries = []; // a broken file: start again
  }
  return entries;
}

function saveEntries(list: LoggedError[]) {
  const file = logFile();
  if (!file.exists) {
    file.create();
  }
  file.write(JSON.stringify(list));
}

// "2026-10-28 15:21:07" in the phone's time
function nowText(): string {
  const d = new Date();
  const two = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())} ${two(d.getHours())}:${two(d.getMinutes())}:${two(d.getSeconds())}`;
}

// Error objects, strings, anything → readable text
function describe(value: unknown): string {
  if (value instanceof Error) {
    return value.message;
  }
  if (typeof value === "string") {
    return value;
  }
  try {
    return JSON.stringify(value);
  } catch {
    return String(value);
  }
}

// Replace anything in double quotes with "...": customer or product names
// should not leave the phone in a shared log.
function hideNames(text: string): string {
  return text.replace(/"[^"]*"/g, '"..."');
}

// Write one problem down. Never throws (logging must never cause a problem).
export function logError(where: string, error?: unknown) {
  try {
    const list = loadEntries();
    // Scrubbed BEFORE comparing, so repeats of the same problem still merge
    const message = hideNames(error === undefined ? where : `${where} ${describe(error)}`);
    // The same problem again: count it, so one repeating problem can't push
    // every other one out of the log
    const newest = list.length > 0 ? list[list.length - 1] : null;
    if (newest !== null && newest.message === message) {
      newest.at = nowText();
      newest.repeats = (newest.repeats ?? 1) + 1;
      saveEntries(list);
      return;
    }
    list.push({ at: nowText(), message: message });
    // Keep only the newest MAX_ENTRIES
    while (list.length > MAX_ENTRIES) {
      list.shift(); // removes the oldest (the first one)
    }
    saveEntries(list);
  } catch {
    // nothing we can do
  }
}

// Newest first, for the Error log screen
export function getErrorLog(): LoggedError[] {
  return [...loadEntries()].reverse();
}

export function clearErrorLog() {
  entries = [];
  saveEntries([]);
}

// Share the log as a text file (with the app version, to know which build)
export async function shareErrorLog() {
  const lines = getErrorLog().map((entry) => {
    const repeated = entry.repeats !== undefined ? `(${entry.repeats} times) ` : "";
    return `${entry.at}  ${repeated}${entry.message}`;
  });
  const version = Constants.expoConfig?.version ?? "?";
  const text = `Sarry ${version} error log\n\n${lines.join("\n")}\n`;
  const file = new File(Paths.cache, "sarry-error-log.txt");
  if (file.exists) {
    file.delete();
  }
  file.create();
  file.write(text);
  await Sharing.shareAsync(file.uri, { mimeType: "text/plain" });
}

// Start catching problems. Called once, from src/app/_layout.tsx.
let installed = false;

export function installErrorLog() {
  if (installed) {
    return;
  }
  installed = true;

  // 1. Crashes: React Native's global error handler. We write the error
  //    down, then let the old handler do what it always did (red screen in
  //    development, closing the app in a real build).
  // `ErrorUtils` is a global React Native gives every app.
  const errorUtils = (globalThis as any).ErrorUtils;
  if (errorUtils !== undefined) {
    const previous = errorUtils.getGlobalHandler();
    errorUtils.setGlobalHandler((error: unknown, isFatal?: boolean) => {
      logError(isFatal ? "CRASH:" : "Error:", error);
      previous(error, isFatal);
    });
  }

  // 2. console.error, and our own "Couldn't ..." messages: every catch block
  //    in the app logs a line starting with "Couldn't" (e.g. "Couldn't load
  //    products: ..."). The original console.log still runs too.
  const originalLog = console.log;
  console.log = (...args: unknown[]) => {
    originalLog(...args);
    if (typeof args[0] === "string" && args[0].startsWith("Couldn't")) {
      logError(args[0], args[1]);
    }
  };
  const originalError = console.error;
  console.error = (...args: unknown[]) => {
    originalError(...args);
    logError("console.error:", args[0]);
  };
}
