import { Href, router } from "expo-router";
import { useSQLiteContext } from "expo-sqlite";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { BackHandler, Image, Keyboard, Pressable, ScrollView, StyleProp, StyleSheet, Text, useWindowDimensions, View, ViewStyle } from "react-native";
import Animated, { FadeInDown, FadeInLeft, FadeInRight } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import Awning from "@/components/Awning";
import Icon from "@/components/Icon";
import Input from "@/components/Input";
import KeyboardSafe from "@/components/KeyboardSafe";
import Logo from "@/components/Logo";
import Mascot from "@/components/Mascot";
import PressableScale from "@/components/PressableScale";
import SarryIcon from "@/components/SarryIcon";
import Sheet from "@/components/Sheet";
import { getSetting, setSetting } from "@/db";
import { sarryAlert } from "@/dialog";
import { CartoonIconName } from "@/icons/cartoonIcons";
import { easeOut, MOVE_MS, popInAfter, stackIn } from "@/motion";
import { fonts, radius } from "@/theme";
import { Theme, useStyles, useTheme } from "@/useTheme";

// FIRST-TIME SETUP: 3 short pages the first time Sarry opens (Home sends you
// here), and again from Settings → Setup guide. One question per page:
//   0 Welcome: Sarry in her store with products around her, the store's name
//   1 What do you need? (Simple mode or everything), and where the data lives
//   2 Add your first item: scan, type it in, or pick from the common list
// (2026-12-28, was 2 fuller pages: vault/02 Decisions/Onboarding - one question per page.)
// The look: big words and big color blocks, with the store in them (an awning on
// top, products on wooden shelves). Decision note: Onboarding look - color blocks in the store.
// The language and the PIN are in Settings and in "Finish setting up Sarry".
// Skip works on every page. Finishing (or skipping) saves "setup_done" = 1,
// so it doesn't come back by itself.
const PAGE_COUNT = 3;

// The products in the pictures (made-up packs, no real brands).
// `ratio` = width ÷ height of the picture.
const PRODUCTS = {
  chichirya: { picture: require("../../assets/products/chichirya.png"), ratio: 0.87 },
  kape: { picture: require("../../assets/products/kape.png"), ratio: 0.73 },
  sardinas: { picture: require("../../assets/products/sardinas.png"), ratio: 0.68 },
  pancit: { picture: require("../../assets/products/pancit.png"), ratio: 1.3 },
  sabon: { picture: require("../../assets/products/sabon.png"), ratio: 1.24 },
  toyo: { picture: require("../../assets/products/toyo.png"), ratio: 0.36 },
};

const COUNTER = 26; // how tall the wooden counter in front of Sarry is

export default function WelcomeScreen() {
  const { colors, font, simpleMode, setSimpleMode } = useTheme();
  const styles = useStyles(makeStyles);
  const { t } = useTranslation();
  const db = useSQLiteContext();
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();

  const [page, setPage] = useState(0);
  // Going back? Then the page slides in from the left instead of the right
  const [goingBack, setGoingBack] = useState(false);
  const [howOpen, setHowOpen] = useState(false); // the "How selling works" sheet
  const [storeName, setStoreName] = useState("");
  // Typing the name: the store gets smaller, so the box stays above the keyboard
  const [typing, setTyping] = useState(false);
  const [pageRoom, setPageRoom] = useState(0); // how tall the part between the awning and the button is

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
      goTo(page - 1);
      return true;
    });
    return () => subscription.remove();
  }, [page]);

  function goTo(next: number) {
    Keyboard.dismiss();
    setGoingBack(next < page);
    setPage(next);
  }
  const slideIn = goingBack ? FadeInLeft.duration(MOVE_MS) : FadeInRight.duration(MOVE_MS);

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
      // Say it, and stay on this page. "Go on anyway" lets them out, so nobody
      // gets stuck in the setup.
      console.error("Couldn't save the setup:", error);
      sarryAlert(t("welcome.saveFailedTitle"), t("welcome.saveFailedText"), [
        { text: t("welcome.goOnAnyway"), onPress: () => leave(next) },
        { text: t("welcome.tryAgain"), onPress: () => finish(next) },
      ]);
      return; // stop here: don't leave yet
    }
    leave(next);
  }

  function leave(next?: Href) {
    if (next !== undefined) {
      router.replace(next);
    } else {
      router.back();
    }
  }

  // "What do you need?": Simple = Simple mode on (hides reports,
  // puhunan, tubo), Everything = off. Changes at once, like in Settings.
  const needs = [
    { simple: true, title: t("welcome.simpleTitle"), text: t("welcome.simpleText") },
    { simple: false, title: t("welcome.fullTitle"), text: t("welcome.fullText") },
  ];

  // Two more ways to add the first item, under the big "Scan a barcode"
  const typeIt: Href = { pathname: "/add", params: { typeIt: "1" } }; // straight to the name, no camera

  // The 3 "how selling works" lines, in their own sheet
  const tips: { icon: CartoonIconName; title: string; text: string }[] = [
    { icon: "scan", title: t("welcome.tipScanTitle"), text: t("welcome.tipScanText") },
    { icon: "sell", title: t("welcome.tipTapTitle"), text: t("welcome.tipTapText") },
    { icon: "utang", title: t("welcome.tipUtangTitle"), text: t("welcome.tipUtangText") },
  ];

  // Sarry's store on page 0 gets the room the words and buttons leave (they grow
  // with the text size), but never tiny or huge
  const room = height - insets.top - insets.bottom - 200 - font(180);
  // While typing, the title and the small note wait, and Sarry gets all the room
  // the question and the box leave (it was a fixed 130, and she became tiny)
  const typingRoom = pageRoom - font(26) - 94;
  const sceneHeight = Math.round(typing ? Math.max(110, Math.min(300, typingRoom)) : Math.max(170, Math.min(410, room)));
  // "Welcome to Sarry!" stays on one line: its letters are about 9 sizes wide
  const helloSize = Math.min(font(34), Math.floor((width - 40) / 9));
  const titleHeight = typing ? 22 : Math.round(helloSize * 1.24) + 28; // 22 = clear of the awning
  const wall = sceneHeight - titleHeight - COUNTER; // from under the title to the counter
  const shelfTop = titleHeight + Math.round(wall * 0.42);
  // A short phone has no room for a shelf: only the 2 packs on the counter, bigger
  const hasShelf = wall >= 130;
  const packHeight = Math.round(wall * (hasShelf ? 0.38 : 0.9));
  const narrow = width < 350; // smaller packs, so they don't touch the words

  return (
    <View style={styles.screen}>
      <KeyboardSafe style={{ paddingBottom: insets.bottom + 12 }}>
        {/* The store's awning, with the top buttons on it */}
        <Awning statusBar={insets.top}>
          {page === 0 ? (
            <View style={styles.pill}>
              <Logo size={15} />
            </View>
          ) : (
            <Pressable
              style={[styles.pill, styles.round]}
              onPress={() => goTo(page - 1)}
              hitSlop={8}
              accessibilityRole="button"
              accessibilityLabel={t("welcome.back")}
            >
              <Icon name="arrow-back" size={24} color={colors.green} />
            </Pressable>
          )}
          {/* How far along: one short bar per page, filled up to this one */}
          <View
            style={[styles.pill, styles.steps]}
            accessible
            accessibilityLabel={t("welcome.progress", { n: page + 1, total: PAGE_COUNT })}
          >
            {[0, 1, 2].map((step) => (
              <View key={step} style={[styles.step, step <= page ? styles.stepOn : null]} />
            ))}
          </View>
          <Pressable style={styles.pill} onPress={() => finish()} hitSlop={8} accessibilityRole="button">
            <Text style={styles.skip}>{t("welcome.skip")}</Text>
          </Pressable>
        </Awning>

        {/* key={page}: a new page starts at its top */}
        <ScrollView
          key={page}
          style={styles.flex1}
          onLayout={(event) => setPageRoom(event.nativeEvent.layout.height)}
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {page === 0 ? (
            <View>
              <View style={[styles.scene, { height: sceneHeight }]}>
                {!typing ? (
                  <Text style={[styles.hello, { fontSize: helloSize, lineHeight: Math.round(helloSize * 1.24) }]} numberOfLines={1} adjustsFontSizeToFit>
                    {t("welcome.helloTitle")}
                  </Text>
                ) : null}
                {!typing && hasShelf ? (
                  <>
                    <View style={[styles.shelf, { top: shelfTop }]} />
                    <Animated.View entering={popInAfter(180)} style={[styles.left, { top: shelfTop - packHeight }]}>
                      <Pack name="chichirya" height={packHeight} />
                    </Animated.View>
                    <Animated.View entering={popInAfter(270)} style={[styles.right, { top: shelfTop - packHeight }]}>
                      <Pack name="kape" height={packHeight} />
                    </Animated.View>
                  </>
                ) : null}
                {/* She rises in once behind the counter, then stays still (no looping on her) */}
                <Animated.View
                  entering={FadeInDown.duration(MOVE_MS).easing(easeOut)}
                  style={[styles.keeper, { top: titleHeight }]}
                >
                  {/* While typing she comes closer: the counter hides more of her, but her face stays big */}
                  <Mascot pose="hello" size={Math.round(wall * (typing ? 2.1 : 1.36))} talk={!typing} />
                </Animated.View>
                <View style={styles.counter} />
                {!typing ? (
                  <>
                    <Animated.View entering={popInAfter(360)} style={[styles.left, styles.onCounter]}>
                      <Pack name="sardinas" height={Math.round(packHeight * 0.95)} />
                    </Animated.View>
                    <Animated.View entering={popInAfter(450)} style={[styles.right, styles.onCounter]}>
                      <Pack name="pancit" height={Math.round(packHeight * 0.72)} />
                    </Animated.View>
                  </>
                ) : null}
              </View>
              <View style={[styles.page, styles.underStore]}>
                <Text style={styles.question}>{t("welcome.helloText")}</Text>
                <Input
                  placeholder={t("settings.storeNamePlaceholder")}
                  placeholderTextColor={colors.textSoft} // darker than usual: easy to read
                  accessibilityLabel={t("settings.storeName")}
                  value={storeName}
                  onChangeText={setStoreName}
                  returnKeyType="done"
                />
                {/* One plain line: Sarry is a list, not a BIR receipt machine */}
                {!typing ? <Text style={styles.note}>{t("disclaimer.firstRun")}</Text> : null}
              </View>
            </View>
          ) : null}

          {page === 1 ? (
            <Animated.View entering={slideIn} style={[styles.page, styles.underAwning]}>
              <Text style={styles.title}>{t("welcome.needsTitle")}</Text>
              <Text style={styles.text}>{t("welcome.needsNote")}</Text>
              {needs.map((choice, index) => {
                const chosen = simpleMode === choice.simple;
                return (
                  <Animated.View key={choice.title} entering={stackIn(index + 1)}>
                    <PressableScale
                      style={[styles.block, choice.simple ? styles.mint : styles.yellow]}
                      onPress={() => setSimpleMode(choice.simple)}
                      accessibilityRole="radio"
                      selected={chosen}
                    >
                      <View style={styles.plank} />
                      {choice.simple ? (
                        <>
                          <Pack name="chichirya" height={narrow ? 82 : 104} style={styles.packBehind} />
                          <Pack name="sardinas" height={narrow ? 78 : 98} style={styles.packFront} />
                        </>
                      ) : (
                        <View style={styles.peek}>
                          <Mascot pose="counting" size={210} />
                        </View>
                      )}
                      <View style={styles.blockWords}>
                        <Text style={styles.blockTitle}>{choice.title}</Text>
                        <Text style={styles.blockText}>{choice.text}</Text>
                        <View style={styles.flex1} />
                        <View style={[styles.tick, chosen ? styles.tickOn : null]}>
                          {chosen ? <Icon name="check" size={18} color={colors.white} /> : null}
                        </View>
                      </View>
                      {/* The green ring, drawn on top so the shelf still reaches the edges */}
                      {chosen ? <View style={styles.ring} pointerEvents="none" /> : null}
                    </PressableScale>
                  </Animated.View>
                );
              })}
              {/* Plain about the data: where it lives, and what that means */}
              <View style={styles.data}>
                <SarryIcon name="backup" size={font(30)} />
                <Text style={[styles.dataText, styles.flex1]}>{t("welcome.dataText")}</Text>
              </View>
            </Animated.View>
          ) : null}

          {page === 2 ? (
            <Animated.View entering={slideIn} style={[styles.page, styles.underAwning]}>
              <Text style={styles.title}>{t("welcome.addTitle")}</Text>
              <Text style={styles.text}>{t("welcome.addText")}</Text>
              {/* The main way: the big green one, with Sarry and her scanner */}
              <Animated.View entering={stackIn(1)}>
                <PressableScale style={[styles.block, styles.scanBlock]} onPress={() => finish("/add")}>
                  <View style={styles.plank} />
                  <View style={styles.peek}>
                    <Mascot pose="scanning" size={250} />
                  </View>
                  <View style={styles.blockWords}>
                    <Text style={[styles.scanTitle, styles.onGreen]}>{t("welcome.scanTitle")}</Text>
                    <Text style={[styles.blockText, styles.onGreen]}>{t("welcome.scanText")}</Text>
                    <View style={styles.flex1} />
                    <View style={styles.goDisc}>
                      <Icon name="chevron-right" size={28} color={colors.storeGreen} />
                    </View>
                  </View>
                </PressableScale>
              </Animated.View>
              <Animated.View entering={stackIn(2)}>
                <PressableScale style={[styles.block, styles.row, styles.yellow]} onPress={() => finish(typeIt)}>
                  <View style={styles.thinPlank} />
                  <Pack name="sabon" height={62} style={styles.packRow} />
                  <Text style={styles.rowTitle}>{t("welcome.typeTitle")}</Text>
                  <Text style={styles.blockText}>{t("welcome.typeText")}</Text>
                </PressableScale>
              </Animated.View>
              <Animated.View entering={stackIn(3)}>
                <PressableScale style={[styles.block, styles.row, styles.mint]} onPress={() => finish("/essentials")}>
                  <View style={styles.thinPlank} />
                  <Pack name="kape" height={70} style={styles.packRowBehind} />
                  <Pack name="toyo" height={76} style={styles.packRowSlim} />
                  <Text style={styles.rowTitle}>{t("welcome.commonTitle")}</Text>
                  <Text style={styles.blockText}>{t("welcome.commonText")}</Text>
                </PressableScale>
              </Animated.View>
              {/* The 3 selling tips are one tap away, so this page has one job */}
              <PressableScale style={styles.how} onPress={() => setHowOpen(true)}>
                <SarryIcon name="sell" size={font(24)} />
                <Text style={[styles.howText, styles.flex1]}>{t("welcome.howTitle")}</Text>
                <Icon name="chevron-right" size={font(24)} color={colors.textSoft} />
              </PressableScale>
            </Animated.View>
          ) : null}
        </ScrollView>

        {/* The buttons stay at the bottom, always in view */}
        <View style={styles.footer}>
          {page < PAGE_COUNT - 1 ? (
            <PressableScale style={styles.mainButton} soft onPress={() => goTo(page + 1)}>
              <Text style={styles.mainButtonText}>{page === 0 ? t("welcome.getStarted") : t("welcome.next")}</Text>
            </PressableScale>
          ) : (
            <TextLink title={t("welcome.later")} onPress={() => finish()} />
          )}
          {/* A new or reset phone: bring the store back from a backup file */}
          {page === 0 && !typing ? <TextLink title={t("welcome.haveBackup")} onPress={() => router.push("/backup")} /> : null}
        </View>
      </KeyboardSafe>

      <Sheet visible={howOpen} title={t("welcome.howTitle")} onClose={() => setHowOpen(false)} scroll>
        {tips.map((tip, index) => (
          <View key={tip.title} style={[styles.tip, index > 0 ? styles.tipLine : null]}>
            <SarryIcon name={tip.icon} size={font(32)} />
            <View style={styles.flex1}>
              <Text style={styles.tipTitle}>{tip.title}</Text>
              <Text style={styles.tipText}>{tip.text}</Text>
            </View>
          </View>
        ))}
      </Sheet>
    </View>
  );
}

// One product picture, as tall as you ask. Only decoration, so screen readers skip it.
function Pack(props: { name: keyof typeof PRODUCTS; height: number; style?: StyleProp<ViewStyle> }) {
  const product = PRODUCTS[props.name];
  return (
    <View style={props.style} pointerEvents="none">
      <Image
        source={product.picture}
        style={{ height: props.height, width: props.height * product.ratio }}
        resizeMode="contain"
        fadeDuration={0}
        accessible={false}
      />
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
    flex1: { flex: 1 },
    screen: { flex: 1, backgroundColor: colors.background },
    // ── On the awning: little signs, so the words are readable on the stripes ──
    pill: {
      minHeight: 40,
      paddingHorizontal: 14,
      borderRadius: 20,
      backgroundColor: colors.card,
      alignItems: "center",
      justifyContent: "center",
    },
    round: { width: 40, paddingHorizontal: 0 },
    steps: { flexDirection: "row", gap: 5, flexShrink: 1 },
    step: { width: 20, height: 6, borderRadius: 3, flexShrink: 1, backgroundColor: colors.border },
    stepOn: { backgroundColor: colors.green },
    skip: { fontSize: font(15), fontFamily: fonts.label, color: colors.text },
    content: { flexGrow: 1, paddingBottom: 12 },
    page: { paddingHorizontal: 20 },
    underStore: { paddingTop: 16 },
    underAwning: { paddingTop: 30 }, // clear of its round edge
    // ── Page 0: Sarry in her store ──
    scene: { backgroundColor: colors.storeWall, overflow: "hidden" },
    hello: {
      fontFamily: fonts.title, // its size is worked out in the screen, to fit one line
      color: colors.text,
      marginTop: 24, // clear of the awning's round edge
      marginHorizontal: 20,
    },
    shelf: {
      position: "absolute",
      left: 0,
      right: 0,
      height: 9,
      backgroundColor: colors.woodLight,
      borderBottomWidth: 3,
      borderBottomColor: colors.woodDark,
    },
    left: { position: "absolute", left: -10 }, // a little past the screen's edge
    right: { position: "absolute", right: -10 },
    keeper: { position: "absolute", left: 0, right: 0, alignItems: "center" },
    counter: {
      position: "absolute",
      left: 0,
      right: 0,
      bottom: 0,
      height: COUNTER,
      backgroundColor: colors.wood,
      borderTopWidth: 7,
      borderTopColor: colors.woodLight,
    },
    onCounter: { bottom: 12, marginHorizontal: 18 },
    question: { fontSize: font(20), lineHeight: font(26), fontFamily: fonts.title, color: colors.text, marginBottom: 10 },
    note: { fontSize: font(14), lineHeight: font(20), fontFamily: fonts.body, color: colors.textSoft, marginTop: 10 },
    // ── Pages 1 and 2 ──
    title: { fontSize: font(30), lineHeight: font(37), fontFamily: fonts.title, color: colors.text },
    text: { fontSize: font(15), lineHeight: font(21), fontFamily: fonts.body, color: colors.textSoft, marginTop: 2, marginBottom: 14 },
    // A big color block: words on the left, a picture standing on a plank at the right
    block: {
      minHeight: 164,
      marginBottom: 12,
      borderRadius: 24,
      overflow: "hidden",
    },
    ring: { position: "absolute", top: 0, left: 0, right: 0, bottom: 0, borderRadius: 24, borderWidth: 3, borderColor: colors.green },
    tick: {
      width: 28,
      height: 28,
      borderRadius: 14,
      borderWidth: 2,
      borderColor: colors.textSoft,
      alignItems: "center",
      justifyContent: "center",
      marginTop: 6,
    },
    tickOn: { backgroundColor: colors.storeGreen, borderColor: colors.storeGreen },
    mint: { backgroundColor: colors.glowTop },
    yellow: { backgroundColor: colors.storeWall },
    blockWords: { flex: 1, width: "57%", paddingLeft: 18, paddingTop: 15, paddingBottom: 24 },
    blockTitle: { fontSize: font(21), lineHeight: font(27), fontFamily: fonts.title, color: colors.text },
    blockText: { fontSize: font(14), lineHeight: font(20), fontFamily: fonts.body, color: colors.text, marginTop: 2 },
    plank: {
      position: "absolute",
      left: 0,
      right: 0,
      bottom: 0,
      height: 14,
      backgroundColor: colors.wood,
      borderTopWidth: 5,
      borderTopColor: colors.woodLight,
    },
    packBehind: { position: "absolute", right: 46, bottom: 11 },
    packFront: { position: "absolute", right: -8, bottom: 9 },
    // Sarry behind the plank: her legs are below it, cut off by this box
    peek: { position: "absolute", right: -42, top: 8, bottom: 14, overflow: "hidden" },
    scanBlock: { minHeight: 190, backgroundColor: colors.storeGreen },
    scanTitle: { fontSize: font(25), lineHeight: font(31), fontFamily: fonts.title },
    onGreen: { color: colors.white },
    goDisc: {
      width: 44,
      height: 44,
      borderRadius: 22,
      backgroundColor: colors.white,
      alignItems: "center",
      justifyContent: "center",
      marginTop: 8,
    },
    row: { minHeight: 92, justifyContent: "center", paddingLeft: 18, paddingRight: 124, paddingTop: 6, paddingBottom: 14 },
    rowTitle: { fontSize: font(18), lineHeight: font(23), fontFamily: fonts.label, color: colors.text },
    thinPlank: { position: "absolute", left: 0, right: 0, bottom: 0, height: 8, backgroundColor: colors.woodLight },
    packRow: { position: "absolute", right: -6, bottom: 6 },
    packRowBehind: { position: "absolute", right: 56, bottom: 6 },
    packRowSlim: { position: "absolute", right: 18, bottom: 6 }, // a slim bottle: all of it shows
    data: { flexDirection: "row", alignItems: "center", gap: 12, marginTop: 4 },
    dataText: { fontSize: font(15), lineHeight: font(21), fontFamily: fonts.body, color: colors.textSoft },
    how: {
      flexDirection: "row",
      alignItems: "center",
      gap: 12,
      minHeight: 48,
      paddingHorizontal: 14,
      borderRadius: radius.large,
      backgroundColor: colors.greyBg,
    },
    howText: { fontSize: font(15), fontFamily: fonts.label, color: colors.text },
    tip: { flexDirection: "row", alignItems: "center", gap: 14, paddingVertical: 12 },
    tipLine: { borderTopWidth: 1, borderTopColor: colors.divider },
    tipTitle: { fontSize: font(16), fontFamily: fonts.label, color: colors.text },
    tipText: { fontSize: font(14), lineHeight: font(20), fontFamily: fonts.body, color: colors.textSoft, marginTop: 2 },
    // ── The bottom ──
    footer: { paddingHorizontal: 20, paddingTop: 6 },
    // One plain green (not the gradient): white words are easy to read on all of it
    mainButton: {
      minHeight: 54,
      borderRadius: 16,
      backgroundColor: colors.storeGreen,
      alignItems: "center",
      justifyContent: "center",
    },
    mainButtonText: { fontSize: font(17), fontFamily: fonts.label, color: colors.white },
    link: { minHeight: 48, alignItems: "center", justifyContent: "center" },
    linkText: { fontSize: font(15), fontFamily: fonts.label, color: colors.textSoft },
    pressed: { opacity: 0.6 },
  });
}
