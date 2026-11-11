import { router } from "expo-router";
import { ReactNode, useEffect, useMemo, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { Modal, Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View } from "react-native";
import Animated, {
  Easing,
  FadeIn,
  FadeInDown,
  Keyframe,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withSequence,
  withTiming,
} from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import Button from "@/components/Button";
import CheckDraw from "@/components/CheckDraw";
import Icon from "@/components/Icon";
import Mascot from "@/components/Mascot";
import Money from "@/components/Money";
import { keyTap, playShutterSound, stampBump, stopShutterSounds, thud } from "@/feedback";
import { easeOutStrong } from "@/motion";
import { cardShadow, fonts, formatPeso, radius } from "@/theme";
import { TomorrowTip } from "@/tomorrowTip";
import { Theme, useStyles, useTheme } from "@/useTheme";

// "Day closed", like the end of a level in a game: the store closes for the
// night, the padlock clicks shut, a SARADO sign hangs on it, and the day's
// numbers tally in one by one. Then one tip for tomorrow, Share and Done.
// Done opens the store again (the Report's Close the day row then shows
// its ✓).
//
// Two looks (LOOK below):
//   "wood":  the classic sari-sari window. A striped awning on top; the
//            wooden window panel swings DOWN on its hinge; a hand-lettered
//            cardboard sign hangs from a nail. (Since 2026-11-05)
//   "metal": the roll-down metal shutter with a red SARADO sign (2026-11-04).
// To go back to the metal shutter, change "wood" to "metal". Nothing else.
const LOOK: "wood" | "metal" = "metal"; // Mikkei 2026-11-05: metal (loves its animation)
//
// It's the ONE moment in Sarry that takes its time (~3 s), because it
// happens once a day. Tap anywhere to skip straight to the end. With
// "Remove animations" on, it opens already finished.
//
// The timeline (ms from opening):
//   0     the panel / shutter starts closing (speeds up, like a real one),
//         with its rattle (sounds only with the Scan sound setting on)
//   520   it lands: clang + a heavy bump (thud); the screen jolts 3 px once,
//         dust puffs out under the rail; it bounces back a little, settles
//   760   the padlock's shackle drops into the lock: click (a tick)
//   900   the sign drops in and settles (one small swing, no wobble)
//   1250  the rows come in, one every 280 ms, each with a small tick;
//         money amounts count up as their row arrives
//   then: drawer matches → a TAMA stamp thumps onto the card's corner;
//   the tip, the buttons, and Sarry (if she's on)
// The sign wears a "DAY 12" sticker: the selling streak, like a game level.

type DayClosedShutterProps = {
  visible: boolean;
  pesos: number; // sales
  items: number; // items sold
  tubo: number | null; // null = don't show (Simple mode, or no puhunan typed)
  best: { name: string; count: number } | null;
  difference: number; // drawer: < 0 short, > 0 over, 0 matches
  tip: TomorrowTip | null;
  dayNumber: number | null; // the selling streak including today (null = no badge)
  showSarry: boolean;
  onShare: () => void;
  onDone: () => void;
};

export default function DayClosedShutter(props: DayClosedShutterProps) {
  return (
    // The Modal only draws its inside while visible, so every opening starts fresh
    <Modal visible={props.visible} transparent statusBarTranslucent animationType="none" onRequestClose={props.onDone}>
      <Shutter {...props} />
    </Modal>
  );
}

const DROP_MS = 520;
const LOCK_AT = 760;
const SIGN_AT = 900;
const ROWS_AT = 1250;
const ROW_GAP = 280;
const OPEN_MS = 260;
const SLAT = 18; // metal: one slat, in px
const RAIL = 22; // metal: the bottom rail's height (without the phone's own bar)
const PLANKS = 6; // wood: how many boards across
const AWNING = 34; // wood: the awning's height under the status bar
const SILL = 26; // wood: the window sill at the bottom
const OPEN_ANGLE = 86; // wood: how far up the panel is swung when open (degrees)

// One line on the card: a label, and what goes on the right
type Row = { key: string; label: string; value: ReactNode };

function Shutter(props: DayClosedShutterProps) {
  const { t } = useTranslation();
  const { colors, font, mode } = useTheme();
  const styles = useStyles(makeStyles);
  const insets = useSafeAreaInsets();
  const { height } = useWindowDimensions();
  const reduceMotion = useReducedMotion();
  const wood = LOOK === "wood";

  // skipped: everything shows at its end (a tap, or "Remove animations")
  const [skipped, setSkipped] = useState(reduceMotion);
  // ready: the buttons can be tapped (they're invisible before)
  const [ready, setReady] = useState(reduceMotion);
  // The timers for the thud, the ticks and "ready", so a skip can stop them
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);

  // closed: 0 = open (out of sight), 1 = closed. bump: the little bounce
  // after landing (0 at rest, 1 = bounced back the most).
  const closed = useSharedValue(reduceMotion ? 1 : 0);
  const bump = useSharedValue(0);
  const panelStyle = useAnimatedStyle(() => {
    if (wood) {
      // Hinged at the top: −86° = swung up flat (open), 0° = hanging down (closed).
      // perspective makes the turn look 3D.
      return {
        transform: [{ perspective: 900 }, { rotateX: `${-OPEN_ANGLE * (1 - closed.value) - 4 * bump.value}deg` }],
      };
    }
    // Metal: slides down from above the screen
    return { transform: [{ translateY: -height * (1 - closed.value) - 8 * bump.value }] };
  });
  // The whole screen's jolt when it lands (px down)
  const jolt = useSharedValue(0);
  const joltStyle = useAnimatedStyle(() => ({ transform: [{ translateY: jolt.value }] }));
  // The padlock's shackle: −7 px = open, 0 = clicked shut
  const shackle = useSharedValue(reduceMotion ? 0 : -7);
  const shackleStyle = useAnimatedStyle(() => ({ transform: [{ translateY: shackle.value }] }));

  const short = props.difference < 0;
  // A day without sales: one kind line instead of a row of zeros
  const quietDay = props.pesos === 0 && props.items === 0;

  // "Thursday, Nov 5"
  const dateText = new Date().toLocaleDateString("en-PH", { weekday: "long", month: "short", day: "numeric" });

  // The card's rows
  const rows: Row[] = [];
  if (quietDay) {
    rows.push({ key: "quiet", label: t("dayClosed.quiet"), value: null });
  } else {
    rows.push({
      key: "sales",
      label: t("dayClosed.sales"),
      value: <Money value={props.pesos} size={18} countUp={!skipped} delayMs={ROWS_AT} smallCents />,
    });
    rows.push({
      key: "items",
      label: t("dayClosed.items"),
      value: <Text style={styles.value}>{props.items}</Text>,
    });
    if (props.tubo !== null) {
      rows.push({
        key: "tubo",
        label: t("dayClosed.tubo"),
        value: (
          <Money
            value={props.tubo}
            size={18}
            color={props.tubo < 0 ? colors.red : colors.green}
            countUp={!skipped}
            delayMs={ROWS_AT + ROW_GAP * rows.length}
            smallCents
          />
        ),
      });
    }
    if (props.best !== null) {
      rows.push({
        key: "best",
        label: t("dayClosed.best"),
        value: (
          <Text style={styles.value} numberOfLines={1}>
            {t("dayClosed.bestValue", { name: props.best.name, count: props.best.count })}
          </Text>
        ),
      });
    }
  }
  // The drawer: green ✓ when it matches, orange when over, red when short
  let drawerValue: ReactNode;
  if (props.difference === 0) {
    drawerValue = (
      <View style={styles.matches}>
        <Text style={[styles.value, { color: colors.green }]}>{t("dayClosed.matches")}</Text>
        <CheckDraw size={20} color={colors.green} delayMs={skipped ? 0 : ROWS_AT + ROW_GAP * rows.length} still={skipped} />
      </View>
    );
  } else if (props.difference > 0) {
    drawerValue = (
      <Text style={[styles.value, { color: colors.orange }]}>
        {t("dayClosed.over", { amount: formatPeso(props.difference) })}
      </Text>
    );
  } else {
    drawerValue = (
      <Text style={[styles.value, { color: colors.red }]}>
        {t("dayClosed.short", { amount: formatPeso(-props.difference) })}
      </Text>
    );
  }
  rows.push({ key: "drawer", label: t("dayClosed.drawer"), value: drawerValue });

  // Drawer matches: the TAMA stamp thumps down after the last row
  const stamped = props.difference === 0;
  const stampAt = ROWS_AT + ROW_GAP * (rows.length - 1) + 320;
  const tipAt = ROWS_AT + ROW_GAP * rows.length + 100 + (stamped ? 250 : 0);
  const buttonsAt = tipAt + (props.tip !== null ? 250 : 0);

  // The sign: falls in from above, swings past once, settles. A Keyframe
  // made for this screen only (its delay would change a shared one).
  const signDrop = useMemo(
    () =>
      new Keyframe({
        0: { opacity: 0, transform: [{ translateY: -160 }, { rotate: "-6deg" }] },
        25: { opacity: 1, transform: [{ translateY: -60 }, { rotate: "-4deg" }] },
        70: { opacity: 1, transform: [{ translateY: 6 }, { rotate: "2deg" }], easing: Easing.in(Easing.quad) },
        100: { opacity: 1, transform: [{ translateY: 0 }, { rotate: "0deg" }], easing: easeOutStrong },
      })
        .duration(380)
        .delay(SIGN_AT),
    []
  );
  const sarryIn = useMemo(
    () =>
      new Keyframe({
        0: { opacity: 0, transform: [{ scale: 0.9 }, { translateY: 12 }] },
        100: { opacity: 1, transform: [{ scale: 1 }, { translateY: 0 }], easing: easeOutStrong },
      })
        .duration(240)
        .delay(buttonsAt),
    []
  );
  // The stamp: comes down big and see-through, presses in a bit, settles.
  // (Every frame lists the same transforms in the same order.)
  const stampDown = useMemo(
    () =>
      new Keyframe({
        0: { opacity: 0, transform: [{ scale: 1.8 }, { rotate: "-10deg" }] },
        60: { opacity: 1, transform: [{ scale: 0.94 }, { rotate: "-10deg" }], easing: Easing.in(Easing.quad) },
        100: { opacity: 1, transform: [{ scale: 1 }, { rotate: "-10deg" }], easing: easeOutStrong },
      })
        .duration(220)
        .delay(stampAt),
    []
  );

  // Play the timeline once, when it opens
  useEffect(() => {
    if (reduceMotion) {
      return;
    }
    // Closes faster and faster (bezier: slow start), then one small bounce
    closed.value = withTiming(1, { duration: DROP_MS, easing: Easing.bezier(0.55, 0, 0.85, 0.35) });
    bump.value = withDelay(
      DROP_MS,
      withSequence(
        withTiming(1, { duration: 70, easing: easeOutStrong }),
        withTiming(0, { duration: 110, easing: Easing.in(Easing.quad) })
      )
    );
    shackle.value = withDelay(LOCK_AT, withTiming(0, { duration: 90, easing: Easing.in(Easing.quad) }));
    // One jolt of the whole screen as it lands (down 3 px, back), no shaking
    jolt.value = withDelay(
      DROP_MS,
      withSequence(
        withTiming(3, { duration: 45, easing: easeOutStrong }),
        withTiming(0, { duration: 90, easing: easeOutStrong })
      )
    );
    playShutterSound("roll");
    timers.current.push(
      setTimeout(() => {
        thud();
        playShutterSound("clang");
      }, DROP_MS)
    );
    timers.current.push(
      setTimeout(() => {
        keyTap();
        playShutterSound("click");
      }, LOCK_AT + 90)
    );
    if (stamped) {
      timers.current.push(setTimeout(stampBump, stampAt + 130));
    }
    for (let i = 0; i < rows.length; i++) {
      timers.current.push(setTimeout(keyTap, ROWS_AT + ROW_GAP * i));
    }
    timers.current.push(setTimeout(() => setReady(true), buttonsAt));
    // Leaving early (back button): stop the timers
    return () => stopTimers();
  }, []);

  function stopTimers() {
    for (const timer of timers.current) {
      clearTimeout(timer);
    }
    timers.current = [];
  }

  // A tap anywhere while it plays: jump to the end
  function skip() {
    if (skipped) {
      return;
    }
    stopTimers();
    stopShutterSounds();
    closed.value = 1;
    bump.value = 0;
    jolt.value = 0;
    shackle.value = 0;
    setSkipped(true);
    setReady(true);
  }

  // Done: the store opens again (panel up / shutter up), then the Report is
  // there. `then` runs after that (the tip opens its screen).
  function open(then?: () => void) {
    stopTimers();
    const ms = reduceMotion ? 0 : OPEN_MS;
    if (!reduceMotion) {
      playShutterSound("roll"); // it rattles going back up too
    }
    closed.value = withTiming(0, { duration: ms, easing: easeOutStrong });
    timers.current.push(
      setTimeout(() => {
        props.onDone();
        if (then !== undefined) {
          then();
        }
      }, ms)
    );
  }

  // The tip as words
  let tipText = "";
  const tip = props.tip;
  if (tip !== null) {
    if (tip.kind === "backupNever") {
      tipText = t("dayClosed.tipBackupNever");
    } else if (tip.kind === "backup") {
      tipText = t("dayClosed.tipBackup", { count: tip.days });
    } else if (tip.kind === "utang") {
      tipText = t("dayClosed.tipUtang", { name: tip.name, amount: formatPeso(tip.amount), count: tip.days });
    } else {
      tipText = t("dayClosed.tipLowStock", { count: tip.count });
    }
  }

  // The padlock (both looks): a U-shaped shackle that drops into the body
  const padlock = (
    <>
      <Animated.View style={[styles.shackle, shackleStyle]} />
      <View style={styles.lockBody}>
        <View style={styles.keyhole} />
      </View>
    </>
  );

  // ── The backdrop: metal slats, or wooden boards ──
  let backdrop: ReactNode;
  if (wood) {
    const boards: number[] = [];
    for (let i = 0; i < PLANKS; i++) {
      boards.push(i);
    }
    backdrop = (
      <View style={[StyleSheet.absoluteFill, styles.planks]} pointerEvents="none">
        {boards.map((i) => (
          <View key={i} style={[styles.plank, { backgroundColor: i % 2 === 0 ? colors.wood : colors.woodLight }]}>
            {/* A few faint grain lines, at different places on each board */}
            <View style={[styles.grain, { left: `${20 + ((i * 17) % 40)}%`, top: "8%", height: "34%" }]} />
            <View style={[styles.grain, { left: `${55 + ((i * 11) % 30)}%`, top: "40%", height: "28%" }]} />
            <View style={[styles.grain, { left: `${30 + ((i * 23) % 35)}%`, top: "72%", height: "20%" }]} />
          </View>
        ))}
      </View>
    );
  } else {
    // Enough slats to cover the screen. Each has a light top edge and a dark
    // groove at the bottom, so the shutter looks like metal, not lined paper.
    const slats: number[] = [];
    for (let i = 0; i < Math.ceil(height / SLAT) + 1; i++) {
      slats.push(i);
    }
    const slatEdge = mode === "dark" ? colors.border : colors.card;
    const slatGroove = mode === "dark" ? colors.background : colors.border;
    backdrop = (
      <View style={StyleSheet.absoluteFill} pointerEvents="none">
        {slats.map((i) => (
          <View key={i} style={[styles.slat, { borderTopColor: slatEdge, borderBottomColor: slatGroove }]} />
        ))}
      </View>
    );
  }

  // ── The bottom: the window sill with the lock on its hasp, or the rail ──
  let bottom: ReactNode;
  if (wood) {
    bottom = (
      <>
        <View style={[styles.sill, { height: SILL + insets.bottom }]} pointerEvents="none" />
        <View style={[styles.lock, { bottom: insets.bottom + SILL - 4 }]} pointerEvents="none">
          <View style={styles.hasp} />
          {padlock}
        </View>
      </>
    );
  } else {
    bottom = (
      <>
        <View style={[styles.rail, { height: RAIL + insets.bottom }]} pointerEvents="none">
          <View style={styles.railTop}>
            <View style={styles.handle} />
            <View style={styles.handle} />
          </View>
        </View>
        <View style={[styles.lock, { bottom: insets.bottom + RAIL - 12 }]} pointerEvents="none">
          {padlock}
        </View>
        {skipped ? null : <Dust bottom={insets.bottom + RAIL} />}
      </>
    );
  }

  // ── The sign: hand-lettered cardboard on a nail, or the red board ──
  let sign: ReactNode;
  if (wood) {
    sign = (
      <View style={styles.signWrap}>
        <View style={styles.nail} />
        <View style={styles.string} />
        <View style={styles.cardboard}>
          <Text style={styles.cardboardText}>{t("dayClosed.sign")}</Text>
          <Text style={styles.cardboardSub}>{t("dayClosed.signSub")}</Text>
          <Text style={styles.cardboardDate}>{dateText}</Text>
        </View>
      </View>
    );
  } else {
    sign = (
      <View style={styles.signWrap}>
        <View style={styles.strings}>
          <View style={styles.metalString} />
          <View style={styles.metalString} />
        </View>
        <View style={[styles.sign, { backgroundColor: colors.red }]}>
          <Text style={styles.signText}>{t("dayClosed.sign")}</Text>
          <Text style={styles.signSub}>{t("dayClosed.signSub")}</Text>
          {/* The streak as a sticker on the sign's corner: "DAY 12" */}
          {props.dayNumber !== null && !quietDay ? (
            <View style={styles.dayBadge}>
              <Text style={styles.dayBadgeText}>{t("dayClosed.dayBadge", { count: props.dayNumber })}</Text>
            </View>
          ) : null}
        </View>
        <Text style={styles.subtitle}>{t("dayClosed.subtitle", { date: dateText })}</Text>
      </View>
    );
  }

  // On wood, the outline Share button gets a card behind it so it reads
  const shareStyle = wood ? [styles.flex1, { backgroundColor: colors.card }] : styles.flex1;
  // Wood: the awning stays put above the panel, which hangs just under it
  const panelTop = wood ? insets.top + AWNING : 0;

  return (
    <Animated.View style={[styles.fill, joltStyle]}>
      <Animated.View style={[styles.panel, { top: panelTop }, wood ? styles.hinge : null, panelStyle]}>
        <Pressable style={styles.fill} onPress={skip} accessibilityLabel={t("dayClosed.skip")} disabled={skipped}>
          {backdrop}
          {bottom}

          {/* key: skipping redraws everything without its entrance animations */}
          <ScrollView
            key={skipped ? "still" : "playing"}
            contentContainerStyle={[
              styles.content,
              {
                paddingTop: wood ? 6 : insets.top + 8,
                paddingBottom: insets.bottom + (wood ? SILL : RAIL) + 40,
              },
            ]}
          >
            {/* Top: (metal) the box it rolls out of; the sign */}
            <View>
              {wood ? null : <View style={styles.housing} />}
              <Animated.View entering={skipped ? undefined : signDrop}>{sign}</Animated.View>
            </View>

            {/* Middle: the day's numbers, with Sarry standing on the card */}
            <View style={styles.card}>
              {stamped ? (
                <Animated.View entering={skipped ? undefined : stampDown} style={styles.stamp} pointerEvents="none">
                  <Text style={styles.stampText}>{t("dayClosed.stamp")} ✓</Text>
                </Animated.View>
              ) : null}
              {props.showSarry ? (
                <Animated.View entering={skipped ? undefined : sarryIn} style={styles.sarry} pointerEvents="none">
                  <Mascot pose={short ? "worried" : "celebrate"} size={80} />
                </Animated.View>
              ) : null}
              {rows.map((row, i) => (
                <Animated.View
                  key={row.key}
                  entering={skipped ? undefined : FadeInDown.delay(ROWS_AT + ROW_GAP * i).duration(220)}
                  style={[styles.row, i === rows.length - 1 ? null : styles.rowLine]}
                >
                  <Text style={row.value === null ? styles.quiet : styles.label}>{row.label}</Text>
                  {row.value === null ? null : <View style={styles.valueBox}>{row.value}</View>}
                </Animated.View>
              ))}
              {short ? (
                <Animated.Text
                  entering={skipped ? undefined : FadeIn.delay(tipAt).duration(200)}
                  style={[styles.hint, { color: colors.red }]}
                >
                  {t("dayClosed.shortHint")}
                </Animated.Text>
              ) : null}
            </View>

            {/* Bottom (thumb zone): one tip for tomorrow, then Share / Done */}
            <View>
              {tip !== null ? (
                <Animated.View entering={skipped ? undefined : FadeInDown.delay(tipAt).duration(220)}>
                  <Pressable
                    style={styles.tip}
                    onPress={() => open(() => router.push(tip.route))}
                    accessibilityRole="button"
                    disabled={!ready}
                  >
                    <View style={styles.flex1}>
                      <Text style={styles.tipTitle}>{t("dayClosed.tipTitle")}</Text>
                      <Text style={styles.tipText}>{tipText}</Text>
                    </View>
                    <Icon name="chevron-right" size={font(22)} color={colors.textMuted} />
                  </Pressable>
                </Animated.View>
              ) : null}
              <Animated.View
                entering={skipped ? undefined : FadeIn.delay(buttonsAt).duration(200)}
                style={styles.buttons}
                pointerEvents={ready ? "auto" : "none"}
              >
                <Button title={t("summary.share")} mIcon="share" color="green" outline style={shareStyle} onPress={props.onShare} />
                <Button title={t("story.done")} color="green" style={styles.flex1} onPress={() => open()} />
              </Animated.View>
              {ready ? null : (
                <Text style={[styles.skip, wood ? { color: colors.cardboard } : null]}>{t("dayClosed.skip")}</Text>
              )}
            </View>
          </ScrollView>
        </Pressable>
      </Animated.View>

      {/* Wood: the striped awning over the window, on top of everything */}
      {wood ? <Awning height={insets.top + AWNING} /> : null}
    </Animated.View>
  );
}

// Dust that puffs out from under the rail when the shutter lands: a few soft
// grey dots drifting outward and up, growing and fading (0.55 s, once).
// [where across the screen (0–1), how far it drifts in px (− = left)]
const PUFFS: [number, number][] = [
  [0.12, -34],
  [0.28, -22],
  [0.4, -12],
  [0.6, 12],
  [0.72, 22],
  [0.88, 34],
];

function Dust(props: { bottom: number }) {
  const { width } = useWindowDimensions();
  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      {PUFFS.map(([across, drift]) => (
        <Puff key={across} left={width * across} bottom={props.bottom - 6} drift={drift} />
      ))}
    </View>
  );
}

function Puff(props: { left: number; bottom: number; drift: number }) {
  const { colors } = useTheme();
  const styles = useStyles(makeStyles);
  const progress = useSharedValue(0);
  useEffect(() => {
    progress.value = withDelay(DROP_MS, withTiming(1, { duration: 550, easing: easeOutStrong }));
  }, []);
  const style = useAnimatedStyle(() => {
    const p = progress.value;
    return {
      // Hidden before the landing (p = 0) and fading out as it drifts
      opacity: p === 0 ? 0 : 0.45 * (1 - p),
      transform: [{ translateX: props.drift * p }, { translateY: -10 * p }, { scale: 0.6 + 0.9 * p }],
    };
  });
  return (
    <Animated.View
      style={[styles.puff, { left: props.left - 9, bottom: props.bottom, backgroundColor: colors.textMuted }, style]}
    />
  );
}

// Green and white stripes with a scalloped edge, like a store's awning.
// It's simply there (only the window under it moves).
const STRIPES = 10;
function Awning(props: { height: number }) {
  const { colors } = useTheme();
  const styles = useStyles(makeStyles);
  const stripes: number[] = [];
  for (let i = 0; i < STRIPES; i++) {
    stripes.push(i);
  }
  return (
    <View style={[styles.awning, { height: props.height }]} pointerEvents="none">
      <View style={styles.stripes}>
        {stripes.map((i) => (
          <View key={i} style={[styles.stripe, { backgroundColor: i % 2 === 0 ? colors.green : colors.card }]} />
        ))}
      </View>
      {/* The scallops: half circles hanging under each stripe */}
      <View style={styles.scallops}>
        {stripes.map((i) => (
          <View key={i} style={styles.scallopSlot}>
            <View style={[styles.scallop, { backgroundColor: i % 2 === 0 ? colors.green : colors.card }]} />
          </View>
        ))}
      </View>
    </View>
  );
}

function makeStyles({ colors, font }: Theme) {
  return StyleSheet.create({
    fill: {
      flex: 1,
    },
    panel: {
      position: "absolute",
      left: 0,
      right: 0,
      bottom: 0,
      backgroundColor: colors.greyBg,
    },
    // Wood: the panel turns on its top edge (the hinge)
    hinge: {
      transformOrigin: "top",
      backgroundColor: colors.wood,
    },

    // ── Metal ──
    slat: {
      height: SLAT,
      borderTopWidth: 1,
      borderBottomWidth: 3,
      backgroundColor: colors.greyBg,
    },
    rail: {
      position: "absolute",
      left: 0,
      right: 0,
      bottom: 0,
      backgroundColor: colors.textMuted,
    },
    railTop: {
      height: RAIL,
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      paddingHorizontal: 40,
    },
    handle: {
      width: 44,
      height: 8,
      borderRadius: 4,
      backgroundColor: colors.textSoft,
    },
    housing: {
      height: 16,
      marginHorizontal: -16,
      backgroundColor: colors.textMuted,
      ...cardShadow,
    },
    strings: {
      flexDirection: "row",
      gap: 120,
      height: 30,
    },
    metalString: {
      width: 2,
      backgroundColor: colors.textMuted,
    },
    sign: {
      alignItems: "center",
      paddingHorizontal: 26,
      paddingVertical: 8,
      borderRadius: radius.small,
      borderWidth: 3,
      borderColor: colors.white,
      ...cardShadow,
    },
    signText: {
      fontSize: font(32),
      fontFamily: fonts.title,
      color: colors.white,
      letterSpacing: 4,
    },
    signSub: {
      fontSize: font(12),
      fontFamily: fonts.label,
      color: colors.white,
      letterSpacing: 1,
    },
    subtitle: {
      marginTop: 10,
      fontSize: font(13),
      fontFamily: fonts.label,
      color: colors.textSoft,
    },

    // ── Wood ──
    planks: {
      flexDirection: "row",
    },
    plank: {
      flex: 1,
      borderRightWidth: 2,
      borderRightColor: colors.woodDark,
    },
    grain: {
      position: "absolute",
      width: 2,
      borderRadius: 1,
      backgroundColor: colors.woodDark,
      opacity: 0.35,
    },
    sill: {
      position: "absolute",
      left: 0,
      right: 0,
      bottom: 0,
      backgroundColor: colors.woodDark,
      borderTopWidth: 3,
      borderTopColor: colors.woodLight,
    },
    // The metal plate the padlock hangs through
    hasp: {
      width: 14,
      height: 26,
      marginBottom: -30,
      borderRadius: 3,
      backgroundColor: colors.textMuted,
    },
    nail: {
      width: 8,
      height: 8,
      borderRadius: 4,
      backgroundColor: colors.woodDark,
    },
    string: {
      width: 2,
      height: 22,
      backgroundColor: colors.marker,
    },
    cardboard: {
      alignItems: "center",
      paddingHorizontal: 22,
      paddingVertical: 10,
      borderRadius: 4,
      backgroundColor: colors.cardboard,
      transform: [{ rotate: "-2deg" }],
      ...cardShadow,
    },
    cardboardText: {
      fontSize: font(34),
      fontFamily: fonts.title,
      color: colors.marker,
      letterSpacing: 3,
    },
    cardboardSub: {
      fontSize: font(14),
      fontFamily: fonts.label,
      color: colors.marker,
    },
    cardboardDate: {
      marginTop: 2,
      fontSize: font(11),
      fontFamily: fonts.body,
      color: colors.marker,
      opacity: 0.75,
    },
    awning: {
      position: "absolute",
      top: 0,
      left: 0,
      right: 0,
    },
    stripes: {
      flex: 1,
      flexDirection: "row",
    },
    stripe: {
      flex: 1,
    },
    scallops: {
      flexDirection: "row",
      height: 10,
      marginTop: -1,
    },
    scallopSlot: {
      flex: 1,
      alignItems: "center",
      overflow: "hidden",
      height: 10,
    },
    scallop: {
      width: "100%",
      height: 20,
      marginTop: -10, // only the bottom half shows
      borderRadius: 10,
    },

    dayBadge: {
      position: "absolute",
      top: -12,
      right: -16,
      paddingHorizontal: 8,
      paddingVertical: 3,
      borderRadius: 6,
      backgroundColor: colors.yellow,
      transform: [{ rotate: "8deg" }],
      ...cardShadow,
    },
    dayBadgeText: {
      fontSize: font(12),
      fontFamily: fonts.title,
      color: colors.marker,
      letterSpacing: 1,
    },
    puff: {
      position: "absolute",
      width: 18,
      height: 18,
      borderRadius: 9,
    },
    stamp: {
      position: "absolute",
      top: -20,
      right: 12,
      zIndex: 2,
      paddingHorizontal: 12,
      paddingVertical: 4,
      borderRadius: 8,
      borderWidth: 3,
      borderColor: colors.green,
      backgroundColor: colors.card,
      transform: [{ rotate: "-10deg" }],
    },
    stampText: {
      fontSize: font(18),
      fontFamily: fonts.title,
      color: colors.green,
      letterSpacing: 2,
    },

    // ── Both ──
    lock: {
      position: "absolute",
      alignSelf: "center",
      alignItems: "center",
    },
    // The U on top of the lock (a box with no bottom border, round on top)
    shackle: {
      width: 18,
      height: 16,
      marginBottom: -4,
      borderWidth: 3,
      borderBottomWidth: 0,
      borderTopLeftRadius: 9,
      borderTopRightRadius: 9,
      borderColor: colors.textSoft,
    },
    lockBody: {
      width: 28,
      height: 22,
      borderRadius: 5,
      backgroundColor: colors.yellow,
      alignItems: "center",
      justifyContent: "center",
      ...cardShadow,
    },
    keyhole: {
      width: 5,
      height: 8,
      borderRadius: 3,
      backgroundColor: colors.text,
    },
    content: {
      flexGrow: 1,
      paddingHorizontal: 16,
      justifyContent: "space-between",
      gap: 18,
    },
    signWrap: {
      alignItems: "center",
    },
    card: {
      marginTop: 56, // room for Sarry standing on the card's top edge
      padding: 16,
      paddingTop: 10,
      borderRadius: radius.large,
      backgroundColor: colors.card,
      ...cardShadow,
    },
    sarry: {
      position: "absolute",
      left: 10,
      top: -74,
    },
    row: {
      flexDirection: "row",
      alignItems: "center",
      minHeight: 44,
      gap: 10,
    },
    rowLine: {
      borderBottomWidth: StyleSheet.hairlineWidth,
      borderBottomColor: colors.divider,
    },
    label: {
      flex: 1,
      fontSize: font(14),
      fontFamily: fonts.body,
      color: colors.textSoft,
    },
    quiet: {
      flex: 1,
      paddingVertical: 6,
      fontSize: font(15),
      fontFamily: fonts.bodyMedium,
      color: colors.text,
    },
    valueBox: {
      maxWidth: "60%",
      alignItems: "flex-end",
    },
    value: {
      fontSize: font(16),
      fontFamily: fonts.money,
      color: colors.text,
    },
    matches: {
      flexDirection: "row",
      alignItems: "center",
      gap: 6,
    },
    hint: {
      marginTop: 8,
      fontSize: font(13),
      fontFamily: fonts.body,
    },
    tip: {
      flexDirection: "row",
      alignItems: "center",
      gap: 10,
      padding: 12,
      marginBottom: 12,
      borderRadius: radius.medium,
      backgroundColor: colors.yellowBg,
    },
    tipTitle: {
      fontSize: font(12),
      fontFamily: fonts.label,
      color: colors.textSoft,
    },
    tipText: {
      marginTop: 2,
      fontSize: font(14),
      fontFamily: fonts.body,
      color: colors.text,
    },
    buttons: {
      flexDirection: "row",
      gap: 10,
    },
    flex1: {
      flex: 1,
    },
    skip: {
      marginTop: 14,
      textAlign: "center",
      fontSize: font(12),
      fontFamily: fonts.label,
      color: colors.textMuted,
    },
  });
}
