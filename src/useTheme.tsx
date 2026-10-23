// The theme for the whole app: light or dark colors + the text size
// (+ the language setting, saved the same way).
//
// A React CONTEXT shares one value with every screen inside it, without
// passing props through every component:
//   <ThemeProvider>            ← holds the value (in _layout.tsx, around everything)
//     ...any screen...
//       useTheme()             ← reads it, from anywhere inside
// When the value changes (e.g. Settings → Dark), every screen that called
// useTheme() draws itself again with the new colors.
import { useSQLiteContext } from "expo-sqlite";
import { createContext, ReactNode, useContext, useEffect, useMemo, useState } from "react";
import { Appearance, useColorScheme, useWindowDimensions } from "react-native";

import { getSetting, setSetting } from "@/db";
import { setScanSoundOn } from "@/feedback";
import i18n, { LanguageSetting, resolveLanguage } from "@/i18n";
import { Colors, darkColors, lightColors, textScales, TextSize } from "@/theme";

// What the owner picked in Settings
export type ThemeSetting = "system" | "light" | "dark";

// The biggest text can get: our text size setting AND the phone's own font
// size together. 1.6 = 60% bigger than normal; past that, rows and buttons
// start to break on small phones.
const MAX_TEXT_SCALE = 1.6;

// What every screen gets from useTheme()
export type Theme = {
  mode: "light" | "dark"; // what's showing now (System → the phone's choice)
  colors: Colors;
  // font(15) → 15 × the text size setting, rounded. Use it for EVERY fontSize.
  font: (size: number) => number;
  themeSetting: ThemeSetting;
  textSize: TextSize;
  setThemeSetting: (setting: ThemeSetting) => void;
  setTextSize: (size: TextSize) => void;
  // The language is kept here too (same idea: an app-wide setting)
  languageSetting: LanguageSetting;
  setLanguageSetting: (setting: LanguageSetting) => void;
  // Simple mode: hides reports, puhunan/tubo and expenses (Settings)
  simpleMode: boolean;
  setSimpleMode: (on: boolean) => void;
  // Sarry's tips and reactions (the greeting on Home, tap reactions): Settings
  sarryOn: boolean;
  setSarryOn: (on: boolean) => void;
};

// The context itself. `null` until a ThemeProvider gives it a value.
const ThemeContext = createContext<Theme | null>(null);

export function ThemeProvider(props: { children: ReactNode }) {
  const db = useSQLiteContext();
  const [themeSetting, setThemeSettingState] = useState<ThemeSetting>("system");
  const [textSize, setTextSizeState] = useState<TextSize>("normal");
  const [languageSetting, setLanguageState] = useState<LanguageSetting>("system");
  const [simpleMode, setSimpleModeState] = useState(false);
  const [sarryOn, setSarryOnState] = useState(true);

  // The phone's own light/dark choice. It's also changed by
  // Appearance.setColorScheme below, so it always matches what we show.
  const phoneScheme = useColorScheme();

  // Load the saved settings once, when the app starts
  useEffect(() => {
    async function load() {
      try {
        const savedTheme = await getSetting(db, "theme");
        if (savedTheme === "light" || savedTheme === "dark" || savedTheme === "system") {
          setThemeSettingState(savedTheme);
        }
        const savedSize = await getSetting(db, "text_size");
        if (savedSize === "small" || savedSize === "normal" || savedSize === "large" || savedSize === "xlarge") {
          setTextSizeState(savedSize);
        }
        setSimpleModeState((await getSetting(db, "simple_mode")) === "1");
        setSarryOnState((await getSetting(db, "sarry_on")) !== "0");
        // Not a theme setting, but it's loaded here with the others at start
        setScanSoundOn((await getSetting(db, "scan_sound")) !== "0");
        const savedLanguage = await getSetting(db, "language");
        if (savedLanguage === "en" || savedLanguage === "tl" || savedLanguage === "ceb") {
          setLanguageState(savedLanguage);
          i18n.changeLanguage(savedLanguage);
        }
      } catch (error) {
        console.log("Couldn't load the theme settings:", error);
      }
    }
    load();
  }, []);

  // Tell the phone which mode we want, so its own popups (Alert, the
  // keyboard, the date picker…) match: "unspecified" = follow the phone.
  useEffect(() => {
    if (themeSetting === "system") {
      Appearance.setColorScheme("unspecified");
    } else {
      Appearance.setColorScheme(themeSetting);
    }
  }, [themeSetting]);

  // Save + use right away
  function setThemeSetting(setting: ThemeSetting) {
    setThemeSettingState(setting);
    setSetting(db, "theme", setting).catch((error) => console.log("Couldn't save theme:", error));
  }

  function setTextSize(size: TextSize) {
    setTextSizeState(size);
    setSetting(db, "text_size", size).catch((error) => console.log("Couldn't save text size:", error));
  }

  function setLanguageSetting(setting: LanguageSetting) {
    setLanguageState(setting);
    // changeLanguage redraws every screen that uses t()
    i18n.changeLanguage(resolveLanguage(setting));
    setSetting(db, "language", setting).catch((error) => console.log("Couldn't save language:", error));
  }

  function setSarryOn(on: boolean) {
    setSarryOnState(on);
    setSetting(db, "sarry_on", on ? "1" : "0").catch((error) => console.log("Couldn't save Sarry's setting:", error));
  }

  function setSimpleMode(on: boolean) {
    setSimpleModeState(on);
    setSetting(db, "simple_mode", on ? "1" : "0").catch((error) => console.log("Couldn't save simple mode:", error));
  }

  // Work out the mode: the owner's choice, or the phone's for "System"
  let mode: "light" | "dark" = "light";
  if (themeSetting === "dark") {
    mode = "dark";
  } else if (themeSetting === "system" && phoneScheme === "dark") {
    mode = "dark";
  }

  // React Native ALSO makes every text bigger by the phone's own text size
  // (Settings → Display → Font size), `fontScale`: 1 = normal, up to ~2 on
  // some phones. Our Extra large (1.3) × a phone at 2 = 2.6×: layouts break.
  // So the two together never go above MAX_TEXT_SCALE.
  //
  // Auto-fit: on a NARROW screen (width in dp: 360 on many budget phones,
  // 400+ on bigger ones) the same text takes more room, so it's made a bit
  // smaller by itself: under 400 dp → 95%, under 360 dp → 90%.
  const { fontScale, width } = useWindowDimensions();
  let fitToScreen = 1;
  if (width < 360) {
    fitToScreen = 0.9;
  } else if (width < 400) {
    fitToScreen = 0.95;
  }
  const scale = Math.min(textScales[textSize] * fitToScreen, MAX_TEXT_SCALE / fontScale);

  // useMemo: build the theme object again ONLY when one of these changes.
  // Otherwise every screen would think "new theme!" on every redraw.
  const theme = useMemo<Theme>(
    () => ({
      mode,
      colors: mode === "dark" ? darkColors : lightColors,
      font: (size: number) => Math.round(size * scale),
      themeSetting,
      textSize,
      setThemeSetting,
      setTextSize,
      languageSetting,
      setLanguageSetting,
      simpleMode,
      setSimpleMode,
      sarryOn,
      setSarryOn,
    }),
    [mode, scale, themeSetting, textSize, languageSetting, simpleMode, sarryOn]
  );

  return <ThemeContext.Provider value={theme}>{props.children}</ThemeContext.Provider>;
}

// Read the theme from any screen or component:
//   const { colors, font } = useTheme();
export function useTheme(): Theme {
  const theme = useContext(ThemeContext);
  if (theme === null) {
    throw new Error("useTheme() must be used inside <ThemeProvider>.");
  }
  return theme;
}

// Styles that depend on the theme. Write the styles as a function of the theme:
//   function makeStyles({ colors, font }: Theme) {
//     return StyleSheet.create({ title: { color: colors.text, fontSize: font(18) } });
//   }
// and in the screen:
//   const styles = useStyles(makeStyles);
// The styles are made again only when the theme changes.
export function useStyles<T>(makeStyles: (theme: Theme) => T): T {
  const theme = useTheme();
  return useMemo(() => makeStyles(theme), [theme, makeStyles]);
}
