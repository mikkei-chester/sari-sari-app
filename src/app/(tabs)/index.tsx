import { router, useFocusEffect, useScrollToTop } from "expo-router";
import { useSQLiteContext } from "expo-sqlite";
import { memo, RefObject, useCallback, useDeferredValue, useEffect, useMemo, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { rememberProduct } from "@/peek";
import { BackHandler, FlatList, Image, Pressable, ScrollView, Share, StyleSheet, Text, TextInput, View } from "react-native";
import Animated, {
  FadeIn,
  FadeInDown,
  FadeOut,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withSequence,
  withTiming,
} from "react-native-reanimated";
import { LinearGradient } from "expo-linear-gradient";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { getAlerts } from "@/alerts";
import { ClosedState, getClosedState, openStore, rememberClosedDays } from "@/closed";
import { categoryIcon } from "@/categoryIcon";
import { afterSale } from "@/celebrate";
import { dayTitle } from "@/dates";
import { getMissedDaysToAsk, getStreak } from "@/streak";
import { isStoreCode } from "@/labels";
import { planReminders } from "@/notify";
import { keyTap, scanError } from "@/feedback";
import { autoBackupIfDue } from "@/backup";
import { packWord, RestockPreset, suggestRestock } from "@/packs";
import { needsSetup } from "@/setup";
import { useAppLock } from "@/components/AppLock";
import { TourStep } from "@/components/Tour";
import { closeTour, openTour, setTourTarget } from "@/tour";
import Logo from "@/components/Logo";

import Gradient from "@/components/Gradient";
import Button from "@/components/Button";
import ChangeCalculator from "@/components/ChangeCalculator";
import Input from "@/components/Input";
import Icon, { MIconName } from "@/components/Icon";
import { useAskStartCounter } from "@/components/AppLock";
import LastSaleBar from "@/components/LastSaleBar";
import SarryIcon from "@/components/SarryIcon";
import { CartoonIconName } from "@/icons/cartoonIcons";
import KeyboardSafe from "@/components/KeyboardSafe";
import Money from "@/components/Money";
import EmptyState from "@/components/EmptyState";
import ServiceSheet, { ServicePrefill } from "@/components/ServiceSheet";
import Mascot, { MascotPose } from "@/components/Mascot";
import SarryGreeting, { SarryReaction } from "@/components/SarryGreeting";
import { BubbleKind } from "@/components/SpeechBubble";
import PressableScale from "@/components/PressableScale";
import ProgressBar from "@/components/ProgressBar";
import HoldMenu from "@/components/HoldMenu";
import { usePinGate } from "@/components/PinGate";
import ProductPicker, { PickedItem } from "@/components/ProductPicker";
import { SarrySweeping, usePullRefresh } from "@/components/PullRefresh";
import Sheet from "@/components/Sheet";
import Toast from "@/components/Toast";
import AmountChips from "@/components/AmountChips";
import { announceStockMove, useStockMove } from "@/stockMoves";
import CheckDraw from "@/components/CheckDraw";
import FloatUp from "@/components/FloatUp";
import UnseenPayments from "@/components/UnseenPayments";
import WalletInbox from "@/components/WalletInbox";
import WalletLine from "@/components/WalletLine";
import { TINY_WIDTH, useContentWidth } from "@/screenSize";
import AddChoiceSheet from "@/components/AddChoiceSheet";
import DrawerStartSheet from "@/components/DrawerStartSheet";
import RollText from "@/components/RollText";
import {
  CustomerWithBalance,
  getAllProducts,
  getCustomersWithBalance,
  getRecentSale,
  getSalesByProduct,
  getSalesTotals,
  getSetting,
  getSettings,
  getSnapPhotoCounts,
  getTodayDrawerCount,
  getUsedCategories,
  Product,
  RecentSale,
  restock,
  SalesTotals,
  sell,
  sellPack,
  setFavorite,
  saveReceipt,
  setProductPhoto,
  setReceiptCashGiven,
  setSetting,
  SNAP_MIN,
  undoRestock,
  undoSale,
  deleteService,
  getWalletBalances,
  readDrawerStart,
  WalletBalance,
} from "@/db";
import { HOME_TILES, pickHomeTools, readHomeTools } from "@/homeTools";
import { photoUri, takeProductPhoto } from "@/photos";
import { hasLowWallet } from "@/services";
import { logSpeed } from "@/speedLog";
import { cardShadow, Colors, fonts, formatPeso, parsePeso, radius, tabBarClearance } from "@/theme";
import { Theme, useStyles, useTheme } from "@/useTheme";
import { daysOld, OLD_UTANG_DAYS, shortDate } from "@/utang";
import { sarryAlert, sarryError } from "@/dialog";
import { askPrice, hasNoPrice } from "@/askPrice";
import { productMatches } from "@/search";
import { saveInBackground, waitForSaves } from "@/pendingSave";
import { snapNeedsDevBuild } from "@/snap";
import { showUndo } from "@/undo";

// ─── Small helpers ────────────────────────────────────────────────────

// The soft color pairs used for tiles: a pale background + a strong color
type Tone = "green" | "blue" | "purple" | "yellow" | "red" | "grey" | "teal";

function toneColors(colors: Colors, tone: Tone): { background: string; color: string } {
  if (tone === "green") return { background: colors.greenBg, color: colors.green };
  if (tone === "blue") return { background: colors.blueBg, color: colors.blue };
  if (tone === "purple") return { background: colors.purpleBg, color: colors.purple };
  if (tone === "yellow") return { background: colors.yellowBg, color: colors.orange };
  if (tone === "red") return { background: colors.redBg, color: colors.red };
  if (tone === "teal") return { background: colors.blueBg, color: colors.green };
  return { background: colors.greyBg, color: colors.textSoft };
}

// Each product always gets the same tile color, picked from its name
const TILE_TONES: Tone[] = ["red", "yellow", "blue", "purple", "green", "grey"];

function toneForName(name: string): Tone {
  let sum = 0;
  for (let i = 0; i < name.length; i++) {
    sum = sum + name.charCodeAt(i);
  }
  return TILE_TONES[sum % TILE_TONES.length];
}

// ─── Small parts of the screen ────────────────────────────────────────

// A longer pause between sales than this (45 seconds) starts a new running total
const RUNNING_MS = 45000;
// How many products Home shows (4 rows); the rest are one tap away in See all,
// and search always finds all of them. Home is for today's work, and a store's
// best sellers are most of its sales. Hundreds of cards here made Home slow
// and pushed everything under them out of reach.
const HOME_PRODUCT_LIMIT = 12;
// Under this many products, a store is new: Add Item is the first tile on Home
const NEW_STORE_PRODUCTS = 30;

// The bell button and its red dot. The dot's place is worked out from these
// two sizes (see bellDot in the styles), so changing a size moves the dot too.
const BELL_SIZE = 42;
const BELL_DOT_SIZE = 10;
// From the corner of the bell's inside box to where the dot's top-left must be,
// so the dot's centre is on the rim at 45°: r × (1 − cos 45°) − dot ÷ 2
const bellDotOffset = ((BELL_SIZE - 2) / 2) * (1 - Math.SQRT1_2) - BELL_DOT_SIZE / 2;

// Loose items (ice, kakanin) sold by peso amount: the quick amounts, in pesos
const AMOUNT_CHIPS = [5, 10, 20, 50];

// One of the "Fast operations" tiles: a filled icon in a soft rounded
// square, a name and a short line under it, maybe a count bubble.
// `highlight` = the main one (Fast Sell), drawn in green.
type TileProps = {
  index: number; // its place in the grid, for the fade-in delay
  icon: MIconName;
  cartoon?: CartoonIconName; // Sarry's own cartoon icon (used instead of `icon`)
  title: string;
  subtitle: string;
  tone: Tone;
  count?: number; // shown as a bubble when above 0
  highlight?: boolean;
  advanced?: boolean; // money/report tools: hidden in Simple mode
  // true = no fade-in (inside the More sheet: 12 tiles fading in one by one
  // took about 0.6 s, so the sheet felt slow)
  still?: boolean;
  // true = name only, no small line under it (on Home: the 10 px line was
  // hard to read and made the tiles taller; the More sheet still shows it,
  // and screen readers always say it)
  compact?: boolean;
  // While choosing the Home tools: 1 to 5 = its place on Home, 0 = not chosen
  place?: number;
  onPress: () => void;
};

// One entry in the fast operations list: everything a Tile needs except
// `index` (that comes from its place in the grid).
// Omit<A, "x"> = "type A without the field x".
// `id` = its short name in the "home_tools" setting (never change one: a
// store's saved choice would lose it).
type FastOp = Omit<TileProps, "index"> & { id: string };

// From this hour Home shows the "Close the day" card (until it's done)
const CLOSE_CARD_HOUR = 17; // 5 PM

function Tile(props: TileProps) {
  const { t } = useTranslation();
  const { colors, font } = useTheme();
  const styles = useStyles(makeStyles);
  // Every tile (Home and the All tools sheet) uses one quiet grey for its
  // icon square: the cartoon brings the color, so a tile isn't two layers of
  // color (it was too loud in the dark). The count bubble keeps its own color.
  const tone = toneColors(colors, "grey");
  const showCount = props.count !== undefined && props.count > 0;
  return (
    // The fade-in is on this wrapper; the press-shrink is on the tile inside
    // (Reanimated: two animations must not share one element's transform)
    <Animated.View
      entering={props.still ? undefined : FadeInDown.delay(props.index * 30).duration(260)}
      style={styles.tileOuter}
    >
    <PressableScale
      // Every tile looks the same: the count bubble alone says "look here"
      // (a whole red tile looked like an error), and Fast Sell stands out by
      // its green icon only
      // compact (Home): icon beside the name; the More sheet: icon above
      style={[
        styles.tile,
        props.compact ? styles.tileRow : null,
        props.place !== undefined ? styles.tileChoosing : null,
        props.place !== undefined && props.place > 0 ? styles.tileChosen : null,
      ]}
      onPress={props.onPress}
      accessibilityLabel={
        props.place !== undefined && props.place > 0
          ? t("home.chosenLabel", { name: props.title, place: props.place })
          : `${props.title}, ${props.subtitle}`
      }
    >
      {props.cartoon !== undefined ? (
        <View style={[styles.tileIcon, props.compact ? styles.tileIconSmall : null, { backgroundColor: tone.background }]}>
          <SarryIcon name={props.cartoon} size={font(props.compact ? 23 : 28)} />
        </View>
      ) : props.highlight ? (
        <Gradient tone="green" style={[styles.tileIcon, props.compact ? styles.tileIconSmall : null]}>
          <Icon name={props.icon} size={font(props.compact ? 18 : 21)} color={colors.white} />
        </Gradient>
      ) : (
        <View style={[styles.tileIcon, props.compact ? styles.tileIconSmall : null, { backgroundColor: tone.background }]}>
          <Icon name={props.icon} size={font(props.compact ? 18 : 21)} color={tone.color} />
        </View>
      )}
      {props.place !== undefined && props.place > 0 ? (
        <View style={[styles.countBubble, { backgroundColor: colors.green }]}>
          <Text style={styles.countText}>{props.place}</Text>
        </View>
      ) : null}
      {showCount && props.place === undefined ? (
        <View
          style={[
            styles.countBubble,
            props.compact ? styles.countBubbleCorner : null,
            { backgroundColor: props.tone === "purple" ? colors.purple : colors.red },
          ]}
        >
          <Text style={styles.countText}>{props.count}</Text>
        </View>
      ) : null}
      {/* Beside the icon there's less width: up to 2 lines there */}
      {/* A title with a space ("Low stock") may use 2 lines. A ONE-word title
          ("Restock") stays on 1 line and shrinks a little if it must, so a
          word is never cut in the middle ("Restoc / k"). */}
      <Text
        style={[styles.tileTitle, props.compact ? styles.tileTitleRow : null]}
        numberOfLines={props.compact && props.title.includes(" ") ? 2 : 1}
        adjustsFontSizeToFit={props.compact === true && !props.title.includes(" ")}
        minimumFontScale={0.75}
      >
        {props.title}
      </Text>
      {props.compact ? null : (
        <Text style={styles.tileSubtitle} numberOfLines={1}>
          {props.subtitle}
        </Text>
      )}
    </PressableScale>
    </Animated.View>
  );
}

// The More tile's sheet: every fast operation as the same big tiles.
// It holds its OWN open / closed state ("state colocation"): a state change
// redraws only the component that owns it, so Close is instant instead of
// waiting for all of Home to redraw.
// `openRef`: Home calls openRef.current() to open it. (`?.()` = call it only
// if it's set; it's set as soon as this sheet is on the screen.)
type MoreOpsSheetProps = {
  ops: FastOp[];
  homeIds: string[]; // the tools on Home now, in order
  // Save the chosen tools (null = back to Sarry's own order)
  onChoose: (ids: string[] | null) => void;
  openRef: { current: (() => void) | null };
};

function MoreOpsSheet(props: MoreOpsSheetProps) {
  const styles = useStyles(makeStyles);
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);

  // Choosing the Home tools: the ids picked so far, in order (null = not choosing)
  const [picked, setPicked] = useState<string[] | null>(null);

  useEffect(() => {
    props.openRef.current = () => setOpen(true);
  }, []);

  function close() {
    setOpen(false);
    setPicked(null); // closing without Save keeps Home as it was
  }

  function run(op: FastOp) {
    close();
    op.onPress();
  }

  // Tap while choosing: on Home ⇄ not on Home
  function toggle(id: string) {
    if (picked === null) {
      return;
    }
    if (picked.includes(id)) {
      setPicked(picked.filter((one) => one !== id));
    } else if (picked.length < HOME_TILES) {
      setPicked([...picked, id]);
    } else {
      scanError(); // full: a buzz, and the line on top says what to do
    }
  }

  function save(ids: string[] | null) {
    props.onChoose(ids);
    close();
  }

  if (picked !== null) {
    const full = picked.length === HOME_TILES;
    return (
      <Sheet visible={open} title={t("home.chooseTools")} onClose={close} scroll>
        <Text style={styles.chooseHint}>
          {full ? t("home.chooseFull") : t("home.chooseMore", { count: HOME_TILES - picked.length })}
        </Text>
        <View style={styles.tileGrid}>
          {props.ops.map((op, index) => (
            <Tile
              key={op.id}
              index={index}
              {...op}
              still
              place={picked.indexOf(op.id) + 1} // indexOf gives -1 when it isn't picked → 0
              onPress={() => toggle(op.id)}
            />
          ))}
        </View>
        <Button title={t("home.chooseSave")} color="green" disabled={!full} onPress={() => save(picked)} />
        <Button
          title={t("home.chooseReset")}
          color="grey"
          outline
          style={styles.chooseButton}
          onPress={() => save(null)}
        />
      </Sheet>
    );
  }

  return (
    <Sheet visible={open} title={t("home.allOps")} onClose={close} scroll>
      {/* On top: under 16 tiles nobody would find it */}
      <Button
        title={t("home.chooseTools")}
        color="blue"
        outline
        size="small"
        style={styles.chooseOpen}
        onPress={() => setPicked(props.homeIds)}
      />
      <View style={styles.tileGrid}>
        {props.ops.map((op, index) => (
          <Tile key={op.id} index={index} {...op} still onPress={() => run(op)} />
        ))}
      </View>
    </Sheet>
  );
}

// The menu that pops up when you HOLD a product card. Like MoreOpsSheet it
// keeps its OWN state (which product, where the finger was): holding used to
// redraw all of Home before the menu could show, which made it feel slow.
// Home opens it with openRef.current(product, x, y). The actions live in Home
// (they need the database, the toast…), so Home hands them over in actionsRef,
// refreshed on every redraw so they're never out of date.
type HoldActions = {
  sell: (product: Product, count: number) => void;
  sellPack: (product: Product) => void;
  sellAmount: (product: Product, amount: number) => void;
  restock: (product: Product) => void;
  favorite: (product: Product) => void;
  edit: (product: Product) => void;
  other: (product: Product) => void; // the ⋯ sheet
};

type CardHoldMenuProps = {
  openRef: { current: ((product: Product, x: number, y: number) => void) | null };
  actionsRef: { current: HoldActions | null };
};

function CardHoldMenu(props: CardHoldMenuProps) {
  const { t } = useTranslation();
  // The held product and where the finger was (null = closed)
  const [hold, setHold] = useState<{ product: Product; x: number; y: number } | null>(null);

  useEffect(() => {
    props.openRef.current = (product, x, y) => setHold({ product: product, x: x, y: y });
  }, []);

  const actions = props.actionsRef.current;
  // Closed: HoldMenu still stays on the screen (it draws nothing), so it
  // remembers its height and the next hold shows it without a measuring frame
  if (hold === null || actions === null) {
    return <HoldMenu at={null} title="" quick={[]} items={[]} onClose={() => setHold(null)} />;
  }
  const product = hold.product;

  return (
    <HoldMenu
      at={{ x: hold.x, y: hold.y }}
      title={product.price > 0 ? `${product.name} · ${formatPeso(product.price)}` : product.name}
      onClose={() => setHold(null)}
      quick={
        !product.trackStock
          ? // Loose items (ice, kakanin): sell by peso amount, one tap each
            AMOUNT_CHIPS.map((amount) => ({
              icon: "shopping-cart" as const,
              label: "₱" + amount,
              onPress: () => actions.sellAmount(product, amount),
            }))
          : [1, 5, 10].map((count) => ({
              icon: "shopping-cart" as const, // "as const" = exactly this icon name, not any text
              label: t("hold.sell", { count: count }),
              // Not more than the shelf has
              disabled: product.stock < count,
              onPress: () => actions.sell(product, count),
            }))
      }
      items={[
        // A whole pack at its pack price (only when the product has one)
        ...(product.packPrice !== null && product.packName !== null && product.packSize !== null
          ? [
              {
                icon: "inventory-2" as const,
                cartoon: "sell" as const,
                label: t("hold.sellPack", {
                  pack: packWord(product.packName, 1),
                  count: product.packSize,
                  price: formatPeso(product.packPrice),
                }),
                disabled: product.trackStock && product.stock < product.packSize,
                onPress: () => actions.sellPack(product),
              },
            ]
          : []),
        ...(product.trackStock
          ? [{ icon: "inventory" as const, cartoon: "restock" as const, label: t("hold.restock"), onPress: () => actions.restock(product) }]
          : []),
        {
          icon: product.favorite ? ("star" as const) : ("star-border" as const),
          label: product.favorite ? t("hold.unfavorite") : t("hold.favorite"),
          onPress: () => actions.favorite(product),
        },
        { icon: "edit" as const, label: t("hold.edit"), onPress: () => actions.edit(product) },
        { icon: "more-horiz" as const, label: t("hold.other"), onPress: () => actions.other(product) },
      ]}
    />
  );
}

// A product's picture: the photo, or (no photo / the file is missing, e.g.
// after a restore) its category's cartoon icon on a soft colored tile.
// The tile is a quiet grey; the cartoon is the color.
// size = the width; height = only when it isn't a square (the grid's 4:3)
function Thumb(props: { photo: string | null; name: string; category: string | null; size: number; height?: number }) {
  const { colors } = useTheme();
  const styles = useStyles(makeStyles);
  const [broken, setBroken] = useState(false); // true after the picture failed to load
  const height = props.height ?? props.size;
  const box = { width: props.size, height: height };
  // One quiet grey for every product tile: the category cartoon brings the
  // color. (A different tint per category made a grid of photoless products
  // look like a patchwork; toneForName is no longer used here.)
  const tone = toneColors(colors, "grey");
  if (props.photo !== null && !broken) {
    return (
      // The category's soft color sits UNDER the photo, so while the file is
      // being read the card shows a calm colored tile, never an empty box.
      // fadeDuration 0: the photo shows the moment it's read. Android's own
      // fade is 300 ms (120 before 2026-11-17); while fading, the tiles
      // looked like skeleton boxes when changing pages.
      <View style={[styles.thumb, box, { backgroundColor: tone.background, overflow: "hidden" }]}>
        <Image
          source={{ uri: photoUri(props.photo) }}
          style={box}
          fadeDuration={0}
          onError={() => setBroken(true)}
        />
      </View>
    );
  }
  return (
    <View style={[styles.thumb, box, { backgroundColor: tone.background }]}>
      <SarryIcon name={categoryIcon(props.category)} size={Math.round(Math.min(props.size, height) * 0.62)} />
    </View>
  );
}

// One product card in the 3-per-row grid.
// memo(...) = React skips redrawing this card when its props are the SAME as
// last time. With 500 products, a sale then redraws ONE card, not 500.
// That only works if the props really stay the same: `item` is the same
// object unless that product changed, and onSell / onMore never change
// (see the useCallback + useRef in HomeScreen).
type ProductCardProps = {
  cardRef?: RefObject<View | null>; // only the first card: a feature-tour stop
  item: Product;
  index: number;
  fadeIn: boolean; // true only for the very first cards Home shows
  imageWidth: number; // the picture's width (the card's inside width)
  wide: boolean; // 2 per row (big text) instead of 3
  onSell: (product: Product) => void;
  onMore: (product: Product) => void;
  onHold: (product: Product, x: number, y: number) => void; // x, y = the finger
};

// One pill floating on a card: its id (for React's key), its words, and
// whether it sinks (an undo) instead of rising
type Float = { id: number; text: string; sink: boolean };

// A card's floating pills: a tap that sells adds "−1" (see `sold`); an undo
// or restock done on Home adds "+1" sinking / "+12" rising (stockMoves.ts)
function useFloats(productId: number) {
  const [floats, setFloats] = useState<Float[]>([]);
  function add(text: string, sink: boolean) {
    setFloats((list) => [...list, { id: Date.now() + Math.random(), text: text, sink: sink }]);
  }
  function remove(id: number) {
    setFloats((list) => list.filter((float) => float.id !== id));
  }
  useStockMove(productId, (move) => {
    // Undo: the sale goes back the way it came (grey, sinking in).
    // Restock: new stock arriving (green, rising).
    add("+" + move.amount, move.kind === "undone");
  });
  return { floats: floats, add: add, remove: remove };
}

// What floats up from a card when it sells: "−1" (one fewer on the shelf),
// or the price for a loose item that doesn't count stock ("+₱15")
function soldText(product: Product) {
  if (product.trackStock) {
    return "−1";
  }
  return "+" + formatPeso(product.price);
}

const ProductCard = memo(function ProductCard(props: ProductCardProps) {
  const { colors, font } = useTheme();
  const styles = useStyles(makeStyles);
  const { t } = useTranslation();
  const item = props.item;

  // Loose items (trackStock false) are never low or sold out
  const isLow = item.trackStock && item.stock <= item.lowStockLevel;
  const isSoldOut = item.trackStock && item.stock === 0;

  let stockText = t("home.left", { count: item.stock });
  let stockColor = colors.textSoft;
  if (!item.trackStock) {
    stockText = t("home.loose");
  } else if (isSoldOut) {
    stockText = t("home.out");
    stockColor = colors.red;
  } else if (isLow) {
    stockColor = colors.red;
  }

  // The ✓ that flashes on the picture when the card sells (0 = hidden).
  // It starts on the tap itself, not after the database answers, so the
  // feedback is instant (the toast still confirms the sale).
  const flash = useSharedValue(0);
  const flashStyle = useAnimatedStyle(() => ({
    opacity: flash.value,
    transform: [{ scale: 0.8 + flash.value * 0.2 }],
  }));

  const floats = useFloats(item.id);
  // A new number each sale: the ✓ is drawn again for every tap (key below)
  const [saleCount, setSaleCount] = useState(0);

  function tap() {
    if (!isSoldOut) {
      flash.value = withSequence(
        withTiming(1, { duration: 90 }),
        withDelay(140, withTiming(0, { duration: 200 }))
      );
      setSaleCount((count) => count + 1);
      floats.add(soldText(item), false);
    }
    props.onSell(item);
  }

  // The picture: 4:3, as wide as the card's inside
  const imageHeight = Math.round((props.imageWidth * 3) / 4);

  return (
    // Only the first 12 cards fade in (the first screen), and only the first
    // time. Cards that appear while scrolling or after a chip just show.
    // Fade only, no sliding: a slide that gets cut off leaves a card too low.
    <Animated.View
      ref={props.cardRef}
      collapsable={false}
      entering={props.fadeIn && props.index < 12 ? FadeIn.delay(props.index * 25).duration(260) : undefined}
      style={[styles.gridCard, props.wide ? styles.gridCardWide : null]}
    >
      {/* Tap = sell 1. Hold = the small menu by the finger (Sell 5 / 10,
          Restock, ☆, Edit). ⋯ = the sheet. Scrolling never counts as a tap. */}
      <PressableScale
        style={[styles.gridInner, isSoldOut ? styles.soldOut : null]}
        onPress={tap}
        onLongPress={(event) => props.onHold(item, event.nativeEvent.pageX, event.nativeEvent.pageY)}
        accessibilityLabel={t("home.cardLabel", { name: item.name, price: formatPeso(item.price), stock: stockText })}
      >
        {/* Photo first: the eye finds a product by its picture faster than
            by reading. ⋯ sits on the picture's corner. */}
        <View>
          <Thumb
            photo={item.photo}
            name={item.name}
            category={item.category}
            size={props.imageWidth}
            height={imageHeight}
          />
          <Animated.View style={[styles.soldFlash, flashStyle]} pointerEvents="none">
            <View style={styles.soldFlashDot}>
              {/* key: a new key = a new CheckDraw, so the check draws itself again */}
              <CheckDraw key={saleCount} size={font(26)} color={colors.white} ring={false} />
            </View>
          </Animated.View>
          {floats.floats.map((float) => (
            <FloatUp key={float.id} text={float.text} sink={float.sink} onDone={() => floats.remove(float.id)} />
          ))}
          <Pressable
            style={styles.moreButton}
            onPress={() => props.onMore(item)}
            hitSlop={10}
            accessibilityRole="button"
            accessibilityLabel={t("home.moreOptions", { name: item.name })}
          >
            <Icon name="more-horiz" size={font(16)} color={colors.textSoft} />
          </Pressable>
        </View>
        <Text style={styles.gridName} numberOfLines={2}>
          {item.name}
        </Text>
        {/* marginTop auto (gridBottom): price + stock sit at the bottom, so
            cards in a row line up even when one name takes 2 lines, and a
            short name leaves no empty line in the middle */}
        <View style={styles.gridBottom}>
          {/* adjustsFontSizeToFit: a long price shrinks a little instead of being cut */}
          <Text style={styles.gridPrice} numberOfLines={1} adjustsFontSizeToFit>
            {item.price > 0 ? formatPeso(item.price) : t("priceAsk.setPrice")}
          </Text>
          {/* Rolls to the new number right after a sale ("8 left" → "7 left") */}
          <RollText text={stockText} value={item.stock} style={[styles.gridStock, { color: stockColor }]} numberOfLines={1} />
        </View>
      </PressableScale>
    </Animated.View>
  );
});

// One BIG photo card, 2 per row: the fast grid for items without a barcode
// (the Loose and No barcode chips). A big picture is the quickest way to find
// pandesal or ice candy. No photo yet → a small 📷 to take one right here.
// Tap = sell 1, hold = the small menu (same as the small cards: one meaning
// for "hold" everywhere on Home).
// memo: like ProductCard, only the card that changed redraws.
type PhotoCardProps = {
  item: Product;
  size: number; // the photo's width and height, worked out from the screen
  onSell: (product: Product) => void;
  onMore: (product: Product) => void;
  onHold: (product: Product, x: number, y: number) => void;
  onTakePhoto: (product: Product) => void;
  // How many Snap reference photos it has (see the product screen)
  snapCount: number;
};

const PhotoCard = memo(function PhotoCard(props: PhotoCardProps) {
  const { colors, font } = useTheme();
  const styles = useStyles(makeStyles);
  const { t } = useTranslation();
  const item = props.item;
  const isSoldOut = item.trackStock && item.stock === 0;
  const isLow = item.trackStock && item.stock <= item.lowStockLevel;
  const stockText = !item.trackStock ? t("home.loose") : isSoldOut ? t("home.out") : t("home.left", { count: item.stock });
  // No factory barcode and fewer than SNAP_MIN Snap photos: a small reminder
  const noFactoryCode = item.barcode === null || item.barcode === "" || isStoreCode(item.barcode);
  const needsSnapPhotos = noFactoryCode && props.snapCount < SNAP_MIN;
  const floats = useFloats(item.id);

  function tap() {
    if (!isSoldOut) {
      floats.add(soldText(item), false);
    }
    props.onSell(item);
  }

  return (
    <View style={styles.photoCard}>
      <PressableScale
        style={[styles.gridInner, isSoldOut ? styles.soldOut : null]}
        onPress={tap}
        onLongPress={(event) => props.onHold(item, event.nativeEvent.pageX, event.nativeEvent.pageY)}
        accessibilityLabel={t("home.cardLabel", { name: item.name, price: formatPeso(item.price), stock: stockText })}
      >
        <View>
          <Thumb photo={item.photo} name={item.name} category={item.category} size={props.size} />
          {floats.floats.map((float) => (
            <FloatUp key={float.id} text={float.text} sink={float.sink} onDone={() => floats.remove(float.id)} />
          ))}
          {/* No photo yet: take one right here (like the Catalogue) */}
          {item.photo === null ? (
            <Pressable
              style={styles.cameraButton}
              onPress={() => props.onTakePhoto(item)}
              hitSlop={10}
              accessibilityRole="button"
              accessibilityLabel={`${t("catalogue.noPhoto")}: ${item.name}`}
            >
              <Icon name="add-a-photo" size={font(17)} color={colors.white} />
            </Pressable>
          ) : null}
          {needsSnapPhotos ? (
            <View style={styles.snapBadge}>
              <Text style={styles.snapBadgeText}>
                {t("home.snapPhotos", { count: props.snapCount, min: SNAP_MIN })}
              </Text>
            </View>
          ) : null}
        </View>
        <Text style={styles.photoName} numberOfLines={2}>
          {item.name}
        </Text>
        <View style={styles.photoBottom}>
          <Text style={styles.photoPrice} numberOfLines={1} adjustsFontSizeToFit>
            {item.price > 0 ? formatPeso(item.price) : t("priceAsk.setPrice")}
          </Text>
          <RollText
            text={stockText}
            value={item.stock}
            style={[styles.gridStock, { color: isSoldOut || isLow ? colors.red : colors.textSoft }]}
            numberOfLines={1}
          />
        </View>
      </PressableScale>
    </View>
  );
});

// A filter chip, e.g. "All (124)" or "Low stock (4)"
type ChipProps = {
  label: string;
  tone: "green" | "red" | "grey";
  active: boolean;
  onPress: () => void;
};

function Chip(props: ChipProps) {
  const { colors } = useTheme();
  const styles = useStyles(makeStyles);
  // Chosen: solid color + white text. Not chosen: white with a border
  // (red ones keep a pale red, like the Stitch design).
  const strong = props.tone === "green" ? colors.green : props.tone === "red" ? colors.red : colors.textSoft;
  let background = colors.card;
  if (props.active) {
    background = strong;
  } else if (props.tone === "red") {
    background = colors.redBg;
  }
  return (
    <Pressable
      style={[styles.chip, { backgroundColor: background, borderColor: props.active ? strong : colors.border }]}
      onPress={props.onPress}
      hitSlop={{ top: 6, bottom: 6 }} // up / down only: sideways it would overlap the next chip
      accessibilityRole="button"
      accessibilityState={{ selected: props.active }}
    >
      <Text style={[styles.chipText, { color: props.active ? colors.white : strong }]}>{props.label}</Text>
    </Pressable>
  );
}

// Which products the list shows (the chips above the list)
// nobarcode = no factory barcode (none, or only our printed label code)
type Filter = "all" | "low" | "loose" | "nobarcode";

// ─── The screen ───────────────────────────────────────────────────────

// The main screen ("/"), from the Stitch design "Compact Modern POS & Home"
// (design/stitch/v2/home-compact.png): search + Scan, the money card with
// sales and utang, 8 fast operations, 1-tap staples, then the inventory where
// every product card (2 per row, a grid) can sell a quantity (− 1 + Sell).
// The goal line's percent: rounded (2.8% shows 3%, not 2%), but never "100%"
// before the goal is really reached (99.6% shows 99%).
function goalPercent(sold: number, goal: number): number {
  const percent = Math.round((sold / goal) * 100);
  if (sold < goal && percent >= 100) {
    return 99;
  }
  return percent;
}

// One number on the folded money card: a small label, the amount under it.
// A long amount gets smaller letters instead of being cut off.
type FoldedItem = { label: string; amount: string; badge?: string };

// About how wide a bold amount is, in font sizes: a digit 0.62, a comma or
// dot 0.3, the peso sign and the hidden dots 0.75
function amountWidth(amount: string): number {
  let width = 0;
  for (const letter of amount) {
    if (letter >= "0" && letter <= "9") {
      width += 0.62;
    } else if (letter === "," || letter === ".") {
      width += 0.3;
    } else {
      width += 0.75;
    }
  }
  return width;
}

// Cash, sales and utang on the folded money card. All three share ONE text
// size, the biggest that fits: when each one shrank by itself, ₱0.00 stayed
// big next to a small ₱2,430.00 and they didn't line up.
function FoldedNumbers({ items }: { items: FoldedItem[] }) {
  const { font } = useTheme();
  const styles = useStyles(makeStyles);
  const [room, setRoom] = useState(0); // the row's width, known after it's drawn once

  // Would everything fit at this size? A long label (with "2 due") counts too.
  function fits(size: number): boolean {
    let needed = FOLDED_GAP * (items.length - 1);
    for (const item of items) {
      const labelWidth = (item.label.length + (item.badge ?? "").length) * 0.6 * font(11) + (item.badge !== undefined ? 16 : 0);
      needed += Math.max(amountWidth(item.amount) * size, labelWidth);
    }
    return needed <= room;
  }
  let size = font(15);
  while (room > 0 && size > 9 && !fits(size)) {
    size -= 0.5;
  }

  return (
    <View style={styles.foldedItems} onLayout={(e) => setRoom(e.nativeEvent.layout.width - 6)}>
      {items.map((item) => (
        <View key={item.label} style={styles.foldedItem}>
          <View style={styles.miniLabelRow}>
            <Text style={[styles.miniLabel, styles.flexShrink]} numberOfLines={1}>
              {item.label}
            </Text>
            {item.badge !== undefined ? <Text style={styles.dueBadge}>{item.badge}</Text> : null}
          </View>
          <Text style={[styles.foldedAmount, { fontSize: size }]} numberOfLines={1}>
            {item.amount}
          </Text>
        </View>
      ))}
    </View>
  );
}

// The space between two numbers on the folded card
const FOLDED_GAP = 10;

export default function Index() {
  const { colors, font, simpleMode, textSize } = useTheme();
  const styles = useStyles(makeStyles);
  const { t } = useTranslation();
  // The database opened by SQLiteProvider in _layout.tsx
  const db = useSQLiteContext();

  // React remembers these between renders; set...() replaces them and redraws
  const [products, setProducts] = useState<Product[]>([]);
  // The newest sale from the last 5 minutes, for the Undo bar. null = no bar.
  const [recentSale, setRecentSale] = useState<RecentSale | null>(null);
  // Today's numbers for the money card (null while loading)
  const [today, setToday] = useState<SalesTotals | null>(null);
  // Everyone with their balance (for the utang mini card and the reminder)
  const [customers, setCustomers] = useState<CustomerWithBalance[]>([]);
  // What's typed in the search box, and which chip is chosen
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<Filter>("all");
  // "Hide" on the money card: true = "₱ ••••" instead of the amounts (saved in settings)
  const [hideMoney, setHideMoney] = useState(false);
  // The money card: folded to one row (false) or open (true). Saved in settings.
  const [moneyOpen, setMoneyOpen] = useState(false);
  // What each wallet has (GCash, Maya, Load SIM), for the money card's line
  // This morning's cash in the drawer (null = not typed today)
  const [drawerStart, setDrawerStart] = useState<number | null>(null);
  const [drawerStartOpen, setDrawerStartOpen] = useState(false);
  const [walletBalances, setWalletBalances] = useState<Record<string, WalletBalance>>({});
  // Categories that products use (for the chips), and the chosen one (null = all)
  const [categories, setCategories] = useState<string[]>([]);
  const [categoryFilter, setCategoryFilter] = useState<string | null>(null);
  // The quantity sheet (long-press or ⋯ on a card): which product, how many
  const [qtyProduct, setQtyProduct] = useState<Product | null>(null);
  const [qtyCount, setQtyCount] = useState(1);
  // The grid's order: false = A–Z, true = best sellers first (saved as the
  // "home_sort" setting). salesRank = pieces sold per product id in the
  // last 30 days: { 12: 40 } (missing = 0). It's only read in loadAll (when
  // Home comes into view / pull to refresh), NOT after each sale, so cards
  // never swap places while you're serving customers.
  const [sortBest, setSortBest] = useState(false);
  const [salesRank, setSalesRank] = useState<Record<number, number>>({});
  // Snap reference photos per product id: { 12: 3 } (missing = 0)
  const [snapCounts, setSnapCounts] = useState<Record<number, number>>({});
  // The sheet's "Other amount" box for loose items, as typed
  const [amountText, setAmountText] = useState("");
  // A wrong "Other amount": the box shakes and says why (no popup)
  const [amountBad, setAmountBad] = useState<{ message: string; count: number } | null>(null);
  // The hold menu (CardHoldMenu): how to open it, and what its buttons do
  const openHoldRef = useRef<((product: Product, x: number, y: number) => void) | null>(null);
  const holdActionsRef = useRef<HoldActions | null>(null);
  // Owner PIN before Edit (if one is set)
  const { askPin, pinModal } = usePinGate();
  // The "✓ Sold 2 × Coke" message at the top (null = hidden)
  const [toast, setToast] = useState<string | null>(null);
  // true = reading the database failed: show "Couldn't load · Try again"
  // instead of an empty screen that looks like the products are gone
  const [loadFailed, setLoadFailed] = useState(false);
  // false until the first loadAll is done: until then the list area stays
  // empty (no "No products yet" flash), then everything fades in together
  const [loaded, setLoaded] = useState(false);
  const [toastTone, setToastTone] = useState<"success" | "error">("success");
  // This customer's total so far, for the Last sale strip (null = only 1 sale)
  const [stripTotal, setStripTotal] = useState<number | null>(null);
  // Sales close together, added up for the toast (a ref: it never redraws by itself)
  const askStartCounter = useAskStartCounter(askPin);
  // `ids` = the sale ids of this customer's taps, kept so Sukli can group them into a receipt
  const runningRef = useRef({ total: 0, count: 0, at: 0, lastAmount: 0, ids: [] as number[] });
  // The Sukli sheet opened from the Last sale bar: its total, and the cash typed in it
  const [sukliOpen, setSukliOpen] = useState(false);
  const [sukliTotal, setSukliTotal] = useState(0);
  const [sukliGiven, setSukliGiven] = useState<number | null>(null);
  // The waiting refresh after a sale (see refreshAfterSale)
  const refreshTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  // The last-sale pill's × : the sale it was closed for (a newer sale shows it again)
  // Cards fade in only the first time Home shows products. After that (a chip,
  // a search) they just appear: replaying the fade on every chip felt slow.
  // A ref, not state: changing it must not redraw the screen.
  const cardsFadedIn = useRef(false);
  // Today's sales goal from Settings (null = no goal, the bar is hidden)
  const [dailyGoal, setDailyGoal] = useState<number | null>(null);
  // The Restock tile: pick several products and how many arrived (no date)
  const [restockPickerOpen, setRestockPickerOpen] = useState(false);
  // Restock ONE product (hold menu, ⋯ sheet, the sold-out toast): the same
  // "Restock SkyFlakes" sheet as the product screen, with the expiry date.
  // null = closed.
  const [oneRestock, setOneRestock] = useState<RestockPreset[] | null>(null);
  // The sold-out product the red toast's RESTOCK button is for
  const [toastRestock, setToastRestock] = useState<Product | null>(null);
  // The "More" tile: a sheet with all 12 fast operations
  // Opens the More sheet. The sheet keeps its own open / closed state (see
  // MoreOpsSheet), so opening or closing it doesn't redraw all of Home.
  const openMoreRef = useRef<(() => void) | null>(null);
  const openAddChoiceRef = useRef<(() => void) | null>(null);
  // Opens the GCash & load sheet (ServiceSheet sets it)
  const openServicesRef = useRef<((prefill?: ServicePrefill) => void) | null>(null);
  // The header: the store's name (Settings) and how many alerts (🔔)
  const [storeName, setStoreName] = useState<string | null>(null);
  const [homeTools, setHomeTools] = useState<string[]>([]); // the owner's tools for Home (ids), [] = never chosen
  const [alertCount, setAlertCount] = useState(0);
  // What Home shows under the tiles (Settings → Products on Home):
  // all = the whole grid, quick = only the 1-tap staples, hidden = neither
  const [homeProducts, setHomeProducts] = useState<"all" | "quick" | "hidden">("all");
  // Settings → Home screen: the money card and the fast operations can be hidden
  const [showMoney, setShowMoney] = useState(true);
  const [showTiles, setShowTiles] = useState(true);
  // Store days in a row with a sale (the small flame next to the bell)
  const [streak, setStreak] = useState(0);
  // Sarado muna: the store is closed for a while (Settings)
  const [closedState, setClosedState] = useState<ClosedState>({ closed: false, until: null });
  // Has today's drawer been counted (the day closed)? For the evening card
  const [closedToday, setClosedToday] = useState(false);
  // The feature tour, and the parts of Home it lights up (they register
  // themselves in src/tour.ts so the tour can measure them)
  // tourWanted = it should show; it only really shows while Sarry is NOT
  // locked (it used to appear on top of the lock screen)
  const [tourWanted, setTourWanted] = useState(false);
  // The first-time "Want a quick look around?" was asked (once per Home)
  const tourAskedRef = useRef(false);
  const { locked } = useAppLock();
  const tourOpen = tourWanted && !locked;
  const searchRef = useRef<View>(null);
  const moneyRef = useRef<View>(null);
  const tilesRef = useRef<View>(null);
  const bellRef = useRef<View>(null);
  const firstCardRef = useRef<View>(null);
  // The fixed header: the tour keeps list stops below it
  const headerRef = useRef<View>(null);
  // The product list, and how far it's scrolled (a ref: no redraw needed),
  // so the tour can scroll to its stops
  const listRef = useRef<FlatList<Product>>(null);
  const scrollY = useRef(0);
  // The sticky search + chips bar: where the chip row sits in the list (px
  // from the top), whether it has scrolled out of sight (stuck = show the
  // bar), and "scroll back to the chips" after a chip in the bar
  const chipRowY = useRef(0);
  const [stuck, setStuck] = useState(false);
  // The height of the list's window on the screen
  const [listHeight, setListHeight] = useState(0);
  // Extra room at the end of the list, ONLY right after a chip (0 = none):
  // tall enough to stay where you were, even if the new list is short.
  // Without it, Low stock (0) made the list shorter than where you were and
  // Android pulled the page back up. It goes away by itself once you scroll
  // back up (see onScroll), so no empty space is left behind.
  const [keepHeight, setKeepHeight] = useState(0);
  const keepHeightRef = useRef(0); // the same, readable inside onScroll
  // Where the real content ends (the bottom of the list's footer), in px
  const contentEnd = useRef(0);
  const stuckRef = useRef(false); // the same, readable inside onScroll right away
  // Where to scroll after a chip (null = nothing to do)
  const scrollAfterChip = useRef<number | null>(null);
  const searchInputRef = useRef<TextInput>(null);
  // Tap the Home tab again while on Home = scroll back to the top (like most apps)
  useScrollToTop(listRef);
  // Room for the phone's status bar (Home has no navigation header)
  const insets = useSafeAreaInsets();
  // The screen's width, for the big photo cards' size
  const screenWidth = useContentWidth();

  // Read everything the screen shows from the database.
  // Called when the screen opens, and again after every sale or restock,
  // so the screen always matches what's saved.
  // Everything is read FIRST, then shown in one go. (It used to set each
  // thing as soon as it was read: ~17 small redraws, so Home built itself in
  // front of you: the money card popped in, the setup card popped in…)
  //   Promise.all([a, b, c]) starts all the reads together and waits until
  //   ALL are done; it gives back their results in the same order.
  //   The set...() calls after it all run in one go, and React draws ONCE
  //   for them (it groups state changes that happen together: "batching").
  // A day with no sales would break the streak. If the store was really closed
  // and nobody marked it, one tap keeps the streak. Asked once a day at most.
  async function askAboutMissedDays() {
    try {
      const missed = await getMissedDaysToAsk(db);
      if (missed === null) {
        return;
      }
      sarryAlert(
        t("streakPage.askTitle"),
        missed.count === 1
          ? t("streakPage.askYesterday", { count: missed.streak })
          : t("streakPage.askSince", { count: missed.streak, date: dayTitle(missed.from) }),
        [
          { text: t("streakPage.askOpen"), style: "cancel" },
          {
            text: t("streakPage.askClosed"),
            onPress: async () => {
              try {
                await rememberClosedDays(db, missed.from, missed.to);
                await loadAll();
              } catch (error) {
                sarryError(error);
              }
            },
          },
        ]
      );
    } catch (error) {
      console.log("Couldn't check the streak:", error);
    }
  }

  async function loadAll() {
    // How long Home took to load, in the Expo terminal (to find slow screens
    // on a slow phone before adding any loading screens)
    const started = Date.now();
    try {
      // A save from Add / Edit may still be running: wait, then read
      await waitForSaves();
      const [
        allProducts,
        snapPhotoCounts,
        lastSale,
        todayTotals,
        usedCategories,
        everyone,
        drawerCount,
        closed,
        streakDays,
        bestSellers,
        wallets,
        settingsMap,
      ] = await Promise.all([
        getAllProducts(db),
        getSnapPhotoCounts(db),
        getRecentSale(db),
        getSalesTotals(db, 1), // 1 day = today
        getUsedCategories(db),
        getCustomersWithBalance(db),
        getTodayDrawerCount(db),
        getClosedState(db),
        getStreak(db),
        getSalesByProduct(db, 30), // for the Best sellers order
        getWalletBalances(db),
        // The settings Home uses, in ONE query (a key never saved is missing)
        getSettings(db, [
          "hide_money",
          "home_money_open",
          "store_name",
          "daily_goal",
          "home_products",
          "home_show_money",
          "home_show_tiles",
          "home_sort",
          "home_tools",
          "drawer_start",
        ]),
      ]);
      // Alerts reuse the products and customers we just loaded (no second fetch)
      const alerts = await getAlerts(db, { products: allProducts, customers: everyone });
      // Missing key = null, the same as getSetting gave before
      const hideText = settingsMap["hide_money"] ?? null;
      const storeText = settingsMap["store_name"] ?? null;
      const goalText = settingsMap["daily_goal"] ?? null;
      const homeText = settingsMap["home_products"] ?? null;
      const moneyText = settingsMap["home_show_money"] ?? null;
      const tilesText = settingsMap["home_show_tiles"] ?? null;
      const sortText = settingsMap["home_sort"] ?? null;
      // { productId: pieces } from the best-sellers list of the last 30 days
      const rank: Record<number, number> = {};
      for (const row of bestSellers) {
        rank[row.productId] = row.quantity;
      }

      // Now show it all: one redraw
      setProducts(allProducts);
      setSnapCounts(snapPhotoCounts);
      setLoadFailed(false);
      setRecentSale(lastSale);
      setToday(todayTotals);
      setCategories(usedCategories);
      setCustomers(everyone);
      setAlertCount(alerts.length);
      setClosedToday(drawerCount !== null);
      setClosedState(closed);
      setStreak(streakDays);
      setWalletBalances(wallets);
      setDrawerStart(readDrawerStart(settingsMap["drawer_start"] ?? null));
      askAboutMissedDays(); // no await: Home doesn't wait for it
      setSalesRank(rank);
      setHideMoney(hideText === "1");
      setMoneyOpen(settingsMap["home_money_open"] === "1"); // never saved = folded
      setStoreName(storeText);
      setDailyGoal(goalText !== null ? Number(goalText) : null);
      setHomeProducts(homeText === "quick" || homeText === "hidden" ? homeText : "all");
      setShowMoney(moneyText !== "0");
      setShowTiles(tilesText !== "0");
      setHomeTools(readHomeTools(settingsMap["home_tools"] ?? null));
      // Best sellers first unless A–Z was chosen: Home only shows the first few
      setSortBest(sortText !== "az");
      setLoaded(true);
      logSpeed("home", Date.now() - started);
      planReminders(db); // phone reminders with today's numbers (no await)
    } catch (error) {
      console.log("Couldn't load the home screen:", error);
      setLoadFailed(true);
      setLoaded(true); // show the "Couldn't load · Try again" message
    }
  }

  // Pull the list down = load everything again (Sarry sweeps meanwhile)
  const pull = usePullRefresh(loadAll);

  // useFocusEffect runs EVERY time this screen comes into view: when the app
  // opens, and when you come back from another screen.
  // The phone's back button while searching: clear the search, don't close the
  // app. (return true = "handled"; false = let it do what it normally does.)
  // Only while Home is the screen in front.
  useFocusEffect(
    useCallback(() => {
      const subscription = BackHandler.addEventListener("hardwareBackPress", () => {
        if (search !== "") {
          setSearch("");
          return true;
        }
        return false;
      });
      return () => subscription.remove();
    }, [search])
  );

  useFocusEffect(
    useCallback(() => {
      loadAll();
    }, [])
  );

  // Once Home is on screen: make the other tabs in the background, so the
  // first tap on Utang / Report / More shows a full page instead of a blank
  // moment. Waits 0.8 s so it never slows Home's own first draw. Only once
  // per app start (a ref keeps "done" without causing a redraw).
  const tabsPrefetched = useRef(false);
  useEffect(() => {
    if (!loaded || tabsPrefetched.current) {
      return;
    }
    tabsPrefetched.current = true;
    const timer = setTimeout(() => {
      router.prefetch("/customers");
      if (!simpleMode) {
        router.prefetch("/today"); // Simple mode hides the Report tab
      }
      router.prefetch("/more");
    }, 800);
    return () => clearTimeout(timer);
  }, [loaded]);

  // After a chip: scroll to where pickChip said.
  // requestAnimationFrame = wait one frame, so the new list has its rows.
  // No [] list: runs after every draw, but only does something once per chip.
  useEffect(() => {
    const offset = scrollAfterChip.current;
    if (offset === null) {
      return;
    }
    scrollAfterChip.current = null;
    requestAnimationFrame(() => {
      listRef.current?.scrollToOffset({ offset: offset, animated: false });
    });
  });

  // Runs after the screen is drawn: once the first cards are on the screen
  // (and their fade has started), later cards don't fade
  useEffect(() => {
    if (products.length > 0) {
      cardsFadedIn.current = true;
    }
  }, [products]);

  useEffect(() => {
    setTourTarget("search", searchRef);
    setTourTarget("money", moneyRef);
    setTourTarget("tiles", tilesRef);
    setTourTarget("bell", bellRef);
    setTourTarget("products", firstCardRef);
    setTourTarget("header", headerRef);
  }, []);

  // The tour shows once, after the first-time setup (and again when
  // Settings → Take the tour resets "tour_done"). A short wait so Home is
  // laid out before it's measured. useFocusEffect: also when coming back here.
  useFocusEffect(
    useCallback(() => {
      let timer: ReturnType<typeof setTimeout> | null = null;
      async function check() {
        // null = never toured (a new store); "0" = Settings → Take the tour
        const saved = await getSetting(db, "tour_done");
        if (saved === "1" || (await needsSetup(db))) {
          return;
        }
        // Settings → Take the tour: start it
        if (saved === "0") {
          timer = setTimeout(() => setTourWanted(true), 700);
          return;
        }
        // A new store: wait until there's a product to point at (a tour of
        // ₱0 and no products teaches nothing), then ASK instead of starting
        // by itself (Mikkei, 2026-11-03: it popped up out of nowhere).
        // One exception: the setup's Later / Skip leaves "tour_offer_pending"
        // = "1", so Sarry is offered once right away, even with no products
        // (the tour has an empty-store version of that stop).
        const offerPending = (await getSetting(db, "tour_offer_pending")) === "1";
        if (tourAskedRef.current || (!offerPending && (await getAllProducts(db)).length === 0)) {
          return;
        }
        tourAskedRef.current = true;
        if (offerPending) {
          setSetting(db, "tour_offer_pending", "0").catch((error) => console.log("Couldn't clear the tour offer:", error));
        }
        timer = setTimeout(() => {
          sarryAlert(
            t("tour.offerTitle"),
            t("tour.offerText"),
            [
              {
                text: t("tour.offerLater"),
                style: "cancel",
                onPress: () => {
                  setSetting(db, "tour_done", "1").catch((error) => console.log("Couldn't save the tour:", error));
                },
              },
              { text: t("tour.offerYes"), onPress: () => setTourWanted(true) },
            ],
            { cancelable: false }
          );
        }, 700);
      }
      check().catch((error) => console.log("Couldn't check the tour:", error));
      return () => {
        if (timer !== null) {
          clearTimeout(timer);
        }
      };
    }, [])
  );

  function tourScrollBy(dy: number) {
    listRef.current?.scrollToOffset({ offset: Math.max(0, scrollY.current + dy), animated: true });
  }

  function finishTour() {
    setTourWanted(false);
    listRef.current?.scrollToOffset({ offset: 0, animated: true }); // back to the top
    setSetting(db, "tour_done", "1").catch((error) => console.log("Couldn't save the tour:", error));
  }

  // The tour's stops (null = a tip in the middle of the screen)
  const fullTourSteps: TourStep[] = [
    // pose = what Sarry is doing at each stop
    { target: "search", title: t("tour.searchTitle"), text: t("tour.searchText"), scroll: true, pose: "searching" },
    { target: "money", title: t("tour.moneyTitle"), text: t("tour.moneyText"), scroll: true, pose: "cash" },
    { target: "tiles", title: t("tour.tilesTitle"), text: t("tour.tilesText"), scroll: true, pose: "pointing" },
    // No products yet (a new store): the tip shows in the middle and says where they'll be
    products.length > 0
      ? { target: "products", title: t("tour.productsTitle"), text: t("tour.productsText"), scroll: true, wide: true, pose: "restocking" }
      : { target: null, title: t("tour.productsTitle"), text: t("tour.productsEmptyText"), pose: "restocking" },
    // round: the Scan button is a circle, so the lit-up hole is one too
    { target: "scan", title: t("tour.scanTitle"), text: t("tour.scanText"), pose: "scanning", round: true },
    { target: "bell", scroll: true, title: t("tour.bellTitle"), text: t("tour.bellText"), pose: "worried" },
    { target: null, title: t("tour.doneTitle"), text: t("tour.doneText"), pose: "celebrate" },
  ];
  // One tour, every stop (the 4-stop first tour skipped search, money and
  // alerts, which looked broken)
  const tourSteps = fullTourSteps;

  // Show / hide the tour (TourHost in the root layout draws it over the app)
  useEffect(() => {
    if (tourOpen) {
      openTour({ steps: tourSteps, scrollBy: tourScrollBy, onDone: finishTour });
    } else {
      closeTour();
    }
  }, [tourOpen]);

  // The very first time: open the first-time setup (once; it saves
  // "setup_done" when finished or skipped). useEffect with [] = only when
  // Home first appears, not every time you come back to it.
  useEffect(() => {
    needsSetup(db)
      .then((needed) => {
        if (needed) {
          router.push("/welcome");
        }
      })
      .catch((error) => console.log("Couldn't check the setup:", error));
    // Today's automatic backup (does nothing if there already is one).
    // It reads the whole database + every photo, which is heavy on a cheap
    // phone, so it waits 5 seconds: Home is drawn and usable first.
    const backupTimer = setTimeout(() => {
      autoBackupIfDue(db).catch((error) => console.log("Automatic backup failed:", error));
    }, 5000);
    // Cleanup: if Home goes away before then, don't start it from here
    return () => clearTimeout(backupTimer);
  }, []);

  async function toggleHideMoney() {
    const newValue = !hideMoney;
    setHideMoney(newValue);
    try {
      await setSetting(db, "hide_money", newValue ? "1" : "0");
    } catch (error) {
      console.log("Couldn't save the setting:", error);
    }
  }

  // Fold or open the money card, and remember it for next time
  async function toggleMoneyOpen() {
    const newValue = !moneyOpen;
    setMoneyOpen(newValue);
    try {
      await setSetting(db, "home_money_open", newValue ? "1" : "0");
    } catch (error) {
      console.log("Couldn't save the setting:", error);
    }
  }

  // Ask first, so the Undo button itself can't be a wrong tap
  function confirmUndo(sale: RecentSale) {
    // Put on someone's utang: undoing only the sale would leave them owing for
    // it, so point to the receipt instead (same message as Transactions)
    if (sale.onUtang === true) {
      sarryAlert(t("transactions.onUtangTitle"), t("transactions.onUtangMessage"), [
        { text: t("common.close"), style: "cancel" },
        { text: t("transactions.openReceipts"), onPress: () => router.push("/receipts") },
      ]);
      return;
    }
    sarryAlert(t("home.undoTitle"), t("home.undoMessage", { quantity: sale.quantity, name: sale.productName }), [
      { text: t("common.cancel"), style: "cancel" },
      { text: t("home.undo"), style: "destructive", onPress: () => handleUndo(sale) },
    ]);
  }

  // The Last sale strip shows "Total ₱112" from the 2nd sale in a row
  // (null = just "1 × Coke"). The ref above can't redraw the strip by itself,
  // so this state copies the total whenever it changes.
  function showRunningTotal() {
    const running = runningRef.current;
    if (running.count > 1) {
      setStripTotal(running.total);
    } else {
      setStripTotal(null);
    }
  }

  // Adds a sale to the running total, so a customer's items add up without a
  // calculator (shown on the Last sale strip, used by Sukli).
  function addToRunningTotal(amount: number) {
    const running = runningRef.current;
    const now = Date.now();
    if (now - running.at > RUNNING_MS) {
      running.total = 0; // a pause: this is probably the next customer
      running.count = 0;
      running.ids = [];
    }
    running.total = Math.round((running.total + amount) * 100) / 100;
    running.count = running.count + 1;
    running.at = now;
    running.lastAmount = amount;
    showRunningTotal();
  }

  // The last sale didn't happen after all: it leaves the running total
  function takeLastOutOfRunningTotal() {
    const running = runningRef.current;
    running.total = Math.round((running.total - running.lastAmount) * 100) / 100;
    running.count = Math.max(0, running.count - 1);
    running.lastAmount = 0;
    running.ids.pop(); // the last sale's id (if it was already saved) goes too
    showRunningTotal();
  }

  // Remember a saved sale's id for this customer (used by Sukli's receipt)
  function rememberSaleId(saleId: number) {
    runningRef.current.ids.push(saleId);
  }

  // "Sukli ›" on the Last sale bar: open the calculator for the whole customer
  function openSukli() {
    const running = runningRef.current;
    // Normally the running total (all of this customer's taps). If the 45 s
    // window passed, fall back to the last sale's amount.
    let total = running.total > 0 ? running.total : running.lastAmount;
    // After an Undo the bar shows the sale before it: use that sale's own
    // amount (never an utang sale, no cash was given for it)
    if (total <= 0 && recentSale !== null && recentSale.onUtang !== true) {
      total = recentSale.amount ?? 0; // ?? = use 0 when there's no amount
    }
    if (total <= 0) {
      return;
    }
    setSukliTotal(total);
    setSukliGiven(null);
    setSukliOpen(true);
  }

  // Done in the Sukli sheet. If cash was typed (and covers the total), group
  // this customer's sales into one receipt and save the cash on it.
  async function finishSukli() {
    setSukliOpen(false);
    const running = runningRef.current;
    const ids = running.ids.slice(); // a copy, so later taps don't change it
    if (sukliGiven === null || sukliGiven < sukliTotal || ids.length === 0) {
      return;
    }
    try {
      const receiptId = await saveReceipt(db, ids, "cash");
      await setReceiptCashGiven(db, receiptId, sukliGiven);
      // These sales belong to a receipt now: the next tap starts a new customer
      running.total = 0;
      running.count = 0;
      running.lastAmount = 0;
      running.ids = [];
      setStripTotal(null);
    } catch (error) {
      console.log("Couldn't save the sukli receipt:", error);
    }
  }

  // Undo on the Last sale strip (after confirmUndo asked)
  async function handleUndo(sale: RecentSale) {
    runningRef.current.total = 0; // an older sale may be undone here: start over
    runningRef.current.count = 0;
    runningRef.current.lastAmount = 0; // or Sukli would still ask for the undone sale
    runningRef.current.ids = [];
    setStripTotal(null);
    try {
      await undoSale(db, sale);
      await loadAll(); // the bar now shows the sale before it, or disappears
      announceStockMove(sale.productId, { kind: "undone", amount: sale.quantity });
      // A short "Undone" at the top, so it's clear it worked
      setToastRestock(null);
      setToastTone("success");
      setToast(t("home.undoneToast", { quantity: sale.quantity, name: sale.productName }));
    } catch (error) {
      sarryAlert(t("home.couldntUndo"), String(error));
    }
  }

  // ─── Selling with − 1 + ─────────────────────────────────────────────

  // Tap on a card = sell 1. Sold out → a red message, nothing sold.
  function quickSell(product: Product) {
    if (product.trackStock && product.stock === 0) {
      scanError(); // the error buzz: nothing was sold
      setToastRestock(product); // the toast gets a RESTOCK button
      setToastTone("error");
      setToast(t("home.outToast", { name: product.name }));
      return;
    }
    handleSell(product, 1);
  }

  // The cards get onSell / onMore functions that NEVER change, so memo can
  // skip them. useRef holds the newest quickSell / openQuantity (they change
  // on every redraw); the stable function just calls whatever is in the ref.
  const quickSellRef = useRef(quickSell);
  quickSellRef.current = quickSell;
  const openQuantityRef = useRef(openQuantity);
  openQuantityRef.current = openQuantity;
  const onSellCard = useCallback((product: Product) => quickSellRef.current(product), []);
  const onMoreCard = useCallback((product: Product) => openQuantityRef.current(product), []);
  const takePhotoRef = useRef(takePhotoFor);
  takePhotoRef.current = takePhotoFor;
  const onTakePhotoCard = useCallback((product: Product) => takePhotoRef.current(product), []);
  // What the hold menu's buttons do: the newest versions, every redraw
  holdActionsRef.current = {
    sell: (product, count) => handleSell(product, count),
    sellPack: (product) => handleSellPack(product),
    sellAmount: (product, amount) => handleSellAmount(product, amount),
    restock: (product) => openRestockFor(product),
    favorite: (product) => toggleFavorite(product),
    edit: (product) => askPin(() => router.push({ pathname: "/edit/[id]", params: { id: product.id } })),
    other: (product) => openQuantity(product),
  };
  // Hold a card → the hold menu opens by itself, without redrawing Home
  const onHoldCard = useCallback((product: Product, x: number, y: number) => {
    keyTap();
    openHoldRef.current?.(product, x, y);
  }, []);

  // The 📷 on a big photo card: camera → save the photo on that product.
  // Only this product gets a new object, so only its card redraws.
  async function takePhotoFor(product: Product) {
    try {
      const fileName = await takeProductPhoto();
      if (fileName === null) {
        return; // cancelled
      }
      await setProductPhoto(db, product.id, fileName);
      setProducts((current) => current.map((p) => (p.id === product.id ? { ...p, photo: fileName } : p)));
      setToastRestock(null);
      setToastTone("success");
      setToast(t("catalogue.photoSaved"));
    } catch (error) {
      sarryAlert(t("catalogue.couldntSave"), String(error));
    }
  }

  // Long-press / ⋯ → the sheet, starting at 1
  function openQuantity(product: Product) {
    setQtyCount(1);
    setQtyProduct(product);
  }

  // − / + / the chips in the sheet. Never below 1, never more than the shelf has.
  function setQuantity(next: number) {
    if (qtyProduct === null) {
      return;
    }
    let count = next;
    if (count < 1) {
      count = 1;
    }
    if (qtyProduct.trackStock && count > qtyProduct.stock) {
      count = Math.max(1, qtyProduct.stock);
    }
    setQtyCount(count);
  }

  function sellFromSheet() {
    if (qtyProduct === null) {
      return;
    }
    const product = qtyProduct;
    setQtyProduct(null);
    handleSell(product, qtyCount);
  }

  // The sheet's "Other amount" box (loose items): check it, then sell
  function sellTypedAmount() {
    if (qtyProduct === null) {
      return;
    }
    const amount = parsePeso(amountText);
    if (isNaN(amount) || amount <= 0) {
      setAmountBad((before) => ({ message: t("product.invalidAmountMessage"), count: before === null ? 1 : before.count + 1 }));
      return;
    }
    const product = qtyProduct;
    setQtyProduct(null);
    setAmountText("");
    handleSellAmount(product, amount);
  }

  // Loose items: one sale for a peso amount (₱5 of ice). The amount is the
  // price; no stock changes (see `amount?` in sell, db.ts).
  async function handleSellAmount(product: Product, amount: number) {
    keyTap();
    try {
      const saleId = await sell(db, product, 1, amount);
      if (saleId !== null) {
        refreshAfterSale();
        afterSale(db);
        addToRunningTotal(amount); // the Last sale strip shows it (no message at the top)
        rememberSaleId(saleId);
      }
    } catch (error) {
      sarryAlert(t("home.couldntSell"), String(error));
    }
  }

  // Hold menu → "Sell 1 pack": the whole pack at its pack price (sellPack in db.ts)
  async function handleSellPack(product: Product) {
    if (product.packPrice === null || product.packName === null || product.packSize === null) {
      return;
    }
    keyTap();
    const pack = packWord(product.packName, 1);
    try {
      const saleId = await sellPack(db, product);
      if (saleId === null) {
        sarryAlert(
          t("home.notWholePack", { pack: pack }),
          t("home.notWholePackMessage", { name: product.name, count: product.stock, pack: pack, size: product.packSize })
        );
        return;
      }
      const pieces = product.packSize;
      if (product.trackStock) {
        setProducts((current) => current.map((p) => (p.id === product.id ? { ...p, stock: p.stock - pieces } : p)));
      }
      refreshAfterSale();
      afterSale(db);
      addToRunningTotal(product.packPrice); // the Last sale strip shows it
      rememberSaleId(saleId);
    } catch (error) {
      sarryAlert(t("home.couldntSell"), String(error));
    }
  }

  // Optimistic: the stock and the toast change the moment you tap, and the
  // database catches up a few milliseconds later. If it refuses (the shelf ran
  // out) or fails, everything goes back and the toast says so.
  async function handleSell(soldProduct: Product, quantity: number) {
    // "Price later" product: ask the price first, never sell for ₱0.
    // (Normal products skip this, so a sale stays instant.)
    let product = soldProduct;
    if (hasNoPrice(product)) {
      const ready = await askPrice(product);
      if (ready === null) {
        return;
      }
      product = ready;
      // The card shows the new price at once
      setProducts((current) => current.map((p) => (p.id === ready.id ? { ...p, price: ready.price } : p)));
    }
    keyTap(); // a tiny tick right away, like the PIN pad keys
    const started = Date.now();
    // A NEW object for this one product (so its card redraws); the other
    // products stay the same objects (so their cards don't)
    function changeStock(by: number) {
      if (product.trackStock) {
        setProducts((current) => current.map((p) => (p.id === product.id ? { ...p, stock: p.stock + by } : p)));
      }
    }
    changeStock(-quantity);
    // No "Sold" message at the top: the Last sale strip at the bottom shows
    // the sale (one message, not two). The card's stock changes at once.
    addToRunningTotal(product.price * quantity);
    try {
      // sell() gives back null if there isn't enough stock
      const saleId = await sell(db, product, quantity);
      logSpeed("homeSale", Date.now() - started);
      if (saleId === null) {
        changeStock(quantity);
        takeLastOutOfRunningTotal();
        scanError();
        setToastRestock(product);
        setToastTone("error");
        setToast(t("home.outToast", { name: product.name }));
        return;
      }
      rememberSaleId(saleId);
      // The rest (today's money, undo bar, 🔔) in the background: no await
      refreshAfterSale();
      afterSale(db); // Sarry: first sale / milestone / goal? (no await)
    } catch (error) {
      changeStock(quantity);
      takeLastOutOfRunningTotal();
      setToast(null);
      sarryAlert(t("home.couldntSell"), String(error));
    }
  }

  // After a sale: only what a sale changes besides the stock
  // It waits a moment, so 3 quick taps refresh once, not 3 times, and all the
  // numbers change in one redraw (Home is big: each redraw costs time).
  function refreshAfterSale() {
    if (refreshTimerRef.current !== null) {
      clearTimeout(refreshTimerRef.current);
    }
    refreshTimerRef.current = setTimeout(async () => {
      try {
        const [sale, totals, alerts] = await Promise.all([getRecentSale(db), getSalesTotals(db, 1), getAlerts(db)]);
        setRecentSale(sale);
        setToday(totals);
        setAlertCount(alerts.length);
      } catch (error) {
        console.log("Couldn't refresh after the sale:", error);
      }
    }, 250);
  }

  // ☆ from the hold menu: in / out of Quick sell. Only this product's object
  // changes (like after a sale), so only its card redraws.
  async function toggleFavorite(product: Product) {
    // Optimistic: the star changes at once; if saving fails, it goes back
    function setStar(favorite: boolean) {
      setProducts((current) => current.map((p) => (p.id === product.id ? { ...p, favorite: favorite } : p)));
    }
    setStar(!product.favorite);
    try {
      await setFavorite(db, product.id, !product.favorite);
    } catch (error) {
      setStar(product.favorite);
      sarryError(error);
    }
  }

  // Restock ONE product: only that product, with the expiry date under it
  // (the same sheet as on the product's own screen, so the two never differ)
  function openRestockFor(product: Product) {
    setToast(null);
    setToastRestock(null);
    setOneRestock([suggestRestock(product)]);
  }

  // Both restock sheets end here. expiresOn = the date from the one-product
  // sheet ("2026-12-20"), or null (no date, or the many-product list).
  async function handleRestockPicked(items: PickedItem[], expiresOn: string | null) {
    setRestockPickerOpen(false);
    setOneRestock(null);
    try {
      // One restock() per product (each is its own transaction in db.ts)
      let pieces = 0;
      const restockIds: number[] = [];
      for (const item of items) {
        restockIds.push(await restock(db, item.product.id, item.quantity, undefined, expiresOn));
        pieces = pieces + item.quantity;
      }
      await loadAll();
      // Each restocked card shows "+12" rising
      for (const item of items) {
        announceStockMove(item.product.id, { kind: "restocked", amount: item.quantity });
      }
      // A toast with UNDO, like Low stock (was a popup you had to tap OK on)
      showUndo(t("home.addedToStockMessage", { pieces: t("home.piecesCount", { count: pieces }), count: items.length }), async () => {
        for (const restockId of restockIds) {
          await undoRestock(db, restockId);
        }
        await loadAll();
      });
    } catch (error) {
      sarryAlert(t("home.couldntRestock"), String(error));
    }
  }

  // "today" / "yesterday" / "5 days", in the chosen language
  function daysWords(days: number): string {
    if (days <= 0) {
      return t("common.today");
    }
    if (days === 1) {
      return t("common.yesterday");
    }
    return t("common.daysCount", { count: days });
  }

  // ─── Worked out from what's loaded ──────────────────────────────────

  // Low and loose products (counted from ALL products, for the tiles and chips)
  const lowProducts = products.filter((product) => product.trackStock && product.stock <= product.lowStockLevel);
  const looseProducts = products.filter((product) => !product.trackStock);
  const noBarcodeProducts = products.filter(
    (product) => product.barcode === null || product.barcode === "" || isStoreCode(product.barcode)
  );
  // The one-product restock sheet's title needs the product's name
  let oneRestockName = "";
  if (oneRestock !== null) {
    const found = products.find((p) => p.id === oneRestock[0].productId);
    oneRestockName = found !== undefined ? found.name : "";
  }
  // ★ products for the 1-tap staples row
  const favorites = products.filter((product) => product.favorite);

  // Utang: the total outside, who owes, how many for 30+ days, and the
  // person who owes the most (shown as a reminder at the bottom)
  let utangTotal = 0;
  let peopleOwing = 0;
  let peopleOld = 0;
  let biggest: CustomerWithBalance | null = null;
  for (const customer of customers) {
    if (customer.balance > 0) {
      utangTotal = utangTotal + customer.balance;
      peopleOwing = peopleOwing + 1;
      if (customer.unpaidSince !== null && daysOld(customer.unpaidSince) > OLD_UTANG_DAYS) {
        peopleOld = peopleOld + 1;
      }
      if (biggest === null || customer.balance > biggest.balance) {
        biggest = customer;
      }
    }
  }

  // What Sarry is doing in her Home greeting: the most important thing first
  // The evening "Close the day" card: from 5 PM until the drawer is counted
  const showCloseCard = new Date().getHours() >= CLOSE_CARD_HOUR && !closedToday && !closedState.closed;

  // A peso amount in Sarry's words, the goal line and the "owes the most" row:
  // masked like the money card while Hide is on (they showed exact amounts,
  // live QA 2026-12-12)
  function shownPeso(value: number): string {
    if (hideMoney) {
      return "₱ ••••";
    }
    return formatPeso(value);
  }

  // What Sarry can do when you tap her: things that fit the store right now,
  // plus a few friendly ones (SarryGreeting also mixes in a tip)
  const sarryReactions: SarryReaction[] = [
    { pose: "happy", line: t("sarrySays.tapHello") },
    { pose: "shopping", line: t("sarrySays.tapShopping") },
    { pose: "backup", line: t("sarrySays.tapBackup") },
  ];
  if (today !== null && today.items > 0) {
    sarryReactions.push({ pose: "cash", line: t("sarrySays.tapSales", { amount: shownPeso(today.pesos) }) });
  } else {
    sarryReactions.push({ pose: "scanning", line: t("sarrySays.tapFirstSale") });
  }
  if (lowProducts.length > 0) {
    sarryReactions.push({ pose: "counting", line: t("sarrySays.homeLow", { count: lowProducts.length }) });
    sarryReactions.push({ pose: "restocking", line: t("sarrySays.tapRestock") });
  }
  if (peopleOld > 0) {
    sarryReactions.push({ pose: "worried", kind: "worried", line: t("sarrySays.homeOverdue", { count: peopleOld }) });
  }
  if (biggest !== null) {
    sarryReactions.push({ pose: "listahan", line: t("sarrySays.tapBiggest", { name: biggest.name, amount: shownPeso(biggest.balance) }) });
  }
  if (showCloseCard) {
    sarryReactions.push({ pose: "sleeping", line: t("sarrySays.tapEvening") });
  }

  // (kind = the bubble's feeling: worried = wobbly, excited = a burst…)
  let sarryMood: { pose: MascotPose; line?: string; kind?: BubbleKind } = { pose: "hello" };
  if (closedState.closed) {
    sarryMood = { pose: "sleeping", line: t("closed.sarryLine") };
  } else if (today !== null && dailyGoal !== null && dailyGoal > 0 && today.pesos >= dailyGoal) {
    sarryMood = { pose: "celebrate", kind: "excited", line: t("sarrySays.homeGoal", { amount: shownPeso(today.pesos) }) };
  } else if (peopleOld > 0) {
    sarryMood = { pose: "worried", kind: "worried", line: t("sarrySays.homeOverdue", { count: peopleOld }) };
  } else if (lowProducts.length > 0) {
    sarryMood = { pose: "counting", line: t("sarrySays.homeLow", { count: lowProducts.length }) };
  } else if (today !== null && today.items > 0) {
    sarryMood = { pose: "investigating", kind: "think", line: t("sarrySays.homeSales", { count: today.items }) };
  }

  // All the fast operations. Home shows the first HOME_TILES of them + a
  // "More" tile; More opens a sheet with all of them, where the owner can
  // choose the 5. The order of the lists below is for who never chose.
  //
  // dailyOps: what a store uses every day, so these sit on Home.
  const dailyOps: FastOp[] = [
    {
      // GCash / Maya cash-in, cash-out and e-load: the quick sheet
      icon: "phone-android",
      cartoon: "phone",
      id: "services",
      title: t("services.tile"),
      subtitle: t("services.tileSub"),
      tone: "blue",
      onPress: () => openServicesRef.current?.(),
    },
    {
      icon: "inventory-2",
      cartoon: "restock",
      id: "restock",
      title: t("home.tileRestock"),
      subtitle: t("home.restockSub"),
      tone: "yellow",
      onPress: () => setRestockPickerOpen(true),
    },
    {
      icon: "warning",
      cartoon: "low-stock",
      id: "low-stock",
      title: t("home.tileLowStock"),
      subtitle: t("home.lowStockSub"),
      tone: "red",
      count: lowProducts.length,
      onPress: () => router.push("/low-stock"),
    },
    {
      icon: "receipt-long",
      cartoon: "expenses",
      id: "expenses",
      title: t("home.tileExpenses"),
      subtitle: t("home.expensesSub"),
      tone: "red",
      advanced: true,
      onPress: () => router.push("/expenses"),
    },
    {
      icon: "checklist",
      cartoon: "shopping-list",
      id: "shopping-list",
      title: t("home.shoppingTile"),
      subtitle: t("home.shoppingSub"),
      tone: "yellow",
      onPress: () => router.push("/shopping-list"),
    },
  ];
  // The rest: one tap away in More
  const otherOps: FastOp[] = [
    {
      icon: "barcode-reader",
      cartoon: "scan",
      id: "scan",
      title: t("home.fastSell"),
      subtitle: t("home.fastSellSub"),
      tone: "green",
      highlight: true,
      onPress: () => router.push("/sell"),
    },
    {
      icon: "menu-book",
      cartoon: "utang",
      id: "utang",
      title: t("home.tileUtang"),
      subtitle: t("home.utangSub"),
      tone: "purple",
      onPress: () => router.push("/customers"),
    },
    {
      // Next to GCash & load: what GCash / Maya / the load SIM have now
      icon: "account-balance-wallet",
      cartoon: "cash",
      id: "wallets",
      title: t("services.walletsTitle"),
      subtitle:
        walletBalances.gcash !== undefined && !hideMoney
          ? t("services.walletsTileSub", { amount: formatPeso(walletBalances.gcash.balance) })
          : t("services.walletsTileSet"),
      tone: "green",
      onPress: () => router.push("/services"),
    },
    {
      icon: "photo-library",
      cartoon: "catalogue",
      id: "products",
      title: t("home.catalogueTile"),
      subtitle: t("home.catalogueSub"),
      tone: "teal",
      onPress: () => router.push("/catalogue"),
    },
    {
      icon: "bar-chart",
      cartoon: "report",
      id: "report",
      title: t("home.summary"),
      subtitle: t("home.summarySub"),
      tone: "blue",
      advanced: true,
      onPress: () => router.push("/today"),
    },
    {
      icon: "receipt",
      cartoon: "receipts",
      id: "transactions",
      title: t("home.transactionsTile"),
      subtitle: t("home.transactionsSub"),
      tone: "purple",
      advanced: true,
      onPress: () => router.push("/transactions"),
    },
    {
      icon: "point-of-sale",
      cartoon: "counter",
      id: "counter",
      title: t("home.counterTile"),
      subtitle: t("home.counterSub"),
      tone: "green",
      onPress: askStartCounter,
    },
    {
      icon: "qr-code-2",
      cartoon: "qr",
      id: "qr",
      title: t("home.qrTile"),
      subtitle: t("home.qrSub"),
      tone: "blue",
      onPress: () => router.push("/payment-qr"),
    },
    {
      icon: "price-check",
      cartoon: "price-check",
      id: "price-check",
      title: t("price.tile"),
      subtitle: t("price.tileSub"),
      tone: "green",
      onPress: () => router.push({ pathname: "/sell", params: { mode: "price" } }),
    },
  ];
  // Train Snap needs the camera model, which Expo Go doesn't have
  if (!snapNeedsDevBuild()) {
    otherOps.push({
      icon: "photo-camera",
      cartoon: "camera",
      id: "train-snap",
      title: t("titles.trainSnap"),
      subtitle: t("trainSnap.tileSub"),
      tone: "green",
      onPress: () => router.push("/train-snap"),
    });
  }
  // Add Item: a NEW store (under NEW_STORE_PRODUCTS products) is still putting
  // its stock in, so Add Item comes first. After that it's rare, so it goes
  // first in More (just after the daily ones). `loaded`: wait for the real
  // count, so a store's tiles don't swap places while Home opens.
  const addItemOp: FastOp = {
    icon: "add-circle",
    cartoon: "add-product",
    id: "add-item",
    title: t("home.addItem"),
    subtitle: t("home.addItemSub"),
    tone: "blue",
    onPress: () => openAddChoiceRef.current?.(), // asks how first
  };
  const newStore = loaded && products.length < NEW_STORE_PRODUCTS;
  let fastOps: FastOp[];
  if (newStore) {
    fastOps = [addItemOp, ...dailyOps, ...otherOps];
  } else {
    fastOps = [...dailyOps, addItemOp, ...otherOps];
  }

  // Simple mode: leave out the money/report tools
  const shownOps = simpleMode ? fastOps.filter((op) => op.advanced !== true) : fastOps;
  const homeOps = pickHomeTools(shownOps, homeTools);

  // Home changes at once; the save finishes behind it
  function chooseHomeTools(ids: string[] | null) {
    setHomeTools(ids ?? []);
    saveInBackground(() => setSetting(db, "home_tools", ids === null ? null : ids.join(",")));
  }

  // A tile tapped inside the More sheet: close the sheet, then do its job

  // What the list shows: first the chip, then the search text.
  // While searching, look in ALL products (ignore the chips), so nothing is missed.
  // useDeferredValue: the search BOX updates at once (typing stays smooth);
  // the LIST follows a moment later, when the phone has time
  const deferredSearch = useDeferredValue(search);
  const searchText = deferredSearch.trim().toLowerCase();
  const isSearching = searchText !== "";
  // What's in the drawer now: this morning's cash + today's cash
  const cashToday = today !== null ? today.cashExpected : 0;
  const drawerNow = Math.round((cashToday + (drawerStart ?? 0)) * 100) / 100;
  let chipProducts = products;
  if (!isSearching && filter === "low") {
    chipProducts = lowProducts;
  } else if (!isSearching && filter === "loose") {
    chipProducts = looseProducts;
  } else if (!isSearching && filter === "nobarcode") {
    chipProducts = noBarcodeProducts;
  }
  // Loose and No barcode: the big photo grid (2 per row). Searching goes
  // back to the compact grid, so results stay quick to scan by eye.
  const bigGrid = !isSearching && (filter === "loose" || filter === "nobarcode");
  // The photo's size: half the screen, minus the side padding, the gap and
  // the card's own padding
  const photoSize = Math.floor((screenWidth - 28 - 8) / 2 - 16);
  // Large / Extra large text (or a big phone font): 3 cards per row got too
  // narrow for the names, so the normal grid goes to 2 per row
  // (a very small phone too)
  const bigText = font(100) >= 115;
  const columns = bigGrid || bigText || screenWidth < TINY_WIDTH ? 2 : 3;
  // The normal card's picture: the screen minus the side padding (14 × 2)
  // and the gaps (8 between cards), shared out, minus the card's padding (8 × 2)
  const cardImageWidth = Math.floor((screenWidth - 28 - 8 * (columns - 1)) / columns - 16);
  // The grid shows when it's switched on, or while searching (search always
  // finds every product, whatever Home shows)
  const showGrid = isSearching || homeProducts === "all";
  // useMemo: worked out again only when one of these changes, not on every
  // redraw (a toast, a tap), which with hundreds of products adds up
  const matchingProducts = useMemo(() => {
    const matching = chipProducts.filter((product) => {
      if (!showGrid) {
        return false;
      }
      if (!isSearching && categoryFilter !== null && product.category !== categoryFilter) {
        return false;
      }
      return productMatches(product, searchText);
    });
    // Best sellers first: most pieces sold first; products with the same
    // number (e.g. never sold) stay A–Z. (The list comes A–Z from the database,
    // and filter() made a new array, so sorting it doesn't touch `products`.)
    if (sortBest) {
      matching.sort((a, b) => {
        const soldA = salesRank[a.id] ?? 0;
        const soldB = salesRank[b.id] ?? 0;
        if (soldA !== soldB) {
          return soldB - soldA; // bigger first
        }
        return a.name.localeCompare(b.name);
      });
    }
    return matching;
    // (the low / loose / no-barcode lists are made from `products`)
  }, [products, filter, isSearching, showGrid, categoryFilter, searchText, sortBest, salesRank]);
  // Browsing shows the first few; a search shows everything it found
  const shownProducts = isSearching ? matchingProducts : matchingProducts.slice(0, HOME_PRODUCT_LIMIT);
  const moreProducts = matchingProducts.length - shownProducts.length;

  // See all opens the same products in the Catalogue: the chip that's on here
  // is the chip that's on there
  function openSeeAll() {
    let chip = categoryFilter;
    if (filter === "low") {
      chip = "__low";
    } else if (filter === "loose") {
      chip = "__loose";
    } else if (filter === "nobarcode") {
      chip = "__nobarcode";
    }
    router.push({ pathname: "/catalogue", params: chip !== null ? { chip: chip } : {} });
  }

  // The sort chip: switch the order and remember it
  function toggleSort() {
    const next = !sortBest;
    setSortBest(next);
    setSetting(db, "home_sort", next ? "best" : "az").catch((error) => console.log("Couldn't save the order:", error));
  }

  // A chip was tapped. In the sticky bar (scrolled deep into the list), jump
  // back to where the list starts, so the new results begin right under it.
  // The scroll happens in the useEffect below, AFTER the new list is drawn.
  // Where to: in the sticky bar → the start of the list; otherwise → stay
  // right where you are. (Staying needs help too: the Loose / No barcode
  // chips swap in a new 2-column list, and a new list starts at the top.)
  function pickChip(change: () => void) {
    change();
    const offset = stuck ? chipRowY.current : scrollY.current;
    scrollAfterChip.current = offset;
    // Enough room to show one screen from there
    keepHeightRef.current = offset + listHeight;
    setKeepHeight(offset + listHeight);
  }

  // The filter chips, used twice: above the list, and in the sticky bar
  const chipList = (
    <>
      {/* First: the order (A–Z ⇄ Best sellers). Looks different from the
          filter chips (icon, no count), since it sorts instead of filtering */}
      <Pressable
        style={({ pressed }) => [styles.sortChip, pressed ? styles.pressed : null]}
        onPress={() => pickChip(toggleSort)}
        hitSlop={{ top: 6, bottom: 6 }}
        accessibilityRole="button"
        accessibilityLabel={t("home.sortLabel", { order: sortBest ? t("home.sortBest") : t("home.sortAZ") })}
      >
        <Icon name={sortBest ? "local-fire-department" : "sort-by-alpha"} size={font(16)} color={sortBest ? colors.orange : colors.textSoft} />
        <Text style={styles.sortChipText}>{sortBest ? t("home.sortBest") : t("home.sortAZ")}</Text>
      </Pressable>
      <Chip
        label={t("home.chipAllCount", { count: products.length })}
        tone="green"
        active={filter === "all" && categoryFilter === null}
        onPress={() =>
          pickChip(() => {
            setFilter("all");
            setCategoryFilter(null);
          })
        }
      />
      {/* A filter with nothing in it ("Low stock (0)") says nothing, so it waits
          until it has something. The one that's switched on stays, so it can be switched off. */}
      {lowProducts.length > 0 || filter === "low" ? (
        <Chip
          label={t("home.chipLowCount", { count: lowProducts.length })}
          // Red only when something IS low: "Low stock (0)" in red looked like an alarm
          tone={lowProducts.length > 0 ? "red" : "grey"}
          active={filter === "low"}
          onPress={() => pickChip(() => setFilter(filter === "low" ? "all" : "low"))}
        />
      ) : null}
      {looseProducts.length > 0 || filter === "loose" ? (
        <Chip
          label={t("home.chipLooseCount", { count: looseProducts.length })}
          tone="grey"
          active={filter === "loose"}
          onPress={() => pickChip(() => setFilter(filter === "loose" ? "all" : "loose"))}
        />
      ) : null}
      {noBarcodeProducts.length > 0 || filter === "nobarcode" ? (
        <Chip
          label={t("home.chipNoBarcodeCount", { count: noBarcodeProducts.length })}
          tone="grey"
          active={filter === "nobarcode"}
          onPress={() => pickChip(() => setFilter(filter === "nobarcode" ? "all" : "nobarcode"))}
        />
      ) : null}
      {categories.map((name) => (
        <Chip
          key={name}
          label={name}
          tone="grey"
          active={categoryFilter === name}
          onPress={() => pickChip(() => setCategoryFilter(categoryFilter === name ? null : name))}
        />
      ))}
    </>
  );

  // The sticky bar's search button: back to the top and into the search box.
  // (Not a second text box in the bar: typing hides the dashboard, the list
  // gets short, the bar would vanish and take the keyboard with it.)
  function goToSearch() {
    listRef.current?.scrollToOffset({ offset: 0, animated: false });
    searchInputRef.current?.focus();
  }

  // ─── Everything above the product list ──────────────────────────────
  // (in the FlatList's ListHeaderComponent, so the whole screen scrolls together)

  const header = (
    <View>
      {/* The header: logo + store name on the left, 🔔 alerts on the right.
          Part of the list, so it slides away on scroll: more room for products */}
      <View style={styles.appBar}>
        <View style={styles.flex1}>
          <Logo size={20} />
          {storeName !== null && storeName.trim() !== "" ? (
            <Text style={styles.storeName} numberOfLines={1}>
              {storeName}
            </Text>
          ) : null}
        </View>
        {/* The selling streak: from 2 days in a row. Tap = what it means */}
        {streak >= 2 ? (
          <Pressable
            style={({ pressed }) => [styles.streakPill, pressed ? styles.pressed : null]}
            onPress={() => router.push("/streak")}
            hitSlop={6}
            accessibilityRole="button"
            accessibilityLabel={t("home.streakLabel", { count: streak })}
          >
            <SarryIcon name="streak" size={font(22)} />
            <Text style={styles.streakText}>{t("home.streakPill", { count: streak })}</Text>
          </Pressable>
        ) : null}
        <Pressable
          ref={bellRef}
          style={({ pressed }) => [styles.bell, pressed ? styles.pressed : null]}
          onPress={() => router.push("/alerts")}
          hitSlop={6}
          accessibilityRole="button"
          accessibilityLabel={t("alerts.bell", { count: alertCount })}
        >
          {/* Sarry's gold bell; grey when there's nothing to look at */}
          <SarryIcon name="alerts" size={font(24)} off={alertCount === 0} />
          {/* Something to look at → a small red dot (no number to read) */}
          {alertCount > 0 ? <View style={styles.bellDot} /> : null}
        </Pressable>
      </View>
      <SarrySweeping visible={pull.refreshing} />
      {/* Sarry says hi (tap her for a tip), doing what the store needs most */}
      {/* While a search is typed she steps aside (kept mounted, just not shown) so the
          results get the room above the keyboard (live QA 2026-12-12) */}
      <View style={isSearching ? styles.hidden : null}>
        <SarryGreeting pose={sarryMood.pose} line={sarryMood.line} kind={sarryMood.kind} reactions={sarryReactions} />
      </View>

      {/* Sarado muna: closed for a while → a calm banner (open again, tell the suki) */}
      {closedState.closed ? (
        <View style={styles.closedBanner}>
          <View style={styles.closedTop}>
            <SarryIcon name="pin-lock" size={font(30)} />
            <View style={styles.flex1}>
              <Text style={styles.closeCardTitle}>
                {t("closed.banner")} ·{" "}
                {closedState.until !== null ? t("closed.closedUntil", { date: shortDate(closedState.until) }) : t("closed.closedNoEnd")}
              </Text>
              <Text style={styles.closeCardSub}>{t("closed.bannerSub")}</Text>
            </View>
          </View>
          <View style={styles.closedButtons}>
            <Pressable
              style={styles.closedButton}
              onPress={() => {
                const message =
                  closedState.until !== null
                    ? t("closed.message", { date: shortDate(closedState.until) })
                    : t("closed.messageNoEnd");
                Share.share({ message: message }).catch((error) => console.log("Couldn't share:", error));
              }}
              accessibilityRole="button"
            >
              <Text style={styles.closedButtonText}>{t("closed.tellSuki")}</Text>
            </Pressable>
            <Pressable
              style={[styles.closedButton, styles.closedButtonMain]}
              onPress={async () => {
                await openStore(db);
                await loadAll(); // banner goes away, reminders come back
              }}
              accessibilityRole="button"
            >
              <Text style={[styles.closedButtonText, styles.closedButtonTextMain]}>{t("closed.openNow")}</Text>
            </Pressable>
          </View>
        </View>
      ) : null}

      {/* From 5 PM until the day is closed: Close the day, easy to find
          (not while a search is typed: it comes back when the search is cleared) */}
      {showCloseCard && !isSearching ? (
        <PressableScale
          style={styles.closeCard}
          onPress={() => router.push({ pathname: "/today", params: { close: "1" } })}
          accessibilityLabel={t("home.closeCardTitle")}
        >
          <SarryIcon name="close-day" size={font(24)} />
          <View style={styles.flex1}>
            <Text style={styles.closeCardTitle}>{t("home.closeCardTitle")}</Text>
          </View>
          <View style={styles.closeCardButton}>
            <Text style={styles.closeCardButtonText}>{t("home.closeCardButton")}</Text>
          </View>
        </PressableScale>
      ) : null}

      {/* Search, with a "Scan" pill inside (find a product by its barcode) */}
      <View style={styles.searchBar} ref={searchRef} collapsable={false}>
        <Icon name="search" size={font(20)} color={colors.textMuted} />
        <TextInput
          ref={searchInputRef}
          style={styles.searchInput}
          // Extra large: a shorter hint (the long one wrapped to 2 lines and was cut off)
          placeholder={textSize === "xlarge" ? t("home.searchItemsShort") : t("home.searchItems")}
          placeholderTextColor={colors.textMuted}
          value={search}
          onChangeText={setSearch}
          autoCorrect={false}
          accessibilityLabel={t("home.searchItems")}
        />
        {search !== "" ? (
          <Pressable
            style={styles.clearButton}
            onPress={() => setSearch("")}
            accessibilityRole="button"
            accessibilityLabel={t("home.clearSearch")}
          >
            <Icon name="cancel" size={font(20)} color={colors.textMuted} />
          </Pressable>
        ) : null}
        <Pressable
          style={({ pressed }) => [styles.scanPill, pressed ? styles.pressed : null]}
          onPress={() => router.push("/scan")}
          accessibilityRole="button"
          accessibilityLabel={t("home.findByBarcode")}
        >
          <SarryIcon name="scan" size={font(18)} />
          <Text style={styles.scanPillText}>{t("home.scanPill")}</Text>
        </Pressable>
      </View>

      {/* While searching, the dashboard hides so the results sit right under
          the search bar. (`null` keeps its place, so the search box keeps
          the keyboard while the rest disappears.) */}
      {isSearching ? null : (
        <>
          {/* The money card folded: cash, sales and utang in one row, so products
              show without scrolling. Tap = the full card. What needs a look
              still shows: overdue utang, a low wallet, the goal bar. */}
          {today !== null && showMoney && !moneyOpen ? (
            <View ref={moneyRef} collapsable={false}>
              <Gradient tone="green" style={[styles.moneyCard, styles.moneyFolded]}>
                <View style={styles.foldedRow}>
                  <Pressable
                    style={({ pressed }) => [styles.foldedNumbers, pressed ? styles.pressed : null]}
                    onPress={toggleMoneyOpen}
                    accessibilityRole="button"
                    accessibilityLabel={t("home.openMoneyCard", {
                      cash: shownPeso(drawerNow),
                      sales: shownPeso(today.pesos),
                      utang: shownPeso(utangTotal),
                    })}
                  >
                    <FoldedNumbers
                      items={[
                        { label: t("home.foldedCash"), amount: shownPeso(drawerNow) },
                        { label: t("home.foldedSales"), amount: shownPeso(today.pesos) },
                        {
                          label: t("home.foldedUtang"),
                          amount: shownPeso(utangTotal),
                          badge: peopleOld > 0 ? t("home.dueCount", { count: peopleOld }) : undefined,
                        },
                      ]}
                    />
                  </Pressable>
                  <Pressable
                    style={styles.foldedButton}
                    onPress={toggleHideMoney}
                    hitSlop={{ top: 6, bottom: 6, left: 4, right: 4 }}
                    accessibilityRole="button"
                    accessibilityLabel={hideMoney ? t("home.showMoney") : t("home.hideMoney")}
                  >
                    <Icon name={hideMoney ? "visibility-off" : "visibility"} size={font(18)} color={colors.white} />
                  </Pressable>
                  <Pressable
                    style={styles.foldedButton}
                    onPress={toggleMoneyOpen}
                    hitSlop={{ top: 6, bottom: 6, left: 4, right: 8 }}
                    accessibilityRole="button"
                    accessibilityLabel={t("home.unfoldMoney")}
                  >
                    <Icon name="expand-more" size={font(22)} color={colors.white} />
                  </Pressable>
                </View>
                {/* Below ₱0 can't be right: this morning's cash wasn't typed */}
                {drawerNow < 0 && !hideMoney ? (
                  <Pressable onPress={() => setDrawerStartOpen(true)} hitSlop={8} style={styles.startLink} accessibilityRole="button">
                    <Text style={styles.startLinkText}>{t("drawerStart.below")} ›</Text>
                  </Pressable>
                ) : null}
                {/* Only when a wallet needs a top-up */}
                {hasLowWallet(walletBalances) ? (
                  <WalletLine compact balances={walletBalances} hidden={hideMoney} textStyle={styles.walletLine} />
                ) : null}
                {dailyGoal !== null && dailyGoal > 0 && !hideMoney ? (
                  <View style={styles.foldedGoal}>
                    <ProgressBar
                      value={today.pesos / dailyGoal}
                      color={colors.yellow}
                      track="rgba(255, 255, 255, 0.22)"
                      height={4}
                    />
                  </View>
                ) : null}
              </Gradient>
            </View>
          ) : null}

          {/* The money card, like GCash's balance card (Settings can hide it) */}
          {today !== null && showMoney && moneyOpen ? (
            <View ref={moneyRef} collapsable={false}>
            <Gradient tone="green" style={styles.moneyCard}>
              {/* Decoration: two see-through circles in the corner */}
              <View style={styles.circleBig} pointerEvents="none" />
              <View style={styles.circleSmall} pointerEvents="none" />
              <View style={styles.moneyTopRow}>
                <Text style={styles.moneyLabel} numberOfLines={1}>
                  {t("home.cashCaps")}
                </Text>
                <Pressable
                  onPress={toggleHideMoney}
                  hitSlop={12}
                  style={styles.hidePill}
                  accessibilityRole="button"
                  accessibilityLabel={hideMoney ? t("home.showMoney") : t("home.hideMoney")}
                >
                  <Icon name={hideMoney ? "visibility-off" : "visibility"} size={font(15)} color={colors.white} />
                  <Text style={styles.hideText}>{hideMoney ? t("home.show") : t("home.hide")}</Text>
                </Pressable>
                {/* ⌃ = back to one row */}
                <Pressable
                  onPress={toggleMoneyOpen}
                  hitSlop={{ top: 12, bottom: 12, left: 2, right: 12 }}
                  style={styles.hidePill}
                  accessibilityRole="button"
                  accessibilityLabel={t("home.foldMoney")}
                >
                  <Icon name="expand-less" size={font(18)} color={colors.white} />
                </Pressable>
              </View>

              <View style={styles.moneyMainRow}>
                <Money value={drawerNow} size={30} color={colors.white} countUp smallCents hidden={hideMoney} />
                {/* Close the day lives on the Report screen (not in Simple mode) */}
                {simpleMode ? null : (
                <Pressable
                  onPress={() => router.push("/today")}
                  hitSlop={8}
                  style={styles.hidePill} // the same pill as "Hide" above
                  accessibilityRole="link"
                  accessibilityLabel={t("home.drawerCount")}
                >
                  <Text style={styles.hideText}>{t("home.drawerCount")}</Text>
                  <Icon name="chevron-right" size={font(15)} color={colors.white} />
                </Pressable>
                )}
              </View>
              {/* What was in the drawer before the first sale. It's counted in above */}
              <Pressable onPress={() => setDrawerStartOpen(true)} hitSlop={8} style={styles.startLink} accessibilityRole="button">
                <Text style={styles.startLinkText}>
                  {drawerStart !== null ? t("drawerStart.line", { amount: shownPeso(drawerStart) }) : t("drawerStart.add")} ›
                </Text>
              </Pressable>
              {/* The wallets: "GCash ₱1,500 · Load SIM ₱80" (only ones set) */}
              <WalletLine compact balances={walletBalances} hidden={hideMoney} textStyle={styles.walletLine} />

              {/* Today's sales | the utang outside: two halves, each a small
                  label, the amount, and a short note UNDER it ("39 items
                  sold"). Beside the amount the note got cut with "…"
                  (Mikkei, 2026-10-29). */}
              <View style={styles.miniRow}>
                <View style={styles.miniHalf}>
                  <Text style={styles.miniLabel} numberOfLines={1}>
                    {t("home.totalSalesToday")}
                  </Text>
                  <Money value={today.pesos} size={15} color={colors.white} hidden={hideMoney} />
                  <Text style={styles.miniSub} numberOfLines={1}>
                    {t("home.itemsSoldCount", { count: today.items })}
                  </Text>
                </View>
                <View style={styles.miniDivider} />
                <Pressable
                  style={({ pressed }) => [styles.miniHalf, pressed ? styles.pressed : null]}
                  onPress={() => router.push("/customers")}
                  hitSlop={8}
                  accessibilityRole="button"
                >
                  <View style={styles.miniLabelRow}>
                    <Text style={[styles.miniLabel, styles.flexShrink]} numberOfLines={1}>
                      {t("home.utangBalance")}
                    </Text>
                    {peopleOld > 0 ? (
                      <Text style={styles.dueBadge}>{t("home.dueCount", { count: peopleOld })}</Text>
                    ) : null}
                    <Icon name="chevron-right" size={font(14)} color={colors.white} />
                  </View>
                  <Money value={utangTotal} size={15} color={colors.white} hidden={hideMoney} />
                  <Text style={styles.miniSub} numberOfLines={1}>
                    {today.paymentsReceived > 0
                      ? t("home.paidToday", { amount: formatPeso(today.paymentsReceived) })
                      : peopleOwing === 0
                        ? t("home.nobodyOwes")
                        : t("home.peopleOwe", { count: peopleOwing })}
                  </Text>
                </Pressable>
              </View>

              {/* Today's goal (set in Settings): "₱1,250 of ₱2,000" + a bar */}
              {dailyGoal !== null && dailyGoal > 0 && !hideMoney ? (
                <View style={styles.goalBox}>
                  <View style={styles.goalTextRow}>
                    {today.pesos >= dailyGoal ? <Mascot pose="celebrate" size={30} /> : null}
                    <Text style={styles.goalText} numberOfLines={1}>
                      {today.pesos >= dailyGoal
                        ? t("home.goalReached")
                        : t("home.goalProgress", { sold: shownPeso(today.pesos), goal: formatPeso(dailyGoal) })}
                    </Text>
                    <Text style={styles.goalPercent}>{goalPercent(today.pesos, dailyGoal)}%</Text>
                  </View>
                  <ProgressBar
                    value={today.pesos / dailyGoal}
                    color={colors.yellow}
                    track="rgba(255, 255, 255, 0.22)"
                  />
                </View>
              ) : null}
            </Gradient>
            </View>
          ) : null}

          {/* The GCash helper: GCash / Maya notifications to record in one tap
              (only in real builds; asks once to be turned on) */}
          <WalletInbox
            openService={(prefill) => openServicesRef.current?.(prefill)}
            onMessage={(message, tone) => {
              setToastRestock(null);
              setToastTone(tone);
              setToast(message);
            }}
          />

          {/* GCash / Maya sales the owner hasn't seen in their app yet */}
          <UnseenPayments />

          {/* ("Finish setting up Sarry" moved to the More tab, 2026-11-06: it sat between
              the money and the shortcuts on every visit) */}

          {/* Fast operations: the first 5 tiles + "More", 3 per row (Settings can hide them).
              No "FAST OPERATIONS" heading: the tiles say what they are (~30 px more for products) */}
          {showTiles ? (
            <>
            <View style={styles.tileGrid} ref={tilesRef} collapsable={false}>
              {/* `still`: no slide-in. Home is opened many times a day, and the
                  slide could get stuck halfway (Fast Sell sat 25 px low,
                  under Low stock: [[Fast Sell tile stuck lower than its row]]) */}
              {homeOps.map((op, index) => (
                <Tile key={op.id} index={index} {...op} compact still />
              ))}
              <Tile
                compact
                still
                index={HOME_TILES}
                icon="apps"
                cartoon="more"
                title={t("home.moreTile")}
                subtitle={t("home.moreSub")}
                tone="grey"
                onPress={() => openMoreRef.current?.()}
              />
            </View>
            </>
          ) : null}

          {/* 1-tap counter staples: the starred products, "+ Sell" sells 1 */}
          {favorites.length > 0 && homeProducts !== "hidden" ? (
            <>
              <View style={styles.sectionRow}>
                <Text style={[styles.sectionCaps, styles.flex1, styles.noMargin]}>{t("home.staples")}</Text>
                <Text style={styles.sectionHint}>{t("home.staplesHint")}</Text>
              </View>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.stapleRow}>
                {favorites.map((item) => {
                  const soldOut = item.trackStock && item.stock === 0;
                  return (
                    <PressableScale
                      key={item.id}
                      disabled={soldOut}
                      style={[styles.stapleCard, soldOut ? styles.soldOut : null]}
                      onPress={() => handleSell(item, 1)}
                      // Hold = the same small menu as the product cards
                      onLongPress={(event) => onHoldCard(item, event.nativeEvent.pageX, event.nativeEvent.pageY)}
                      accessibilityLabel={t("home.quickSellLabel", { name: item.name, price: formatPeso(item.price) })}
                    >
                      <Thumb photo={item.photo} name={item.name} category={item.category} size={40} />
                      <Text style={styles.stapleName} numberOfLines={1}>
                        {item.name}
                      </Text>
                      <Text style={styles.staplePrice}>{soldOut ? t("home.out") : item.price > 0 ? formatPeso(item.price) : t("priceAsk.setPrice")}</Text>
                      <View style={styles.staplePlus}>
                        <Text style={styles.staplePlusText}>{t("home.plusSell")}</Text>
                      </View>
                    </PressableScale>
                  );
                })}
              </ScrollView>
            </>
          ) : null}

          {/* Grid switched off: one row to the full list instead */}
          {!showGrid ? (
            <PressableScale style={styles.productsLink} onPress={() => router.push("/catalogue")} accessibilityLabel={t("home.seeAll")}>
              <SarryIcon name="restock" size={font(30)} />
              <View style={styles.flex1}>
                <Text style={styles.productsLinkTitle}>{t("home.productsLink", { count: products.length })}</Text>
                <Text style={styles.productsLinkHint}>{t("home.productsLinkHint")}</Text>
              </View>
              <Text style={styles.seeAll}>{t("home.seeAll")} ›</Text>
            </PressableScale>
          ) : (
            <View style={styles.sectionRow}>
              <Text style={[styles.sectionCaps, styles.flex1, styles.noMargin]}>{t("home.inventory")}</Text>
              {/* (No "Total: 5 items" here: the All (5) chip right under says it) */}
              {/* The Catalogue: all products as big picture cards */}
              <Pressable onPress={openSeeAll} hitSlop={10} accessibilityRole="link">
                <Text style={styles.seeAll}>{t("home.seeAll")} ›</Text>
              </Pressable>
            </View>
          )}
        </>
      )}

      {isSearching ? (
        <Text style={styles.resultsTitle}>
          {shownProducts.length === 1 ? t("home.resultsOne") : t("home.resultsMany", { count: shownProducts.length })}
        </Text>
      ) : !showGrid ? null : (
        // All chips in ONE sideways row: All / Low / Loose, then the categories.
        // onLayout: where the row sits in the list, so the sticky bar knows
        // when it has scrolled away (y is measured from the top of the list)
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.chipRow}
          onLayout={(event) => {
            chipRowY.current = event.nativeEvent.layout.y;
          }}
        >
          {chipList}
        </ScrollView>
      )}
    </View>
  );

  // The last-sale pill (a sale from the last 5 minutes): docked above the tab
  // bar, NOT in the list. In the list it pushed every card down ~44 px right
  // after a sale, so the next quick tap could land on the wrong product.
  // Hidden while typing a search (the keyboard would lift it over the results).
  const showUndoPill = recentSale !== null && search === "";

  // Under the list: the person who owes the most, as a gentle reminder
  const seeAllRow =
    !isSearching && moreProducts > 0 ? (
      <PressableScale
        style={styles.seeAllRow}
        onPress={openSeeAll}
        accessibilityLabel={t("home.seeAllCount", { count: matchingProducts.length })}
      >
        <Text style={styles.seeAllRowText}>{t("home.seeAllCount", { count: matchingProducts.length })}</Text>
        <Icon name="chevron-right" size={font(20)} color={colors.green} />
      </PressableScale>
    ) : null;

  const footer =
    !isSearching && biggest !== null ? (
      <PressableScale
        style={styles.reminder}
        onPress={() => router.push({ pathname: "/customer/[id]", params: { id: biggest.id } })}
        accessibilityLabel={t("home.owesReminder", { name: biggest.name, amount: shownPeso(biggest.balance) })}
      >
        <View style={styles.reminderIcon}>
          <SarryIcon name="utang" size={font(26)} />
        </View>
        <View style={styles.flex1}>
          <Text style={styles.reminderLabel}>{t("home.biggestUtang")}</Text>
          <Text style={styles.reminderTitle} numberOfLines={1}>
            {t("home.owesReminder", { name: biggest.name, amount: shownPeso(biggest.balance) })}
          </Text>
          {biggest.unpaidSince !== null ? (
            <Text style={styles.reminderSub} numberOfLines={1}>
              {t("home.owesSince", { date: shortDate(biggest.unpaidSince), days: daysWords(daysOld(biggest.unpaidSince)) })}
            </Text>
          ) : null}
        </View>
        <View style={styles.reminderButton}>
          <Text style={styles.reminderButtonText}>{t("home.open")}</Text>
        </View>
      </PressableScale>
    ) : null;

  return (
    // paddingTop: the list stops under the status bar (the time, the battery)
    <KeyboardSafe style={[styles.screen, { paddingTop: insets.top }]}>
      {/* The mint glow behind the top (logo, Sarry), fading into the page.
          It stays put; the list scrolls over it. pointerEvents="none": taps
          go through it. */}
      <LinearGradient
        pointerEvents="none"
        colors={[colors.glowTop, colors.background]}
        locations={[0.15, 1]}
        style={[styles.glow, { height: insets.top + 300 }]}
      />
      {/* Nothing to see: marks the top of the list for the first-time tour,
          which puts each stop just below it */}
      <View ref={headerRef} collapsable={false} style={styles.topMark} />
      {/* The list + the sticky bar floating over its top edge. Only once
          everything is loaded, then it fades in whole (no pieces popping in);
          until then an empty space of the same size. */}
      {!loaded ? (
        <View style={styles.flex1} />
      ) : (
      <Animated.View entering={FadeIn.duration(200)} style={styles.flex1}>
      <FlatList
        ref={listRef}
        onScroll={(e) => {
          scrollY.current = e.nativeEvent.contentOffset.y;
          // Only set state when it flips (not on every scroll event), so
          // scrolling doesn't redraw Home. > 0: the row has been measured.
          const pastChips = chipRowY.current > 0 && scrollY.current > chipRowY.current;
          if (pastChips !== stuckRef.current) {
            stuckRef.current = pastChips;
            setStuck(pastChips);
          }
          // Scrolled back up so the bottom of the screen is inside the real
          // content again: the chip's extra room isn't on the screen any more,
          // so taking it away moves nothing you can see
          if (keepHeightRef.current > 0 && scrollY.current + listHeight <= contentEnd.current + tabBarClearance) {
            keepHeightRef.current = 0;
            setKeepHeight(0);
          }
        }}
        scrollEventThrottle={32}
        data={shownProducts}
        keyExtractor={(item) => item.id.toString()}
        ListHeaderComponent={header}
        // The footer's wrapper measures where the real content ends
        ListFooterComponent={
          <View
            onLayout={(event) => {
              contentEnd.current = event.nativeEvent.layout.y + event.nativeEvent.layout.height;
            }}
          >
            {seeAllRow}
            {footer}
          </View>
        }
        refreshControl={pull.control}
        onLayout={(event) => setListHeight(event.nativeEvent.layout.height)}
        // With the pill showing, extra room at the end so the last cards can
        // scroll out from under it (this only grows the end: nothing moves).
        // minHeight: the chip's extra room (keepHeight), only right after a chip.
        contentContainerStyle={[
          styles.content,
          showUndoPill ? styles.contentWithPill : null,
          keepHeight > 0 ? { minHeight: keepHeight } : null,
        ]}
        // Lets you tap Sell / − / + while the keyboard is open
        keyboardShouldPersistTaps="handled"
        ListEmptyComponent={
          loadFailed && products.length === 0 ? (
            <EmptyState
              icon="alert-circle-outline"
              title={t("empty.loadFailedTitle")}
              message={t("empty.loadFailedMessage")}
              actionLabel={t("empty.tryAgain")}
              onAction={loadAll}
            />
          ) : !showGrid ? null : products.length > 0 && search !== "" ? (
            // Sarry looks around: nothing found
            // The button opens Add with the searched name filled in
            <EmptyState
              icon="search-outline"
              title={t("home.noMatch", { search: search })}
              actionLabel={t("home.addAsProduct", { name: search.trim() })}
              onAction={() => router.push({ pathname: "/add", params: { name: search.trim() } })}
            />
          ) : products.length === 0 ? (
            // A new store: two ways to start, right here (not "Tap Add" and a hunt)
            <EmptyState
              icon="cube-outline"
              mascot="happy"
              title={t("home.emptyTitle")}
              message={t("home.emptyText")}
              actionLabel={t("welcome.scanFirst")}
              onAction={() => router.push("/add")}
              secondLabel={t("welcome.pickCommon")}
              onSecond={() => router.push("/essentials")}
            />
          ) : (
            <Text style={styles.empty}>{t("home.nothingHere")}</Text>
          )
        }
        // 3 small cards per row: many products fit on one screen (2 at big
        // text). Loose / No barcode: 2 big photo cards per row. (key: React Native can't change
        // numColumns on a list that's already showing, so a new key = a new list.)
        key={"grid-" + columns}
        numColumns={columns}
        columnWrapperStyle={styles.gridRow}
        renderItem={({ item, index }) =>
          bigGrid ? (
            <PhotoCard item={item} size={photoSize} onSell={onSellCard} onMore={onMoreCard} onHold={onHoldCard} onTakePhoto={onTakePhotoCard} snapCount={snapCounts[item.id] ?? 0} />
          ) : (
            <ProductCard
              item={item}
              index={index}
              fadeIn={!cardsFadedIn.current}
              onSell={onSellCard}
              onMore={onMoreCard}
              onHold={onHoldCard}
              cardRef={index === 0 ? firstCardRef : undefined}
              imageWidth={cardImageWidth}
              wide={columns === 2}
            />
          )
        }
        // Draw about 2 screens of rows at first, then a few more at a time;
        // rows far off screen are let go (big lists stay light)
        initialNumToRender={18}
        maxToRenderPerBatch={12}
        windowSize={7}
        removeClippedSubviews
      />

      {/* Sticky bar: once the chips have scrolled away, search + the chips
          wait at the top. Only while browsing the grid (not while searching). */}
      {stuck && !isSearching && showGrid ? (
        <Animated.View entering={FadeIn.duration(150)} exiting={FadeOut.duration(120)} style={styles.stickyBar}>
          <Pressable
            style={({ pressed }) => [styles.stickySearch, pressed ? styles.pressed : null]}
            onPress={goToSearch}
            hitSlop={6}
            accessibilityRole="search"
            accessibilityLabel={t("home.searchItems")}
          >
            <Icon name="search" size={font(20)} color={colors.textSoft} />
          </Pressable>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.stickyChips}
            style={styles.flex1}
          >
            {chipList}
          </ScrollView>
        </Animated.View>
      ) : null}
      </Animated.View>
      )}

      {/* "1 × Coke · Sukli | Undo · ×", a slim strip on top of the tab bar */}
      {showUndoPill && recentSale !== null ? (
        <LastSaleBar
          sale={recentSale}
          totalText={stripTotal !== null ? t("home.lastSaleTotal", { total: shownPeso(stripTotal) }) : undefined}
          onUndo={confirmUndo}
          onSukli={openSukli}
          style={styles.undoDock}
        />
      ) : null}

      {/* Sukli for the whole customer (opened from the Last sale bar) */}
      <Sheet visible={sukliOpen} title={t("counter.sukliTitle")} onClose={() => setSukliOpen(false)}>
        <ChangeCalculator total={sukliTotal} onGivenChange={setSukliGiven} showTotal />
        <Button
          title={t("common.done")}
          mIcon="done-all"
          color="green"
          size="big"
          style={styles.sukliDone}
          onPress={finishSukli}
        />
      </Sheet>

      {/* Long-press / ⋯ on a card: how many, then Sell (or open the product) */}
      <Sheet visible={qtyProduct !== null} title={qtyProduct !== null ? qtyProduct.name : ""} onClose={() => setQtyProduct(null)}>
        {qtyProduct !== null ? (
          <View>
            <Text style={styles.qtyInfo}>
              {qtyProduct.trackStock
                ? t("home.eachLeft", { price: formatPeso(qtyProduct.price), count: qtyProduct.stock })
                : t("home.each", { price: formatPeso(qtyProduct.price) })}
            </Text>
            {/* Loose items only: sell by peso amount (chips, or type one) */}
            {!qtyProduct.trackStock ? (
              <View style={styles.amountBox}>
                <Text style={styles.amountTitle}>{t("home.byAmount")}</Text>
                <View style={styles.qtyChips}>
                  {AMOUNT_CHIPS.map((amount) => (
                    <Pressable
                      key={amount}
                      style={({ pressed }) => [styles.qtyChip, pressed ? styles.pressed : null]}
                      onPress={() => {
                        const product = qtyProduct;
                        setQtyProduct(null);
                        handleSellAmount(product, amount);
                      }}
                      accessibilityRole="button"
                      accessibilityLabel={t("home.sellAmount", { amount: formatPeso(amount) })}
                    >
                      <Text style={styles.qtyChipText}>₱{amount}</Text>
                    </Pressable>
                  ))}
                </View>
                <View style={styles.amountRow}>
                  <Input
                    prefix="₱"
                    placeholder={t("home.otherAmount")}
                    keyboardType="decimal-pad"
                    value={amountText}
                    onChangeText={(text) => {
                      setAmountText(text);
                      setAmountBad(null);
                    }}
                    shake={amountBad !== null ? amountBad.count : 0}
                    error={amountBad !== null ? amountBad.message : null}
                    containerStyle={styles.flex1}
                  />
                  <Button title={t("product.sellShort")} color="green" onPress={sellTypedAmount} />
                </View>
                {/* One tap for a common amount (ice ₱10, rice ₱50...) */}
                <AmountChips
                  amounts={[5, 10, 20, 50]}
                  value={amountText}
                  onPick={(amount) => {
                    setAmountText(String(amount));
                    setAmountBad(null);
                  }}
                />
                <Text style={styles.amountTitle}>{t("home.byPiece")}</Text>
              </View>
            ) : null}
            <View style={styles.qtyRow}>
              <Pressable
                style={({ pressed }) => [styles.qtyButton, pressed ? styles.pressed : null]}
                onPress={() => setQuantity(qtyCount - 1)}
                hitSlop={6}
                accessibilityRole="button"
                accessibilityLabel={t("home.less")}
              >
                <Icon name="remove" size={font(26)} color={colors.textSoft} />
              </Pressable>
              <Text style={styles.qtyCount}>{qtyCount}</Text>
              <Pressable
                style={({ pressed }) => [styles.qtyButton, styles.qtyPlus, pressed ? styles.pressed : null]}
                onPress={() => setQuantity(qtyCount + 1)}
                hitSlop={6}
                accessibilityRole="button"
                accessibilityLabel={t("home.more")}
              >
                <Icon name="add" size={font(26)} color={colors.green} />
              </Pressable>
            </View>
            <View style={styles.qtyChips}>
              {/* A chip for more than the shelf has is dimmed and can't be tapped
                  (before, ×10 with 9 left quietly picked 9) */}
              {[2, 3, 5, 10].map((count) => (
                <Pressable
                  key={count}
                  style={[
                    styles.qtyChip,
                    qtyCount === count ? styles.qtyChipOn : null,
                    qtyProduct.trackStock && count > qtyProduct.stock ? styles.qtyChipOff : null,
                  ]}
                  onPress={() => setQuantity(count)}
                  disabled={qtyProduct.trackStock && count > qtyProduct.stock}
                  accessibilityRole="button"
                  accessibilityState={{ disabled: qtyProduct.trackStock && count > qtyProduct.stock }}
                >
                  <Text style={[styles.qtyChipText, qtyCount === count ? styles.qtyChipTextOn : null]}>
                    ×{count}
                  </Text>
                </Pressable>
              ))}
            </View>
            <Button
              title={
                hasNoPrice(qtyProduct)
                  ? t("home.sellQtyNoPrice", { count: qtyCount })
                  : t("home.sellQty", { count: qtyCount, price: formatPeso(qtyProduct.price * qtyCount) })
              }
              color="green"
              size="big"
              disabled={qtyProduct.trackStock && qtyProduct.stock === 0}
              onPress={sellFromSheet}
            />
            <Pressable
              style={styles.openProduct}
              onPress={() => {
                const id = qtyProduct.id;
                // The product screen draws this at once (no empty slide-in)
                rememberProduct(qtyProduct);
                setQtyProduct(null);
                router.push({ pathname: "/product/[id]", params: { id: id } });
              }}
              hitSlop={8}
              accessibilityRole="link"
            >
              <Text style={styles.openProductText}>{t("home.openProduct")} ›</Text>
            </Pressable>
            {qtyProduct.trackStock ? (
              <Pressable
                style={styles.openProduct}
                onPress={() => {
                  const product = qtyProduct;
                  setQtyProduct(null);
                  openRestockFor(product);
                }}
                hitSlop={8}
                accessibilityRole="button"
              >
                <Text style={styles.openProductText}>{t("home.restockThis")} ›</Text>
              </Pressable>
            ) : null}
          </View>
        ) : null}
      </Sheet>

      {/* Hold a card: the small menu by the finger (keeps its own state) */}
      <CardHoldMenu openRef={openHoldRef} actionsRef={holdActionsRef} />
      {pinModal}

      {/* "✓ Sold 2 × Coke · ₱40.00" slides in at the top */}
      <Toast
        message={toast}
        tone={toastTone}
        onHide={() => {
          setToast(null);
          setToastRestock(null);
        }}
        action={
          toastRestock !== null
            ? { label: t("home.restockCaps"), onPress: () => openRestockFor(toastRestock) }
            : undefined
        }
      />

      {/* Restock tile: a delivery of MANY products (no dates) */}
      <ProductPicker
        visible={restockPickerOpen}
        mode="restock"
        title={t("home.restockPickerTitle")}
        confirmLabel={t("home.restockPickerConfirm")}
        onCancel={() => setRestockPickerOpen(false)}
        onConfirm={handleRestockPicked}
      />

      {/* Restock ONE product: the same sheet as its product screen */}
      <ProductPicker
        visible={oneRestock !== null}
        mode="restock"
        askExpiry
        oneProduct
        preselect={oneRestock ?? undefined}
        title={t("product.restockOneTitle", { name: oneRestockName })}
        confirmLabel={t("home.restockPickerConfirm")}
        onCancel={() => setOneRestock(null)}
        onConfirm={handleRestockPicked}
      />


      {/* The feature tour ("Ipakita ni Sarry") */}

      {/* The More tile: every fast operation, same big tiles */}
      <AddChoiceSheet openRef={openAddChoiceRef} />
      <MoreOpsSheet
        ops={shownOps}
        homeIds={homeOps.map((op) => op.id)}
        onChoose={chooseHomeTools}
        openRef={openMoreRef}
      />
      {/* GCash & load: saved → the drawer reloads, with UNDO */}
      <DrawerStartSheet
        visible={drawerStartOpen}
        onClose={() => setDrawerStartOpen(false)}
        onSaved={setDrawerStart}
      />
      <ServiceSheet
        openRef={openServicesRef}
        onSaved={(serviceId, message) => {
          loadAll();
          showUndo(message, async () => {
            await deleteService(db, serviceId);
            await loadAll();
          });
        }}
      />
    </KeyboardSafe>
  );
}

// Sizes follow the Stitch code (design/stitch/v2/home-compact.html): small,
// dense text and controls, with hitSlop making the tap areas bigger than
// they look.
function makeStyles({ colors, font }: Theme) {
  return StyleSheet.create({
    screen: {
      flex: 1,
    },
    content: {
      paddingHorizontal: 14,
      paddingTop: 2,
      paddingBottom: tabBarClearance, // room above the raised Scan button
    },
    pressed: {
      opacity: 0.7,
    },
    flex1: {
      flex: 1,
    },
    amountBox: {
      marginBottom: 4,
    },
    amountTitle: {
      fontSize: font(13),
      fontFamily: fonts.label,
      color: colors.textSoft,
      marginBottom: 8,
    },
    amountRow: {
      flexDirection: "row",
      alignItems: "center",
      gap: 8,
      marginBottom: 16,
    },
    noMargin: {
      marginBottom: 0,
      marginTop: 0,
    },

    // Header
    glow: {
      position: "absolute",
      top: 0,
      left: 0,
      right: 0,
    },
    topMark: {
      height: 1,
    },
    appBar: {
      flexDirection: "row",
      alignItems: "center",
      gap: 10,
      paddingTop: 6,
      paddingHorizontal: 2, // the list already has 14 on each side
      paddingBottom: 6,
    },
    storeName: {
      fontSize: font(12),
      fontFamily: fonts.body,
      color: colors.textMuted,
      marginTop: 2,
    },
    bell: {
      width: BELL_SIZE,
      height: BELL_SIZE,
      borderRadius: BELL_SIZE / 2,
      borderWidth: 1,
      borderColor: colors.border,
      backgroundColor: colors.card,
      alignItems: "center",
      justifyContent: "center",
    },
    // Worked out from the bell's size, not guessed: the dot's centre sits on
    // the bell's rim at the 45° (top-right) point. A square corner would put
    // it outside a round bell. (The bell has a 1 px border, so the room
    // inside is BELL_SIZE − 2.)
    bellDot: {
      position: "absolute",
      top: bellDotOffset,
      right: bellDotOffset,
      width: BELL_DOT_SIZE,
      height: BELL_DOT_SIZE,
      borderRadius: BELL_DOT_SIZE / 2,
      borderWidth: 1.5,
      borderColor: colors.background,
      backgroundColor: colors.red,
    },

    // Search
    searchBar: {
      flexDirection: "row",
      alignItems: "center",
      minHeight: 46, // grows with Large / Extra large text
      paddingLeft: 12,
      paddingRight: 5,
      borderRadius: radius.medium,
      borderWidth: 1,
      borderColor: colors.border,
      backgroundColor: colors.card,
      marginBottom: 12,
    },
    searchInput: {
      flex: 1,
      paddingHorizontal: 8,
      paddingVertical: 6,
      fontSize: font(14),
      fontFamily: fonts.body,
      color: colors.text,
    },
    clearButton: {
      padding: 6,
    },
    scanPill: {
      flexDirection: "row",
      alignItems: "center",
      gap: 4,
      minHeight: 34, // grows with Large / Extra large text
      paddingHorizontal: 10,
      borderRadius: radius.small + 2,
      borderWidth: 1,
      borderColor: colors.green,
      backgroundColor: colors.greenBg,
    },
    scanPillText: {
      fontSize: font(13),
      fontFamily: fonts.label,
      color: colors.green,
    },
    // Money card
    moneyCard: {
      padding: 14, // (was 16: Home polish step 4, products show sooner)
      borderRadius: radius.large + 2,
      marginBottom: 12,
      overflow: "hidden", // the circles stay inside the rounded card
      shadowColor: colors.green,
      shadowOpacity: 0.3,
      shadowRadius: 14,
      shadowOffset: { width: 0, height: 6 },
      elevation: 6,
    },
    moneyFolded: {
      paddingVertical: 6,
      paddingRight: 6,
    },
    foldedRow: {
      flexDirection: "row",
      alignItems: "center",
      gap: 2,
    },
    // The three numbers share the room; tapping any of them opens the card
    foldedNumbers: {
      flex: 1,
      paddingVertical: 5, // the whole row is 44+ to tap
    },
    // Each number is as wide as it needs; the rest of the room goes between
    foldedItems: {
      flexDirection: "row",
      justifyContent: "space-between",
      gap: FOLDED_GAP,
      paddingRight: 6, // before the eye
    },
    foldedItem: {
      flexShrink: 1,
    },
    // 36 wide to look at, 44+ to tap (hitSlop)
    foldedButton: {
      width: 36,
      minHeight: 40,
      alignItems: "center",
      justifyContent: "center",
    },
    foldedAmount: {
      fontFamily: fonts.money, // its size comes from FoldedNumbers
      fontVariant: ["tabular-nums"],
      color: colors.white,
    },
    foldedGoal: {
      marginTop: 4,
      marginBottom: 4,
      marginRight: 8,
    },
    circleBig: {
      position: "absolute",
      width: 220,
      height: 220,
      borderRadius: 110,
      top: -90,
      right: -70,
      backgroundColor: "rgba(255, 255, 255, 0.07)",
    },
    circleSmall: {
      position: "absolute",
      width: 120,
      height: 120,
      borderRadius: 60,
      bottom: -50,
      right: 40,
      backgroundColor: "rgba(0, 0, 0, 0.08)",
    },
    moneyTopRow: {
      flexDirection: "row",
      alignItems: "center",
      gap: 6,
    },
    moneyLabel: {
      flex: 1,
      fontSize: font(11),
      fontFamily: fonts.label,
      letterSpacing: 0.8,
      textTransform: "uppercase",
      color: colors.white,
      opacity: 0.9,
    },
    hidePill: {
      flexDirection: "row",
      alignItems: "center",
      gap: 4,
      // grows with the text size (a fixed height cut "Hide" at Extra large)
      minHeight: font(26),
      paddingHorizontal: 10,
      borderRadius: 999,
      backgroundColor: "rgba(255, 255, 255, 0.16)", // white, mostly see-through
    },
    hideText: {
      fontSize: font(12),
      fontFamily: fonts.label,
      color: colors.white,
    },
    moneyMainRow: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      gap: 8,
      marginTop: 4,
    },
    startLink: {
      alignSelf: "flex-start",
      marginTop: 4,
      paddingVertical: 4,
    },
    startLinkText: {
      fontSize: font(13),
      fontFamily: fonts.label,
      color: colors.white,
    },
    walletLine: {
      marginTop: 4,
      color: colors.white,
      opacity: 0.9,
    },
    miniRow: {
      flexDirection: "row",
      gap: 12,
      marginTop: 10,
      paddingTop: 10,
      borderTopWidth: 1,
      borderTopColor: "rgba(255, 255, 255, 0.18)",
    },
    // One half of the line: a small label, then the amount + a short note
    miniHalf: {
      flex: 1,
      gap: 2,
    },
    // The thin line between the two halves
    miniDivider: {
      width: 1,
      backgroundColor: "rgba(255, 255, 255, 0.18)",
    },
    miniLabelRow: {
      flexDirection: "row",
      alignItems: "center",
      gap: 4,
    },
    flexShrink: {
      flexShrink: 1, // may get narrower (and cut with …) so the rest fits
    },
    miniLabel: {
      fontSize: font(11),
      fontFamily: fonts.body,
      color: colors.white,
      opacity: 0.85,
    },
    goalBox: {
      marginTop: 12,
      gap: 6,
    },
    goalTextRow: {
      flexDirection: "row",
      alignItems: "center",
      gap: 8,
    },
    goalText: {
      flex: 1,
      fontSize: font(11),
      fontFamily: fonts.bodyMedium,
      color: colors.white,
    },
    goalPercent: {
      fontSize: font(11),
      fontFamily: fonts.label,
      color: colors.white,
    },
    miniSub: {
      fontSize: font(11),
      fontFamily: fonts.body,
      color: colors.white,
      opacity: 0.8,
    },
    dueBadge: {
      fontSize: font(9),
      fontFamily: fonts.label,
      color: colors.white,
      backgroundColor: colors.purple,
      paddingHorizontal: 6,
      paddingVertical: 1,
      borderRadius: 999,
      overflow: "hidden",
    },

    // The last-sale pill, docked above the tab bar.
    // bottom 34 = the raised Scan button sticks out 26 px above the bar, + 8
    sukliDone: {
      marginTop: 16,
    },
    // Kept mounted but not drawn (Sarry's greeting while a search is typed)
    hidden: {
      display: "none",
    },
    // The Last sale strip sits right on the tab bar (the Scan button shows
    // through its middle gap). Before: a pill 34 above it, over the tiles.
    undoDock: {
      position: "absolute",
      left: 0,
      right: 0,
      bottom: 0,
    },
    // The sticky search + chips bar over the list's top edge. A card-colored
    // strip with a shadow: it also gives the fixed header a clean bottom edge
    // (before, the tiles were cut off sharply under it).
    stickyBar: {
      position: "absolute",
      top: 0,
      left: 0,
      right: 0,
      flexDirection: "row",
      alignItems: "center",
      gap: 8,
      paddingLeft: 14,
      paddingVertical: 8,
      backgroundColor: colors.card,
      ...cardShadow,
      elevation: 4,
    },
    stickySearch: {
      minWidth: 36,
      minHeight: 36, // grows with the icon at Large / Extra large text
      padding: 8,
      borderRadius: 999,
      alignItems: "center",
      justifyContent: "center",
      backgroundColor: colors.greyBg,
    },
    stickyChips: {
      gap: 6,
      paddingRight: 14,
    },
    // Room for the pill (44) + its gap, on top of the usual tab bar room
    contentWithPill: {
      paddingBottom: tabBarClearance + 56,
    },

    // Section titles
    sectionCaps: {
      fontSize: font(12),
      fontFamily: fonts.label,
      letterSpacing: 1,
      textTransform: "uppercase",
      color: colors.textSoft,
      marginBottom: 8,
    },
    sectionRow: {
      flexDirection: "row",
      alignItems: "center",
      gap: 6,
      marginBottom: 8,
    },
    seeAll: {
      fontSize: font(12),
      fontFamily: fonts.label,
      color: colors.green,
      marginLeft: 8,
    },
    sectionHint: {
      fontSize: font(11),
      fontFamily: fonts.body,
      color: colors.textMuted,
    },
    resultsTitle: {
      fontSize: font(12),
      fontFamily: fonts.body,
      color: colors.textMuted,
      marginBottom: 8,
      marginLeft: 2,
    },

    // Fast operations
    tileGrid: {
      flexDirection: "row",
      flexWrap: "wrap", // 3 tiles per row, then the next row
      justifyContent: "space-between", // the leftover space becomes the gaps
      rowGap: 10,
      marginBottom: 16,
    },
    tileOuter: {
      // 3 × 32% = 96%; the other 4% is shared out as the gaps.
      // (Store feedback: 4 per row was too small to press.)
      width: "32%",
    },
    tile: {
      alignItems: "center",
      paddingVertical: 10, // compact, so the products show without scrolling
      paddingHorizontal: 4,
      borderRadius: radius.medium,
      backgroundColor: colors.card,
      ...cardShadow, // a soft shadow instead of a border
    },
    // Choosing the Home tools: every tile has a thin outline, a chosen one a
    // green one (same width, so nothing moves when you tap)
    tileChoosing: {
      borderWidth: 2,
      borderColor: colors.border,
    },
    tileChosen: {
      borderColor: colors.green,
      backgroundColor: colors.greenBg,
    },
    chooseHint: {
      marginBottom: 12,
      fontSize: font(14),
      fontFamily: fonts.body,
      color: colors.textSoft,
    },
    chooseOpen: {
      alignSelf: "flex-start",
      marginBottom: 12,
    },
    chooseButton: {
      marginTop: 10,
    },
    tileIcon: {
      width: 42,
      height: 42,
      borderRadius: 14, // a soft rounded square (Stitch)
      alignItems: "center",
      justifyContent: "center",
      marginBottom: 6,
    },
    countBubble: {
      position: "absolute",
      top: 4,
      right: 4,
      // grows with the text size, so a big "12" still fits
      minWidth: font(18),
      height: font(18),
      borderRadius: font(9),
      paddingHorizontal: 4,
      borderWidth: 1.5,
      borderColor: colors.card,
      alignItems: "center",
      justifyContent: "center",
    },
    // Android adds extra room above the letters (font padding) and Plus
    // Jakarta Sans sits a little high: without these the number looked
    // off-center in its circle
    countText: {
      fontSize: font(10),
      lineHeight: font(12),
      fontFamily: fonts.label,
      color: colors.white,
      textAlign: "center",
      textAlignVertical: "center",
      includeFontPadding: false,
    },
    tileTitle: {
      fontSize: font(13),
      fontFamily: fonts.label,
      color: colors.text,
    },
    tileSubtitle: {
      // Only the big tiles (All tools sheet) show this line: a size up and
      // textSoft, so it reads on the dark card and in bright light
      fontSize: font(11),
      fontFamily: fonts.body,
      color: colors.textSoft,
      marginTop: 1,
    },
    // Compact tiles: the bubble on the tile's outer corner (inside, it would
    // sit on the end of the name)
    countBubbleCorner: {
      top: -6,
      right: -6,
    },
    // Home's compact tiles: the icon BESIDE the name (~52 px tall instead of
    // ~85). flexGrow: tiles in the same row stretch to the tallest one, so a
    // name on 2 lines ("Low stock") doesn't make the row uneven.
    tileRow: {
      flexGrow: 1,
      flexDirection: "row",
      gap: 6,
      minHeight: 48,
      paddingVertical: 8,
      paddingHorizontal: 6,
    },
    tileIconSmall: {
      width: 32,
      height: 32,
      borderRadius: 10,
      marginBottom: 0,
    },
    tileTitleRow: {
      flex: 1,
      lineHeight: font(16),
    },

    // 1-tap staples
    stapleRow: {
      gap: 8,
      paddingBottom: 16,
      paddingHorizontal: 1, // room for the card outlines
    },
    stapleCard: {
      width: 100,
      padding: 10,
      alignItems: "center",
      gap: 2,
      borderRadius: radius.medium,
      backgroundColor: colors.card,
      ...cardShadow, // a soft shadow instead of a border
    },
    soldOut: {
      opacity: 0.5,
    },
    stapleName: {
      fontSize: font(12),
      fontFamily: fonts.bodySemibold,
      color: colors.text,
      marginTop: 4,
    },
    staplePrice: {
      fontSize: font(13),
      fontFamily: fonts.money,
      fontVariant: ["tabular-nums"], // equal-width digits: amounts line up
      color: colors.green,
    },
    staplePlus: {
      alignSelf: "stretch",
      alignItems: "center",
      paddingVertical: 3,
      marginTop: 4,
      borderRadius: radius.small - 2,
      backgroundColor: colors.greenBg,
    },
    staplePlusText: {
      fontSize: font(11),
      fontFamily: fonts.label,
      color: colors.green,
    },

    // Chips
    chipRow: {
      gap: 6,
      paddingBottom: 10,
    },
    chip: {
      flexDirection: "row",
      alignItems: "center",
      gap: 5,
      minHeight: 36, // grows with Large / Extra large text (+ hitSlop: a 48 px tap)
      paddingHorizontal: 11,
      borderRadius: 999, // a pill
      borderWidth: 1,
    },
    chipText: {
      fontSize: font(12),
      fontFamily: fonts.label,
    },
    // The sort chip: same size as a chip, soft grey fill, icon + word
    sortChip: {
      flexDirection: "row",
      alignItems: "center",
      gap: 4,
      minHeight: 36,
      paddingHorizontal: 11,
      borderRadius: 999,
      backgroundColor: colors.greyBg,
    },
    sortChipText: {
      fontSize: font(12),
      fontFamily: fonts.label,
      color: colors.text,
    },
    empty: {
      fontSize: font(14),
      fontFamily: fonts.body,
      textAlign: "center",
      marginTop: 30,
      color: colors.textSoft,
    },

    // Product grid: 2 cards per row
    gridRow: {
      gap: 8,
    },
    // The small round 📷 on a big photo card without a photo
    cameraButton: {
      position: "absolute",
      top: 8,
      right: 8,
      width: 34,
      height: 34,
      borderRadius: 17,
      alignItems: "center",
      justifyContent: "center",
      backgroundColor: "rgba(0, 0, 0, 0.45)",
    },
    snapBadge: {
      position: "absolute",
      left: 8,
      bottom: 8,
      paddingHorizontal: 8,
      paddingVertical: 3,
      borderRadius: 999,
      backgroundColor: "rgba(0, 0, 0, 0.55)",
    },
    snapBadgeText: {
      fontSize: font(11),
      fontFamily: fonts.label,
      color: colors.white,
    },
    photoCard: {
      flex: 1, // half the row
      maxWidth: "49%", // ...also the last one when the row isn't full
      marginBottom: 8,
    },
    photoName: {
      fontSize: font(15),
      fontFamily: fonts.bodySemibold,
      color: colors.text,
      marginTop: 6,
      minHeight: font(36), // 2 lines, so the cards in a row line up
    },
    photoBottom: {
      flexDirection: "row",
      alignItems: "baseline",
      justifyContent: "space-between",
      gap: 6,
      marginTop: 2,
    },
    photoPrice: {
      flexShrink: 1,
      fontSize: font(18),
      fontFamily: fonts.money,
      fontVariant: ["tabular-nums"], // equal-width digits: amounts line up
      color: colors.green,
    },
    gridCard: {
      flex: 1, // each card takes a third of the row
      maxWidth: "32%", // ...also the last ones when the row isn't full
      marginBottom: 8,
    },
    gridInner: {
      flex: 1,
      padding: 8,
      borderRadius: radius.medium,
      backgroundColor: colors.card,
      ...cardShadow,
    },
    // 2 per row (big text): each card about half the row
    gridCardWide: {
      maxWidth: "49%",
    },
    // ⋯ on the picture's top-right corner: a small card-colored circle, so it
    // shows on any photo, light or dark (hitSlop makes the tap area bigger)
    moreButton: {
      position: "absolute",
      top: 4,
      right: 4,
      minWidth: 24,
      minHeight: 24,
      borderRadius: 999,
      alignItems: "center",
      justifyContent: "center",
      backgroundColor: colors.card,
    },
    // The ✓ flash after a tap-to-sell: centered on the picture
    soldFlash: {
      position: "absolute", // covers the whole picture
      top: 0,
      left: 0,
      right: 0,
      bottom: 0,
      alignItems: "center",
      justifyContent: "center",
    },
    soldFlashDot: {
      width: 40,
      height: 40,
      borderRadius: 20,
      alignItems: "center",
      justifyContent: "center",
      backgroundColor: colors.green,
    },
    thumb: {
      borderRadius: 10,
      alignItems: "center",
      justifyContent: "center",
    },
    gridName: {
      fontSize: font(12),
      lineHeight: font(16),
      fontFamily: fonts.bodySemibold,
      color: colors.text,
      marginTop: 6,
    },
    // Price + stock, pushed to the bottom of the card. (The card is as tall
    // as the tallest card in its row; marginTop auto puts the leftover space
    // above this, instead of an empty line under every short name.)
    gridBottom: {
      marginTop: "auto",
    },
    gridPrice: {
      fontSize: font(14),
      fontFamily: fonts.money,
      fontVariant: ["tabular-nums"], // equal-width digits: amounts line up
      color: colors.green,
      marginTop: 4,
    },
    gridStock: {
      fontSize: font(11),
      fontFamily: fonts.bodyMedium,
    },

    // The quantity sheet
    qtyInfo: {
      fontSize: font(14),
      fontFamily: fonts.body,
      color: colors.textSoft,
      marginBottom: 14,
    },
    qtyRow: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "center",
      gap: 24,
      marginBottom: 14,
    },
    qtyButton: {
      width: 56,
      height: 56,
      borderRadius: 16,
      backgroundColor: colors.greyBg,
      alignItems: "center",
      justifyContent: "center",
    },
    qtyPlus: {
      backgroundColor: colors.greenBg,
    },
    qtyCount: {
      minWidth: 56,
      textAlign: "center",
      fontSize: font(34),
      fontFamily: fonts.money,
      fontVariant: ["tabular-nums"], // equal-width digits: amounts line up
      color: colors.text,
    },
    qtyChips: {
      flexDirection: "row",
      justifyContent: "center",
      gap: 8,
      marginBottom: 16,
    },
    qtyChip: {
      paddingVertical: 8,
      paddingHorizontal: 16,
      borderRadius: 999,
      borderWidth: 1,
      borderColor: colors.border,
    },
    qtyChipOff: {
      opacity: 0.35,
    },
    qtyChipOn: {
      backgroundColor: colors.green,
      borderColor: colors.green,
    },
    qtyChipText: {
      fontSize: font(14),
      fontFamily: fonts.label,
      color: colors.text,
    },
    qtyChipTextOn: {
      color: colors.white,
    },
    openProduct: {
      alignSelf: "center",
      marginTop: 14,
    },
    openProductText: {
      fontSize: font(14),
      fontFamily: fonts.label,
      color: colors.blue,
    },

    // Reminder card under the list
    reminder: {
      flexDirection: "row",
      alignItems: "center",
      gap: 10,
      padding: 12,
      marginTop: 4,
      borderRadius: radius.medium,
      borderWidth: 1,
      borderColor: colors.purpleBg,
      backgroundColor: colors.card,
    },
    reminderIcon: {
      width: 38,
      height: 38,
      borderRadius: 19,
      backgroundColor: colors.purpleBg,
      alignItems: "center",
      justifyContent: "center",
    },
    reminderLabel: {
      fontSize: font(11),
      fontFamily: fonts.label,
      color: colors.purple,
      textTransform: "uppercase",
      letterSpacing: 0.5,
    },
    streakPill: {
      flexDirection: "row",
      alignItems: "center",
      gap: 3,
      paddingVertical: 6,
      paddingHorizontal: 10,
      marginRight: 8,
      borderRadius: 999,
      backgroundColor: colors.card,
      ...cardShadow,
    },
    streakText: {
      fontSize: font(15),
      fontFamily: fonts.title,
      color: colors.text,
    },
    closedBanner: {
      gap: 10,
      padding: 12,
      marginBottom: 12,
      borderRadius: radius.large,
      borderWidth: 1.5,
      borderColor: colors.purple,
      backgroundColor: colors.purpleBg,
    },
    closedTop: {
      flexDirection: "row",
      alignItems: "center",
      gap: 12,
    },
    closedButtons: {
      flexDirection: "row",
      gap: 8,
    },
    closedButton: {
      flex: 1,
      minHeight: 40,
      alignItems: "center",
      justifyContent: "center",
      borderRadius: 999,
      borderWidth: 1.5,
      borderColor: colors.purple,
      backgroundColor: colors.card,
    },
    closedButtonMain: {
      backgroundColor: colors.purple,
    },
    closedButtonText: {
      fontSize: font(14),
      fontFamily: fonts.label,
      color: colors.purple,
    },
    closedButtonTextMain: {
      color: colors.white,
    },
    seeAllRow: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "center",
      gap: 4,
      minHeight: 44,
      marginTop: 2,
      marginBottom: 8,
      // A white card like the ones around it: on the mint glow, a pale green
      // button had no edge and looked washed out
      borderRadius: radius.medium,
      backgroundColor: colors.card,
      ...cardShadow,
    },
    seeAllRowText: {
      fontSize: font(14),
      fontFamily: fonts.label,
      color: colors.green,
    },
    productsLink: {
      flexDirection: "row",
      alignItems: "center",
      gap: 12,
      padding: 12,
      marginTop: 4,
      borderRadius: radius.large,
      backgroundColor: colors.card,
      ...cardShadow,
    },
    productsLinkTitle: {
      fontSize: font(15),
      fontFamily: fonts.title,
      color: colors.text,
    },
    productsLinkHint: {
      fontSize: font(12),
      fontFamily: fonts.body,
      color: colors.textSoft,
    },
    closeCard: {
      flexDirection: "row",
      alignItems: "center",
      gap: 10,
      minHeight: 48, // one slim row
      paddingVertical: 6,
      paddingLeft: 12,
      paddingRight: 8,
      marginBottom: 10,
      borderRadius: radius.large,
      borderWidth: 1.5,
      borderColor: colors.yellow,
      backgroundColor: colors.card,
    },
    closeCardTitle: {
      fontSize: font(15),
      fontFamily: fonts.title,
      color: colors.text,
    },
    closeCardSub: {
      fontSize: font(12),
      fontFamily: fonts.body,
      color: colors.textSoft,
    },
    closeCardButton: {
      paddingVertical: 8,
      paddingHorizontal: 16,
      borderRadius: 999,
      backgroundColor: colors.green,
    },
    closeCardButtonText: {
      fontSize: font(14),
      fontFamily: fonts.label,
      color: colors.white,
    },
    reminderTitle: {
      fontSize: font(13),
      fontFamily: fonts.label,
      color: colors.text,
    },
    reminderSub: {
      fontSize: font(11),
      fontFamily: fonts.body,
      color: colors.textMuted,
    },
    reminderButton: {
      paddingHorizontal: 12,
      paddingVertical: 6,
      borderRadius: radius.small + 2,
      backgroundColor: colors.purple,
    },
    reminderButtonText: {
      fontSize: font(12),
      fontFamily: fonts.label,
      color: colors.white,
    },
  });
}
