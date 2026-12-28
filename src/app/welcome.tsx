import { Href, router } from "expo-router";
import { LinearGradient } from "expo-linear-gradient";
import { useSQLiteContext } from "expo-sqlite";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { BackHandler, Image, Keyboard, Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View } from "react-native";
import Animated, { FadeInDown, FadeInRight, useAnimatedStyle, useSharedValue, withTiming } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import Button from "@/components/Button";
import Gradient from "@/components/Gradient";
import Icon from "@/components/Icon";
import Input from "@/components/Input";
import KeyboardSafe from "@/components/KeyboardSafe";
import Logo from "@/components/Logo";
import Mascot, { MascotPose } from "@/components/Mascot";
import PressableScale from "@/components/PressableScale";
import SarryIcon from "@/components/SarryIcon";
import { getSetting, setSetting } from "@/db";
import { CartoonIconName } from "@/icons/cartoonIcons";
import { easeOut, MOVE_MS, popInAfter, stackIn } from "@/motion";
import { useContentWidth } from "@/screenSize";
import { cardShadow, fonts, radius } from "@/theme";
import { Theme, useStyles, useTheme } from "@/useTheme";

// FIRST-TIME SETUP: 3 short pages the first time Sarry opens (Home sends you
// here), and again from Settings → Setup guide. One question per page:
//   0 Welcome: big Sarry with products around her, the store's name
//   1 What do you need? (Simple mode or everything), and where the data lives
//   2 Add your first item: scan, type it in, or pick from the common list
// (2026-12-28, was 2 fuller pages: vault/02 Decisions/Onboarding - one question per page.)
// The language and the PIN are in Settings and in "Finish setting up Sarry".
// Skip works on every page. Finishing (or skipping) saves "setup_done" = 1,
// so it doesn't come back by itself.
const PAGE_COUNT = 3;

// The products that pop up around Sarry, one after another. Made-up packs, no
// real brands. `top` = how far down her picture area (0 = top, 1 = bottom).
const PRODUCTS = [
  { picture: require("../../assets/products/chichirya.png"), side: "left", top: 0.1, tilt: "-10deg" },
  { picture: require("../../assets/products/kape.png"), side: "right", top: 0.16, tilt: "9deg" },
  { picture: require("../../assets/products/sardinas.png"), side: "left", top: 0.56, tilt: "7deg" },
  { picture: require("../../assets/products/pancit.png"), side: "right", top: 0.6, tilt: "-8deg" },
] as const;

export default function WelcomeScreen() {
  const { colors, font, simpleMode, setSimpleMode } = useTheme();
  const styles = useStyles(makeStyles);
  const { t } = useTranslation();
  const db = useSQLiteContext();
  const insets = useSafeAreaInsets();
  const { height } = useWindowDimensions();
  const width = useContentWidth();

  const [page, setPage] = useState(0);
  const [storeName, setStoreName] = useState("");
  // Typing the name: Sarry gets small, so the box stays above the keyboard
  const [typing, setTyping] = useState(false);

  // Fill in the store name if there already is one (opened from Settings)
  useEffect(() => {
    getSetting(db, "store_name")
      .then((saved) => setStoreName(saved ?? ""))
      .catch((error) => console.log("Couldn't load the store name:", error));
  }, []);

  useEffect(() => {
    const showing = Keyboard.addListener("keyboardDidShow", () => setTyping(true));
    const hiding = Keyboard.addListener("keyboardDidHide", () => setTyping(false));
    return () => {
      showing.remove();
      hiding.remove();
    };
  }, []);

  // The phone's Back button goes to the page before (on page 0 it leaves, as usual)
  useEffect(() => {
    const subscription = BackHandler.addEventListener("hardwareBackPress", () => {
      if (page === 0) {
        return false; // false = not handled here, so Android goes back
      }
      setPage(page - 1);
      return true;
    });
    return () => subscription.remove();
  }, [page]);

  // The progress bar slides to its new length (0 to 1)
  const progress = useSharedValue(0);
  useEffect(() => {
    progress.value = withTiming((page + 1) / PAGE_COUNT, { duration: MOVE_MS, easing: easeOut });
  }, [page]);
  const progressStyle = useAnimatedStyle(() => ({ width: `${progress.value * 100}%` }));

  // Done (or Skip): save what was typed, remember that setup is done, then
  // go back to Home, or straight on to `next` (Add item, Essentials).
  // router.replace = this screen is swapped for the next one, so Back from
  // there goes to Home, not here again.
  async function finish(next?: Href) {
    try {
      const clean = storeName.trim();
      if (clean !== "") {
        await setSetting(db, "store_name", clean);
      }
      await setSetting(db, "setup_done", "1");
      // Later / Skip = no first item yet. Tell Home to offer the tour once,
      // even though the store is empty (Home clears this after asking).
      // When Add item / Essentials follow, the tour is offered after the
      // first product as before.
      if (next === undefined) {
        await setSetting(db, "tour_offer_pending", "1");
      }
    } catch (error) {
      console.log("Couldn't save the setup:", error);
    }
    if (next !== undefined) {
      router.replace(next);
    } else {
      router.back();
    }
  }

  // "What do you need?": Just selling = Simple mode on (hides reports,
  // puhunan, tubo), Everything = off. Changes at once, like in Settings.
  const needs: { simple: boolean; icon: CartoonIconName; tint: string; title: string; text: string }[] = [
    { simple: true, icon: "sell", tint: colors.greenBg, title: t("welcome.simpleTitle"), text: t("welcome.simpleText") },
    { simple: false, icon: "report", tint: colors.yellowBg, title: t("welcome.fullTitle"), text: t("welcome.fullText") },
  ];

  // The 3 ways to add the first item. The first one is the green one.
  const ways: { icon: CartoonIconName; title: string; text: string; next: Href }[] = [
    { icon: "scan", title: t("welcome.scanTitle"), text: t("welcome.scanText"), next: "/add" },
    {
      icon: "add-product",
      title: t("welcome.typeTitle"),
      text: t("welcome.typeText"),
      next: { pathname: "/add", params: { typeIt: "1" } }, // straight to the name, no camera
    },
    { icon: "essentials", title: t("welcome.commonTitle"), text: t("welcome.commonText"), next: "/essentials" },
  ];

  // The 3 "how selling works" lines, under the ways
  const tips: { icon: CartoonIconName; title: string; text: string }[] = [
    { icon: "scan", title: t("welcome.tipScanTitle"), text: t("welcome.tipScanText") },
    { icon: "sell", title: t("welcome.tipTapTitle"), text: t("welcome.tipTapText") },
    { icon: "utang", title: t("welcome.tipUtangTitle"), text: t("welcome.tipUtangText") },
  ];

  // Sarry's picture area on page 0: 42% of the screen, less on a short phone
  // (so the words under it still fit), and never huge
  const share = height < 640 ? 0.32 : 0.42;
  const sceneHeight = typing ? 120 : Math.min(370, Math.round(height * share));

  return (
    <LinearGradient colors={[colors.glowTop, colors.background]} locations={[0, 0.6]} style={styles.flex1}>
      <KeyboardSafe style={{ paddingTop: insets.top + 8, paddingBottom: insets.bottom + 12 }}>
        {/* Page 0: the logo. After that: back, how far along, Skip */}
        <View style={styles.topRow}>
          {page === 0 ? (
            <Logo size={20} />
          ) : (
            <>
              <Pressable onPress={() => setPage(page - 1)} hitSlop={14} accessibilityRole="button" accessibilityLabel={t("welcome.back")}>
                <Icon name="arrow-back" size={font(24)} color={colors.green} />
              </Pressable>
              <View
                style={styles.track}
                accessible
                accessibilityLabel={t("welcome.progress", { n: page + 1, total: PAGE_COUNT })}
              >
                <Animated.View style={[styles.trackFill, progressStyle]} />
              </View>
            </>
          )}
          <Pressable onPress={() => finish()} hitSlop={14} accessibilityRole="button">
            <Text style={styles.skip}>{t("welcome.skip")}</Text>
          </Pressable>
        </View>

        {/* key={page}: a new page starts at its top */}
        <ScrollView
          key={page}
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {page === 0 ? (
            <View>
              <View style={[styles.scene, { height: sceneHeight }]}>
                {/* The soft hill she stands on: a very big circle, mostly below the picture */}
                <View
                  style={[
                    styles.hill,
                    { width: width * 2, height: width * 2, borderRadius: width, left: -width / 2, top: sceneHeight - 44 },
                  ]}
                />
                {!typing
                  ? PRODUCTS.map((product, index) => (
                      <Animated.View
                        key={index}
                        entering={popInAfter(180 + index * 90)}
                        style={[styles.product, { top: sceneHeight * product.top }, product.side === "left" ? styles.onLeft : styles.onRight]}
                      >
                        <Image
                          source={product.picture}
                          style={[styles.productPicture, { transform: [{ rotate: product.tilt }] }]}
                          resizeMode="contain"
                          fadeDuration={0}
                          accessible={false}
                        />
                      </Animated.View>
                    ))
                  : null}
                {/* She rises in once, then stays still (no looping on her) */}
                <Animated.View entering={FadeInDown.duration(MOVE_MS).easing(easeOut)}>
                  <Mascot pose="hello" size={sceneHeight - 6} talk={!typing} />
                </Animated.View>
              </View>
              <Text style={[styles.title, styles.centered]}>{t("welcome.helloTitle")}</Text>
              <Text style={[styles.text, styles.centered]}>{t("welcome.helloText")}</Text>
              <Input
                placeholder={t("settings.storeNamePlaceholder")}
                accessibilityLabel={t("settings.storeName")}
                value={storeName}
                onChangeText={setStoreName}
                returnKeyType="done"
              />
              {/* One plain line: Sarry is a list, not a BIR receipt machine */}
              <Text style={[styles.note, styles.centered]}>{t("disclaimer.firstRun")}</Text>
            </View>
          ) : null}

          {page === 1 ? (
            <Animated.View entering={FadeInRight.duration(MOVE_MS)}>
              <SarrySays pose="thinking" title={t("welcome.needsTitle")} text={t("welcome.needsNote")} />
              {needs.map((choice, index) => {
                const chosen = simpleMode === choice.simple;
                return (
                  <Animated.View key={choice.title} entering={stackIn(index + 1)}>
                    <PressableScale
                      style={[styles.card, chosen ? styles.cardOn : null]}
                      onPress={() => setSimpleMode(choice.simple)}
                      accessibilityRole="radio"
                      selected={chosen}
                    >
                      <View style={[styles.bigIcon, { backgroundColor: choice.tint }]}>
                        <SarryIcon name={choice.icon} size={font(42)} />
                      </View>
                      <View style={styles.flex1}>
                        <Text style={styles.cardTitle}>{choice.title}</Text>
                        <Text style={styles.cardText}>{choice.text}</Text>
                      </View>
                      <Icon
                        name={chosen ? "check-circle" : "radio-button-unchecked"}
                        size={font(24)}
                        color={chosen ? colors.green : colors.textMuted}
                      />
                    </PressableScale>
                  </Animated.View>
                );
              })}
              {/* Plain about the data: where it lives, and what that means */}
              <View style={styles.dataBox}>
                <SarryIcon name="backup" size={font(28)} />
                <Text style={[styles.dataText, styles.flex1]}>{t("welcome.dataText")}</Text>
              </View>
            </Animated.View>
          ) : null}

          {page === 2 ? (
            <Animated.View entering={FadeInRight.duration(MOVE_MS)}>
              <SarrySays pose="pointing" title={t("welcome.addTitle")} text={t("welcome.addText")} />
              {ways.map((way, index) => {
                const first = index === 0; // the green one
                const inside = (
                  <>
                    <View style={[styles.wayIcon, first ? styles.wayIconFirst : null]}>
                      <SarryIcon name={way.icon} size={font(30)} />
                    </View>
                    <View style={styles.flex1}>
                      <Text style={[styles.cardTitle, first ? styles.onGreen : null]}>{way.title}</Text>
                      <Text style={[styles.cardText, first ? styles.onGreen : null]}>{way.text}</Text>
                    </View>
                    <Icon name="chevron-right" size={font(24)} color={first ? colors.white : colors.green} />
                  </>
                );
                return (
                  <Animated.View key={way.title} entering={stackIn(index + 1)}>
                    <PressableScale style={styles.way} onPress={() => finish(way.next)}>
                      {first ? (
                        <Gradient tone="green" style={styles.wayInside}>
                          {inside}
                        </Gradient>
                      ) : (
                        <View style={[styles.wayInside, styles.wayPlain]}>{inside}</View>
                      )}
                    </PressableScale>
                  </Animated.View>
                );
              })}

              <Text style={styles.sectionTitle}>{t("welcome.howTitle")}</Text>
              <View style={styles.tips}>
                {tips.map((tip, index) => (
                  <View key={tip.title} style={[styles.tip, index > 0 ? styles.tipLine : null]}>
                    <SarryIcon name={tip.icon} size={font(26)} />
                    <View style={styles.flex1}>
                      <Text style={styles.tipTitle}>{tip.title}</Text>
                      <Text style={styles.cardText}>{tip.text}</Text>
                    </View>
                  </View>
                ))}
              </View>
            </Animated.View>
          ) : null}
        </ScrollView>

        {/* The buttons stay at the bottom, always in view */}
        <View style={styles.footer}>
          {page < PAGE_COUNT - 1 ? (
            <Button
              title={page === 0 ? t("welcome.getStarted") : t("welcome.next")}
              color="green"
              size="big"
              onPress={() => {
                Keyboard.dismiss();
                setPage(page + 1);
              }}
            />
          ) : (
            <TextLink title={t("welcome.later")} onPress={() => finish()} />
          )}
          {/* A new or reset phone: bring the store back from a backup file */}
          {page === 0 && !typing ? <TextLink title={t("welcome.haveBackup")} onPress={() => router.push("/backup")} /> : null}
        </View>
      </KeyboardSafe>
    </LinearGradient>
  );
}

// Sarry on the left, asking the page's question in a bubble
function SarrySays(props: { pose: MascotPose; title: string; text: string }) {
  const styles = useStyles(makeStyles);
  return (
    <View style={styles.says}>
      <Mascot pose={props.pose} size={136} style={styles.saysSarry} />
      <Animated.View entering={popInAfter(100)} style={styles.bubble}>
        <View style={styles.bubbleTail} />
        <Text style={styles.bubbleTitle}>{props.title}</Text>
        <Text style={styles.cardText}>{props.text}</Text>
      </Animated.View>
    </View>
  );
}

// A quiet button: only words, but 48 tall so it's easy to tap
function TextLink(props: { title: string; onPress: () => void }) {
  const styles = useStyles(makeStyles);
  return (
    <Pressable style={({ pressed }) => [styles.link, pressed ? styles.pressed : null]} onPress={props.onPress} accessibilityRole="button">
      <Text style={styles.linkText}>{props.title}</Text>
    </Pressable>
  );
}

function makeStyles({ colors, font }: Theme) {
  return StyleSheet.create({
    flex1: {
      flex: 1,
    },
    topRow: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      gap: 14,
      minHeight: 44,
      paddingHorizontal: 20,
    },
    track: {
      flex: 1,
      height: 10,
      borderRadius: 5,
      backgroundColor: colors.card,
      overflow: "hidden",
    },
    trackFill: {
      height: 10,
      borderRadius: 5,
      backgroundColor: colors.green,
    },
    skip: {
      fontSize: font(15),
      fontFamily: fonts.label,
      color: colors.textSoft,
    },
    content: {
      flexGrow: 1,
      paddingHorizontal: 20,
      paddingBottom: 12,
    },
    // ── Page 0 ──
    scene: {
      marginHorizontal: -20, // the hill goes to the screen's edges
      alignItems: "center",
      justifyContent: "flex-end",
    },
    hill: {
      position: "absolute",
      backgroundColor: colors.background,
    },
    product: {
      position: "absolute",
    },
    onLeft: {
      left: 24,
    },
    onRight: {
      right: 24,
    },
    productPicture: {
      width: 64,
      height: 70,
    },
    title: {
      fontSize: font(26),
      fontFamily: fonts.title,
      color: colors.text,
      marginTop: 14,
    },
    text: {
      fontSize: font(15),
      lineHeight: font(22),
      fontFamily: fonts.body,
      color: colors.textSoft,
      marginTop: 2,
      marginBottom: 14,
    },
    centered: {
      textAlign: "center",
    },
    note: {
      fontSize: font(13),
      lineHeight: font(18),
      fontFamily: fonts.body,
      color: colors.textSoft,
      marginTop: 10,
    },
    // ── Sarry's bubble ──
    says: {
      flexDirection: "row",
      alignItems: "center",
      marginTop: 6,
      marginBottom: 14,
    },
    saysSarry: {
      marginLeft: -14, // her picture has empty space on both sides
    },
    bubble: {
      flex: 1,
      paddingVertical: 14,
      paddingHorizontal: 16,
      borderRadius: radius.large,
      backgroundColor: colors.card,
      ...cardShadow,
    },
    // A small turned square, half behind the bubble, pointing at her
    bubbleTail: {
      position: "absolute",
      left: -6,
      top: "50%",
      width: 14,
      height: 14,
      marginTop: -7,
      borderRadius: 3,
      backgroundColor: colors.card,
      transform: [{ rotate: "45deg" }],
    },
    bubbleTitle: {
      fontSize: font(20),
      lineHeight: font(26),
      fontFamily: fonts.title,
      color: colors.text,
    },
    // ── Page 1: the two answers ──
    card: {
      flexDirection: "row",
      alignItems: "center",
      gap: 14,
      padding: 10,
      paddingRight: 14,
      marginBottom: 10,
      borderRadius: radius.large,
      borderWidth: 2,
      borderColor: colors.card,
      backgroundColor: colors.card,
      ...cardShadow,
    },
    cardOn: {
      borderColor: colors.green,
    },
    bigIcon: {
      width: font(80),
      height: font(80),
      borderRadius: radius.medium,
      alignItems: "center",
      justifyContent: "center",
    },
    cardTitle: {
      fontSize: font(17),
      fontFamily: fonts.label,
      color: colors.text,
    },
    cardText: {
      fontSize: font(13),
      lineHeight: font(18),
      fontFamily: fonts.body,
      color: colors.textSoft,
      marginTop: 2,
    },
    dataBox: {
      flexDirection: "row",
      alignItems: "center",
      gap: 12,
      padding: 14,
      marginTop: 6,
      borderRadius: radius.medium,
      backgroundColor: colors.blueBg,
    },
    dataText: {
      fontSize: font(13),
      lineHeight: font(19),
      fontFamily: fonts.body,
      color: colors.text,
    },
    // ── Page 2: the ways to add, and the tips ──
    way: {
      marginBottom: 8,
      borderRadius: radius.large,
      backgroundColor: colors.card,
      ...cardShadow,
    },
    wayInside: {
      flexDirection: "row",
      alignItems: "center",
      gap: 12,
      minHeight: 64,
      paddingVertical: 8,
      paddingLeft: 10,
      paddingRight: 12,
      borderRadius: radius.large,
    },
    wayPlain: {
      backgroundColor: colors.card,
    },
    wayIcon: {
      width: font(48),
      height: font(48),
      borderRadius: radius.medium,
      backgroundColor: colors.greenBg,
      alignItems: "center",
      justifyContent: "center",
    },
    wayIconFirst: {
      backgroundColor: colors.white, // a cartoon icon on a filled button sits on white
    },
    onGreen: {
      color: colors.white,
    },
    sectionTitle: {
      fontSize: font(15),
      fontFamily: fonts.label,
      color: colors.text,
      marginTop: 10,
      marginBottom: 8,
    },
    tips: {
      paddingHorizontal: 14,
      paddingVertical: 2,
      borderRadius: radius.large,
      backgroundColor: colors.card,
      ...cardShadow,
    },
    tip: {
      flexDirection: "row",
      alignItems: "center",
      gap: 12,
      paddingVertical: 8,
    },
    tipLine: {
      borderTopWidth: 1,
      borderTopColor: colors.dividerLight,
    },
    tipTitle: {
      fontSize: font(15),
      fontFamily: fonts.label,
      color: colors.text,
    },
    // ── The bottom ──
    footer: {
      paddingHorizontal: 20,
      paddingTop: 6,
    },
    link: {
      minHeight: 48,
      alignItems: "center",
      justifyContent: "center",
    },
    linkText: {
      fontSize: font(15),
      fontFamily: fonts.label,
      color: colors.textSoft,
    },
    pressed: {
      opacity: 0.6,
    },
  });
}
