import { router, useNavigation } from "expo-router";
import { NavigationAction, usePreventRemove } from "expo-router/react-navigation";
import { useSQLiteContext } from "expo-sqlite";
import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { Image, Pressable, ScrollView, StyleSheet, Switch, Text, TextInput, View } from "react-native";
import Animated, { FadeIn, FadeInRight } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import BarcodeScanner from "@/components/BarcodeScanner";
import Button from "@/components/Button";
import QuickModal from "@/components/QuickModal";
import Icon from "@/components/Icon";
import SarryIcon from "@/components/SarryIcon";
import NameIdeas from "@/components/NameIdeas";
import OnlineName from "@/components/OnlineName";
import SnapPhotosCard from "@/components/SnapPhotosCard";
import KeyboardSafe from "@/components/KeyboardSafe";
import Chevron from "@/components/Chevron";
import StepBar from "@/components/StepBar";
import Shake from "@/components/Shake";
import ExpiryChooser from "@/components/ExpiryChooser";
import {
  DEFAULT_CATEGORIES,
  getActiveProductByBarcode,
  getSetting,
  getUsedCategories,
  isPhotoInUse,
  LOOSE_CATEGORY,
  NewProduct,
  Product,
  setSetting,
} from "@/db";
import { scanOk } from "@/feedback";
import { isStoreCode } from "@/labels";
import type { NameIdea } from "@/nameIdeas";
import { PACK_NAMES, packWord } from "@/packs";
import { copyPhotoFile, deletePhotoFile, photoUri, takeProductPhoto } from "@/photos";
import { cardShadow, fonts, formatPeso, parseCount, parsePeso, radius } from "@/theme";
import { Theme, useStyles, useTheme } from "@/useTheme";
import { sarryAlert } from "@/dialog";
import { waitForSaves } from "@/pendingSave";

// Props = the settings a screen passes in, like attributes on an HTML tag:
// <ProductForm saveLabel="Save Product" showStock={true} onSave={...} />
type ProductFormProps = {
  // The `?` means optional. Add leaves it out (empty form), Edit passes the product.
  initial?: NewProduct;
  // Optional: a barcode to start with (Add, when opened from the Scan screen)
  startBarcode?: string;
  // Optional: starting values from the Essentials list (Add only)
  startName?: string;
  startCategory?: string;
  startLoose?: boolean; // true = Track stock starts OFF
  // Add in pages: open on page 2 (name and price), for "Add an item" by typing.
  // Back then leaves, instead of opening the camera page.
  startTyping?: boolean;
  // Optional: "Add another flavor or size" (Add only): the item to copy. Its
  // name, category, prices, pack and stock settings are filled in. NOT its
  // barcode, photo, stock or other names: those belong to the old one.
  copyFrom?: Product;
  // Optional: from the shopping list (what it cost, how many were bought)
  startCost?: string;
  startStock?: string;
  // Edit hides stock: stock only changes through Sell and Restock, so history stays right
  showStock: boolean;
  saveLabel: string;
  // Add Product: given = the last page also has "Save and add next", which
  // calls this instead of going back. The screen then shows a fresh form.
  onAddNext?: (savedName: string) => void;
  // "3 added. Last: ..." with a Done button, on the first page of the next one
  addedCount?: number;
  lastName?: string;
  // Edit passes the product's id, so Snap photos are saved right away
  productId?: number;
  // Add Product only: the form in 3 pages (1 find it: barcode and / or Snap
  // photos, 2 name and price, 3 category and stock), saved as a draft while
  // typing, so a closed app doesn't lose it. Edit leaves it out: one page.
  steps?: boolean;
  // The screen decides what saving means (insert or update). It must NOT
  // go back itself: the form does that once saving went well.
  // The form only calls it after every check passes. `snapFiles` = Snap
  // photos taken in Add Product (no id yet), for the screen to save with it.
  // `expiresOn` = Add Product's "Expires" date for the starting stock
  // ("2026-12-20"), or null for No date. Edit can leave it out.
  onSave: (product: NewProduct, snapFiles: string[], expiresOn: string | null) => Promise<void>;
};

// Add Product's draft: everything typed and taken so far, kept in `settings`
// while adding (src/openBasket.ts does the same for a basket)
const DRAFT_KEY = "add_draft";
type AddDraft = {
  step: number;
  findMode: "scan" | "snap";
  name: string;
  otherNames: string;
  priceText: string;
  priceLater?: boolean; // saved without a price (older drafts don't have it)
  costText: string;
  category: string;
  stockText: string;
  expiresOn?: string | null; // starting stock's expiry (older drafts don't have it)
  lowStockText: string;
  barcode: string;
  trackStock: boolean;
  photo: string | null;
  pendingSnap: string[];
  packOpen: boolean;
  packName: string;
  packPriceText: string;
  packSellText: string;
  packPiecesText: string;
};

// The 3 pages of Add Product, by number
type Step = 1 | 2 | 3;

// The boxes that can be wrong, and the page each one is on (Add in pages)
type FieldName = "name" | "price" | "cost" | "packSell" | "stock" | "low";
const FIELD_STEP: Record<FieldName, Step> = { name: 2, price: 2, cost: 2, packSell: 2, stock: 3, low: 3 };

// One form used by both the Add and Edit screens, so the checks live in one place.
// v9 look: photo box + name/barcode on top, a money card with a live tubo
// line and a "bought by the pack" helper, compact category chips, a compact
// stock card, and the Save button fixed at the bottom of the screen.
export default function ProductForm(props: ProductFormProps) {
  const { colors, font, simpleMode, textSize } = useTheme();
  const styles = useStyles(makeStyles);
  const { t } = useTranslation();
  // Room for the phone's own bottom bar under the Save button
  const insets = useSafeAreaInsets();

  // Fill the boxes from `initial` if we got one, otherwise start empty.
  // TextInputs need text, so numbers become strings with String(...)
  // `filled` = the item the boxes start from: the product itself (Edit), the
  // one to copy (Add another flavor), or undefined (a normal Add)
  const filled = props.initial ?? props.copyFrom;
  const [name, setName] = useState(filled ? filled.name : props.startName ?? "");
  // "Copying Piattos Cheese 40g" on page 1 (null = not a copy)
  const [copyName, setCopyName] = useState(props.copyFrom ? props.copyFrom.name : null);
  // Add Product: Snap photos taken before the product exists (file names)
  const [pendingSnap, setPendingSnap] = useState<string[]>([]);
  // Add Product in pages: which page (1-3), and how page 1 finds the item:
  // "scan" = the barcode camera, "snap" = Snap photos (no barcode, or both)
  const steps = props.steps === true;
  const firstStep: Step = props.startTyping === true ? 2 : 1;
  const [step, setStep] = useState<Step>(firstStep);
  const [findMode, setFindMode] = useState<"scan" | "snap">("scan");
  // A new number = a fresh barcode camera (it pauses after reading one code)
  const [scanKey, setScanKey] = useState(0);
  // The page scrolls back to the top on each new page
  const scrollRef = useRef<ScrollView>(null);
  // A wrong box: which one, why, and a count (a new number = one more shake).
  // Shown in the box (red border, shake, the reason under it), not a popup.
  const [bad, setBad] = useState<{ field: FieldName; message: string; count: number } | null>(null);
  // Other names, as typed: "yelo, ice tubig" ("" = none)
  const [otherNames, setOtherNames] = useState(
    props.initial && props.initial.otherNames !== null ? props.initial.otherNames : ""
  );
  const [priceText, setPriceText] = useState(
    filled && filled.price > 0 ? String(filled.price) : ""
  );
  // "Price later": the product is saved with price 0 = no price yet. Selling it
  // asks for the price first (askPrice). Only this link skips the price, so a
  // forgotten price still gets the warning.
  const [priceLater, setPriceLater] = useState(filled !== undefined && filled.price <= 0);
  // Cost (puhunan): empty box = not entered yet (null)
  const [costText, setCostText] = useState(
    filled && filled.cost !== null ? String(filled.cost) : props.startCost ?? ""
  );
  // "Bought by the pack?": open or not, the pack's name ("case"), how many
  // pieces are in it (saved with the product, for restocking by the pack),
  // and the pack price (only to work out the puhunan per piece)
  const initialHasPack = filled !== undefined && filled.packSize !== null;
  const [packOpen, setPackOpen] = useState(initialHasPack);
  const [packName, setPackName] = useState(
    filled !== undefined && filled.packName !== null ? filled.packName : "case"
  );
  const [packPriceText, setPackPriceText] = useState("");
  // v20: what a WHOLE pack sells for (empty = only sold by the piece)
  const [packSellText, setPackSellText] = useState(
    filled !== undefined && filled.packPrice !== null ? String(filled.packPrice) : ""
  );
  const [packPiecesText, setPackPiecesText] = useState(
    filled !== undefined && filled.packSize !== null ? String(filled.packSize) : ""
  );
  // The chosen category ("" = none)
  const [category, setCategory] = useState(
    filled && filled.category !== null ? filled.category : props.startCategory ?? ""
  );
  // The category search box, as typed ("" = show every chip)
  const [categorySearch, setCategorySearch] = useState("");
  // The chips to choose from: the ready-made ones + any made before
  const [categoryChoices, setCategoryChoices] = useState<string[]>(DEFAULT_CATEGORIES);

  // Load the categories other products already use, once
  const db = useSQLiteContext();
  useEffect(() => {
    async function loadCategories() {
      try {
        await waitForSaves(); // a new category from the item just before
        const used = await getUsedCategories(db);
        // Ready-made first, then the own ones that aren't in that list yet
        const extra = used.filter((name) => !DEFAULT_CATEGORIES.includes(name));
        setCategoryChoices([...DEFAULT_CATEGORIES, ...extra]);
      } catch (error) {
        console.log("Couldn't load categories:", error);
      }
    }
    loadCategories();
  }, []);

  // Shows a short note when choosing "Loose items" turned the stock count off
  const [looseNote, setLooseNote] = useState(false);

  // Tap a chip: choose it, or tap the chosen one again to clear it.
  // Choosing "Loose items" also turns "Count the stock" off: Home's Loose chip
  // lists the items that aren't counted, so a loose item should be one of them.
  // (Done here in the tap, not in a useEffect, so it happens only when the
  // owner picks the chip, never just because an old item has that category.)
  function chooseCategory(name: string) {
    const choosing = category !== name;
    setCategory(choosing ? name : "");
    setCategorySearch("");
    if (choosing && name === LOOSE_CATEGORY && trackStock) {
      setTrackStock(false);
      setLooseNote(true);
    } else {
      setLooseNote(false);
    }
  }

  // "+ Add "Frozen"": a category that isn't a chip yet becomes one, chosen
  function addTypedCategory(typed: string) {
    const name = typed.trim();
    if (name === "") {
      return;
    }
    if (!categoryChoices.includes(name)) {
      setCategoryChoices([...categoryChoices, name]);
    }
    chooseCategory(name);
  }

  const [stockText, setStockText] = useState(props.initial ? String(props.initial.stock) : props.startStock ?? "");
  // Add Product: when the starting stock expires (null = No date)
  const [expiresOn, setExpiresOn] = useState<string | null>(null);
  const [lowStockText, setLowStockText] = useState(filled ? String(filled.lowStockLevel) : "5");
  // Where the barcode box starts: the product's barcode (Edit),
  // or the scanned one (Add from the Scan screen), or empty.
  let firstBarcode = "";
  if (props.initial && props.initial.barcode !== null) {
    firstBarcode = props.initial.barcode;
  } else if (props.startBarcode !== undefined) {
    firstBarcode = props.startBarcode;
  }
  const [barcode, setBarcode] = useState(firstBarcode);
  // Page 1: the code is settled (scanned, or typed + Use). Until then the
  // camera keeps looking. Typing alone doesn't settle it, so the box
  // doesn't jump away mid-typing.
  const [barcodeLocked, setBarcodeLocked] = useState(firstBarcode !== "");
  // On = count the pieces (most products). Off = loose items like ice.
  const [trackStock, setTrackStock] = useState(filled ? filled.trackStock : props.startLoose !== true);
  // The last name suggestion tapped (null = none): what it filled in can be
  // swapped or taken back, but a category the owner picked is never touched
  const pickedIdeaRef = useRef<NameIdea | null>(null);

  // Tapped a suggestion: fill in the name (+ a space, ready for the flavor or
  // size), the category, and whether the stock is counted
  function pickIdea(idea: NameIdea) {
    setName(idea.name + " ");
    const picked = pickedIdeaRef.current;
    if (category === "" || (picked !== null && category === picked.category)) {
      pickedIdeaRef.current = idea;
      setCategory(idea.category);
      setTrackStock(!idea.loose);
      setLooseNote(idea.loose);
    }
  }

  // The name box was emptied: it'll be another item, so take back what the
  // suggestion filled in
  function changeName(text: string) {
    setName(text);
    const picked = pickedIdeaRef.current;
    if (text === "" && picked !== null) {
      pickedIdeaRef.current = null;
      if (category === picked.category) {
        setCategory("");
        setTrackStock(true);
        setLooseNote(false);
      }
    }
  }

  // The photo's file name (null = no photo)
  const [photo, setPhoto] = useState<string | null>(props.initial ? props.initial.photo : null);

  // The product's saved photo when the form opened (Edit), or null (Add)
  const savedPhoto = props.initial ? props.initial.photo : null;

  // A photo taken in this form but not saved yet can go straight away.
  // The saved photo is only deleted after Save (by the Edit screen), so
  // leaving the form without saving never loses it.
  function forgetUnsavedPhoto() {
    if (photo !== null && photo !== savedPhoto) {
      deletePhotoFile(photo);
    }
  }

  async function handleTakePhoto() {
    try {
      const fileName = await takeProductPhoto();
      if (fileName !== null) {
        forgetUnsavedPhoto(); // retake: the previous unsaved one isn't needed
        setPhoto(fileName); // saved when the form is saved
      }
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      sarryAlert(t("form.couldntPhoto"), message);
    }
  }

  // Snap photos changed (Add). The first one also becomes the product photo
  // when there's none yet: one camera round instead of two.
  function handlePendingChange(files: string[]) {
    setPendingSnap(files);
    if (photo === null && files.length > 0) {
      try {
        setPhoto(copyPhotoFile(files[0]));
      } catch (error) {
        console.log("Couldn't copy the Snap photo:", error);
      }
    }
  }

  // Page 1: the inline camera read a code. Already in the store? Say so,
  // and offer to open it instead of making a second one.
  async function handleFoundCode(code: string) {
    scanOk();
    try {
      const existing = await getActiveProductByBarcode(db, code);
      if (existing !== null) {
        sarryAlert(t("form.alreadyTitle"), t("form.alreadyMessage", { name: existing.name }), [
          { text: t("form.scanAnother"), style: "cancel", onPress: () => setScanKey(scanKey + 1) },
          {
            text: t("form.openIt"),
            onPress: () => router.replace({ pathname: "/product/[id]", params: { id: existing.id } }),
          },
        ]);
        return;
      }
    } catch (error) {
      console.log("Couldn't look up the barcode:", error);
    }
    setBarcode(code);
    setBarcodeLocked(true);
  }

  // Page 1: forget the code and look again
  function changeBarcode() {
    setBarcode("");
    setBarcodeLocked(false);
    setFindMode("scan");
    setScanKey(scanKey + 1);
  }

  // Is the camera popup open?
  const [scannerOpen, setScannerOpen] = useState(false);

  // The scanner calls this with the code it read
  function handleScanned(code: string) {
    scanOk();
    setBarcode(code);
    setScannerOpen(false);
  }

  // ─── Worked out while typing ────────────────────────────────────────

  // Tubo each = price − puhunan (only when both are real numbers)
  const priceNumber = parsePeso(priceText);
  const costNumber = parsePeso(costText);
  const hasBoth = !isNaN(priceNumber) && priceNumber > 0 && costText.trim() !== "" && !isNaN(costNumber);
  const tuboEach = hasBoth ? Math.round((priceNumber - costNumber) * 100) / 100 : 0;
  const tuboPercent = hasBoth ? Math.round((tuboEach / priceNumber) * 1000) / 10 : 0;

  // A whole pack's selling price ÷ pieces = what one piece costs in a pack
  const packSellNumber = parsePeso(packSellText);
  const piecesInPack = parseCount(packPiecesText);
  let packSellEach: number | null = null;
  if (!isNaN(packSellNumber) && packSellNumber > 0 && !isNaN(piecesInPack) && piecesInPack >= 2) {
    packSellEach = Math.round((packSellNumber / piecesInPack) * 100) / 100;
  }

  // The pack helper: pack price ÷ pieces = puhunan for one
  const packPrice = parsePeso(packPriceText);
  const packPieces = parseCount(packPiecesText);
  const packEach =
    !isNaN(packPrice) && packPrice > 0 && !isNaN(packPieces) && packPieces > 0
      ? Math.round((packPrice / packPieces) * 100) / 100
      : null;

  // "I pay ₱480 for the case" ÷ 24 pieces = the puhunan for ONE, filled in
  // by itself (no "Use" button). Only when both numbers make sense.
  function fillCostFromPack(paidText: string, piecesText: string) {
    const paid = parsePeso(paidText);
    const pieces = parseCount(piecesText);
    if (!isNaN(paid) && paid > 0 && !isNaN(pieces) && pieces > 0) {
      setCostText((Math.round((paid / pieces) * 100) / 100).toFixed(2));
    }
  }

  function changePackPrice(text: string) {
    setPackPriceText(text);
    fillCostFromPack(text, packPiecesText);
  }

  function changePackPieces(text: string) {
    setPackPiecesText(text);
    fillCostFromPack(packPriceText, text);
  }

  // A dozen is always 12: fill it in
  function choosePackName(name: string) {
    setPackName(name);
    if (name === "dozen") {
      changePackPieces("12");
    }
  }

  // ─── Leaving without saving ─────────────────────────────────────────

  // Everything typed or chosen, as one text. Different from when the form
  // opened = there's something to lose. (useRef keeps the first one.)
  const formNow = JSON.stringify([
    name, otherNames, priceText, priceLater, costText, category, stockText, expiresOn, lowStockText, barcode, trackStock, photo,
    pendingSnap.length, packOpen, packName, packPriceText, packSellText, packPiecesText,
  ]);
  const formAtStart = useRef(formNow);
  const navigation = useNavigation();
  // True from Save on: going back after saving must not ask
  const [saving, setSaving] = useState(false);
  // Saved: go back, but only AFTER the screen redrew with `saving` true, so
  // the guard below is already off. (Going back while it was on, and sending
  // the back again from inside the guard, crashed Android's screen stack:
  // [[ScreenStackFragment crash after Save]].)
  const [saved, setSaved] = useState(false);
  // The Save button shows "✓ Saved" (the success morph) just before going back
  // "done" or "next" = which button shows it (null = not saved yet)
  const [showSaved, setShowSaved] = useState<"done" | "next" | null>(null);
  // true from the moment saving starts (a ref: a quick double tap sees it at once)
  const saveOnceRef = useRef(false);
  // Where the user was going, after choosing Discard
  const [leaveAction, setLeaveAction] = useState<NavigationAction | null>(null);
  const changed = formNow !== formAtStart.current;
  // Pages: Back (the phone's, or ←) goes to the page before first
  const onLaterPage = steps && step > firstStep;
  usePreventRemove((changed || onLaterPage) && !saving && leaveAction === null, ({ data }) => {
    if (onLaterPage) {
      moveTo((step - 1) as Step);
      return;
    }
    sarryAlert(t("form.leaveTitle"), t("form.leaveMessage"), [
      { text: t("form.keepEditing"), style: "cancel" },
      {
        text: t("form.discard"),
        style: "destructive",
        onPress: () => {
          forgetUnsavedPhoto();
          // Snap photos taken for this new product go too (Edit saves its own
          // right away, so it never has waiting ones)
          for (const file of pendingSnap) {
            deletePhotoFile(file);
          }
          if (steps) {
            setSetting(db, DRAFT_KEY, null).catch((error) => console.log("Couldn't clear the draft:", error));
          }
          setLeaveAction(data.action);
        },
      },
    ]);
  });
  // Really leave, after the redraw (or usePreventRemove would stop us again)
  useEffect(() => {
    if (leaveAction !== null) {
      navigation.dispatch(leaveAction);
    }
  }, [leaveAction]);
  // The same after Save: this runs after the redraw where the guard is off
  useEffect(() => {
    if (saved) {
      router.back();
    }
  }, [saved]);

  // ─── A wrong box: shake it and say why ──────────────────────────────

  function showBad(field: FieldName, message: string) {
    const count = bad !== null ? bad.count + 1 : 1;
    setBad({ field: field, message: message, count: count });
    // In pages: go to the page with that box (it shakes when it shows)
    if (steps && FIELD_STEP[field] !== step) {
      moveTo(FIELD_STEP[field]);
    }
  }
  // For each box: its shake number, red border, and the reason under it
  function shakeOf(field: FieldName): number {
    return bad !== null && bad.field === field ? bad.count : 0;
  }
  function badBorder(field: FieldName) {
    return bad !== null && bad.field === field ? styles.inputBad : null;
  }
  function badLine(field: FieldName) {
    return bad !== null && bad.field === field ? <Text style={styles.badText}>{bad.message}</Text> : null;
  }

  // Typing in any of the boxes clears the reason
  useEffect(() => {
    setBad(null);
  }, [name, priceText, costText, packSellText, stockText, lowStockText]);

  // The money boxes (page 2): puhunan and the whole-case price.
  // Gives back true when one is wrong (and shows it).
  function moneyIsWrong(): boolean {
    if (costText.trim() !== "") {
      const cost = parsePeso(costText);
      if (isNaN(cost) || cost < 0) {
        showBad("cost", t("form.invalidCostMessage"));
        return true;
      }
    }
    const pieces = parseCount(packPiecesText);
    if (trackStock && !isNaN(pieces) && pieces >= 2 && packSellText.trim() !== "") {
      const packSell = parsePeso(packSellText);
      if (isNaN(packSell) || packSell <= 0) {
        setPackOpen(true); // the box is inside "Comes in cases or boxes?"
        showBad("packSell", t("form.invalidPackSellMessage"));
        return true;
      }
    }
    return false;
  }

  // ─── Pages (Add Product) ────────────────────────────────────────────

  function moveTo(next: Step) {
    setStep(next);
    scrollRef.current?.scrollTo({ y: 0, animated: false });
  }

  // Next: each page checks only its own boxes
  function goNext() {
    if (step === 1) {
      // Neither a barcode nor Snap photos: nothing can find it at the counter
      if (barcode.trim() === "" && pendingSnap.length === 0) {
        sarryAlert(t("form.nothingToFindTitle"), t("form.nothingToFindMessage"), [
          { text: t("form.addPhotos"), style: "cancel", onPress: () => setFindMode("snap") },
          { text: t("form.continueAnyway"), onPress: () => moveTo(2) },
        ]);
        return;
      }
      moveTo(2);
      return;
    }
    // Page 2: a name and a price (and right money boxes) before going on
    if (name.trim() === "") {
      showBad("name", t("form.missingNameMessage"));
      return;
    }
    const price = parsePeso(priceText);
    if (!priceLater && (isNaN(price) || price <= 0)) {
      showBad("price", t("form.invalidPriceMessage"));
      return;
    }
    if (moneyIsWrong()) {
      return;
    }
    moveTo(3);
  }

  // ─── The draft (Add Product) ───────────────────────────────────────

  // false until the old draft was checked: the empty form must not be
  // written over it before that. Edit (no pages) never keeps a draft.
  const draftReadyRef = useRef(false);

  // Once: a draft from an Add that didn't finish? Offer to continue it.
  useEffect(() => {
    if (!steps) {
      return;
    }
    async function checkDraft() {
      try {
        const saved = await getSetting(db, DRAFT_KEY);
        if (saved !== null) {
          const draft: AddDraft = JSON.parse(saved);
          const title =
            draft.name.trim() !== "" ? t("form.draftTitle", { name: draft.name.trim() }) : t("form.draftTitleNoName");
          sarryAlert(
            title,
            t("form.draftMessage"),
            [
              { text: t("form.draftStartOver"), style: "destructive", onPress: () => startOver(draft) },
              { text: t("form.draftContinue"), onPress: () => continueDraft(draft) },
            ],
            { cancelable: false }
          );
          return; // ready after the answer
        }
      } catch (error) {
        console.log("Couldn't read the draft:", error);
      }
      draftReadyRef.current = true;
    }
    checkDraft();
  }, []);

  // Start over: the draft's photos aren't needed anymore, unless a product
  // already uses them (the app closed right after Save, before the draft was
  // cleared: the product is saved, its photos must stay)
  async function startOver(draft: AddDraft) {
    draftReadyRef.current = true;
    const files = draft.photo !== null ? [draft.photo, ...draft.pendingSnap] : draft.pendingSnap;
    try {
      for (const file of files) {
        if (!(await isPhotoInUse(db, file))) {
          deletePhotoFile(file);
        }
      }
      await setSetting(db, DRAFT_KEY, null);
    } catch (error) {
      console.log("Couldn't clear the draft:", error);
    }
  }

  // Continue: put every box back the way it was
  function continueDraft(draft: AddDraft) {
    setCopyName(null); // the old draft is another item, not this copy
    setStep(draft.step as Step);
    setFindMode(draft.findMode);
    setName(draft.name);
    setOtherNames(draft.otherNames);
    setPriceText(draft.priceText);
    setPriceLater(draft.priceLater === true);
    setCostText(draft.costText);
    setCategory(draft.category);
    setStockText(draft.stockText);
    setExpiresOn(draft.expiresOn ?? null);
    setLowStockText(draft.lowStockText);
    setBarcode(draft.barcode);
    setBarcodeLocked(draft.barcode !== "");
    setTrackStock(draft.trackStock);
    setPhoto(draft.photo);
    setPendingSnap(draft.pendingSnap);
    setPackOpen(draft.packOpen);
    setPackName(draft.packName);
    setPackPriceText(draft.packPriceText);
    setPackSellText(draft.packSellText);
    setPackPiecesText(draft.packPiecesText);
    draftReadyRef.current = true;
  }

  // Keep the draft while typing: half a second after the last change (not on
  // every letter). The `return` cancels the wait when something changes again.
  useEffect(() => {
    if (!steps || !draftReadyRef.current || saving || !changed) {
      return;
    }
    const timer = setTimeout(() => {
      const draft: AddDraft = {
        step, findMode, name, otherNames, priceText, priceLater, costText, category, stockText, expiresOn, lowStockText, barcode,
        trackStock, photo, pendingSnap, packOpen, packName, packPriceText, packSellText, packPiecesText,
      };
      setSetting(db, DRAFT_KEY, JSON.stringify(draft)).catch((error) => console.log("Couldn't keep the draft:", error));
    }, 500);
    return () => clearTimeout(timer);
  }, [formNow, step, findMode, saving]);

  async function handleSave(addNext: boolean) {
    // A second tap while saving (or during "✓ Saved") saves nothing more:
    // without this, a double tap could add the product twice
    if (saveOnceRef.current) {
      return;
    }
    // .trim() removes spaces at the start and end, so "   " counts as empty
    const cleanName = name.trim();
    // parseFloat keeps decimals: "12.50" -> 12.5
    const price = parsePeso(priceText);
    // Empty stock box means 0. Loose items: always 0 (not counted)
    let stock = 0;
    if (trackStock && stockText !== "") {
      stock = parseCount(stockText);
    }
    let lowStockLevel = 0;
    if (trackStock) {
      lowStockLevel = parseCount(lowStockText);
    }

    // Check everything before saving. Stop at the first problem.
    if (cleanName === "") {
      showBad("name", t("form.missingNameMessage"));
      return;
    }
    if (!priceLater && (isNaN(price) || price <= 0)) {
      showBad("price", t("form.invalidPriceMessage"));
      return;
    }
    if (moneyIsWrong()) {
      return;
    }

    // Cost is optional: empty = null ("not entered"), otherwise 0 or more
    let cost: number | null = null;
    if (costText.trim() !== "") {
      cost = parsePeso(costText);
      if (isNaN(cost) || cost < 0) {
        showBad("cost", t("form.invalidCostMessage"));
        return;
      }
    }
    if (isNaN(stock) || stock < 0) {
      showBad("stock", t("form.invalidStockMessage"));
      return;
    }
    if (isNaN(lowStockLevel) || lowStockLevel < 0) {
      showBad("low", t("form.invalidLowMessage"));
      return;
    }

    // The pack: saved only with 2 or more pieces in it (empty = no pack)
    let savedPackName: string | null = null;
    let savedPackSize: number | null = null;
    if (trackStock && !isNaN(packPieces) && packPieces >= 2 && packName.trim() !== "") {
      savedPackName = packName.trim().toLowerCase();
      savedPackSize = packPieces;
    }
    // The whole-pack selling price: only with a pack, empty = none
    let savedPackPrice: number | null = null;
    if (savedPackSize !== null && packSellText.trim() !== "") {
      savedPackPrice = parsePeso(packSellText);
      if (isNaN(savedPackPrice) || savedPackPrice <= 0) {
        showBad("packSell", t("form.invalidPackSellMessage"));
        return;
      }
    }

    setSaving(true);
    saveOnceRef.current = true;
    try {
      await props.onSave({
        name: cleanName,
        price: priceLater ? 0 : price, // 0 = no price yet
        stock: stock,
        lowStockLevel: lowStockLevel,
        // Empty box = no barcode (null), not an empty text
        barcode: barcode.trim() === "" ? null : barcode.trim(),
        trackStock: trackStock,
        photo: photo,
        cost: cost,
        category: category.trim() === "" ? null : category.trim(),
        packName: savedPackName,
        packSize: savedPackSize,
        packPrice: savedPackPrice,
        otherNames: cleanOtherNames(otherNames),
      }, pendingSnap, stock > 0 ? expiresOn : null); // no stock = nothing to expire
      if (steps) {
        await setSetting(db, DRAFT_KEY, null); // saved: no draft to continue
      }
      // The success morph: "✓ Saved" on the button for a moment, then go back
      // (the effect above, after the redraw)
      setShowSaved(addNext ? "next" : "done");
      setTimeout(() => {
        if (addNext) {
          props.onAddNext?.(cleanName);
        } else {
          setSaved(true);
        }
      }, 450);
    } catch (error) {
      setSaving(false); // not saved: leaving asks again
      saveOnceRef.current = false;
      // `instanceof Error` checks it's a real Error object, so we can show
      // just its message ("This barcode is already on ...") without "Error:" in front
      const message = error instanceof Error ? error.message : String(error);
      sarryAlert(t("form.couldntSave"), message);
    }
  }

  // The chips to show: every category, or only the ones the search matches.
  // A chosen category that isn't in the list (an old product's own one)
  // shows too, so it's never hidden.
  const searchText = categorySearch.trim().toLowerCase();
  const allCategories =
    category !== "" && !categoryChoices.includes(category) ? [category, ...categoryChoices] : categoryChoices;
  const shownCategories = allCategories.filter((name) => name.toLowerCase().includes(searchText));
  // "+ Add" only when the typed name isn't already a category (any case)
  const canAddTyped =
    searchText !== "" && !allCategories.some((name) => name.toLowerCase() === searchText);

  // Edit: the barcode label, box and scan button. Normally beside the photo; at
  // Extra large text 13 digits don't fit there, so it gets the full width below.
  const barcodeBelow = textSize === "xlarge";
  const barcodeField = (
    <>
      <Text style={[styles.label, styles.labelGap]}>{t("form.barcodeOptional")}</Text>
      <View style={styles.inputRow}>
        <TextInput
          style={[styles.input, styles.flex1, styles.inputWithButton]}
          placeholder={t("form.barcodePlaceholder")}
          placeholderTextColor={colors.textMuted}
          keyboardType="number-pad"
          value={barcode}
          onChangeText={setBarcode}
          accessibilityLabel={t("form.barcode")}
        />
        <Pressable
          style={styles.scanButton}
          onPress={() => setScannerOpen(true)}
          hitSlop={6}
          accessibilityRole="button"
          accessibilityLabel={t("form.scan")}
        >
          <SarryIcon name="scan" size={font(26)} />
        </Pressable>
      </View>
    </>
  );

  return (
    <KeyboardSafe>
      <ScrollView ref={scrollRef} contentContainerStyle={styles.screen} keyboardShouldPersistTaps="handled">
        {/* Adding many: what was just saved, and the way out */}
        {props.addedCount !== undefined && props.addedCount > 0 && step === firstStep ? (
          <View style={styles.addedRow}>
            <Text style={styles.addedText} numberOfLines={2}>
              {t("form.addedSoFar", { count: props.addedCount, name: props.lastName })}
            </Text>
            <Button title={t("form.doneAdding")} color="green" outline size="small" onPress={() => router.back()} />
          </View>
        ) : null}

        {/* Pages: "Step 1 of 3 · Find it" and three dots */}
        {steps ? (
          <View style={styles.stepHeader}>
            <Text style={styles.stepText}>
              {t("form.stepOf", { step: Math.max(1, step - firstStep + 1), total: 4 - firstStep })} · {step === 1 ? t("form.stepFind") : step === 2 ? t("form.stepName") : t("form.stepStock")}
            </Text>
            <StepBar count={4 - firstStep} step={Math.max(1, step - firstStep + 1)} />
          </View>
        ) : null}

        {/* Each page slides in from the right (220 ms, no bounce) */}
        <Animated.View
          key={steps ? step : 0}
          entering={steps ? FadeInRight.duration(220) : undefined}
          style={styles.sections}
        >
        {/* ── Page 1: find it (barcode and / or Snap photos) + the photo ── */}
        {steps && step === 1 ? (
          <>
            {copyName !== null ? (
              <Text style={styles.copyNote}>{t("form.copying", { name: copyName })}</Text>
            ) : null}
            {findMode === "scan" && !barcodeLocked ? (
              <View style={styles.card}>
                <Text style={styles.cardTitle}>{t("form.scanTitle")}</Text>
                <Text style={styles.help}>{t("form.scanHint")}</Text>
                {/* The camera, right on the page. Only while it's looking: the
                    Snap camera can't run at the same time. */}
                <View style={styles.cameraBox}>
                  <BarcodeScanner key={scanKey} onScanned={handleFoundCode} />
                </View>
                <Text style={[styles.label, styles.labelGap]}>{t("form.typeCode")}</Text>
                <View style={styles.inputRow}>
                  <TextInput
                    style={[styles.input, styles.flex1, styles.inputWithButton]}
                    placeholder={t("form.barcodePlaceholder")}
                    placeholderTextColor={colors.textMuted}
                    keyboardType="number-pad"
                    value={barcode}
                    onChangeText={setBarcode}
                    onSubmitEditing={() => (barcode.trim() !== "" ? handleFoundCode(barcode.trim()) : null)}
                    accessibilityLabel={t("form.barcode")}
                  />
                  <Pressable
                    style={styles.useButton}
                    onPress={() => (barcode.trim() !== "" ? handleFoundCode(barcode.trim()) : null)}
                    accessibilityRole="button"
                  >
                    <Text style={styles.useText}>{t("form.useCode")}</Text>
                  </Pressable>
                </View>
                <Pressable style={styles.switchLink} onPress={() => setFindMode("snap")} hitSlop={8} accessibilityRole="button">
                  <SarryIcon name="camera" size={font(20)} />
                  <Text style={styles.switchLinkText}>{t("form.noBarcode")}</Text>
                </Pressable>
              </View>
            ) : null}

            {/* A code is settled: show it, with Change */}
            {barcodeLocked ? (
              <View style={[styles.card, styles.foundRow]}>
                <Icon name="check-circle" size={font(22)} color={colors.green} />
                <Text style={styles.foundText}>{t("form.barcodeFound", { code: barcode })}</Text>
                <Pressable onPress={changeBarcode} hitSlop={8} accessibilityRole="button">
                  <Text style={styles.switchLinkText}>{t("form.change")}</Text>
                </Pressable>
              </View>
            ) : null}

            {/* With a barcode, Snap photos are a choice ("both" helps when the
                barcode is torn or hard to scan) */}
            {barcodeLocked && findMode === "scan" ? (
              <Pressable style={[styles.card, styles.foundRow]} onPress={() => setFindMode("snap")} accessibilityRole="button">
                <SarryIcon name="camera" size={font(22)} />
                <View style={styles.flex1}>
                  <Text style={styles.cardTitle}>{t("form.alsoSnap")}</Text>
                  <Text style={styles.help}>{t("form.alsoSnapHint")}</Text>
                </View>
                <Icon name="chevron-right" size={font(20)} color={colors.textMuted} />
              </Pressable>
            ) : null}

            {findMode === "snap" ? (
              <>
                <SnapPhotosCard
                  productId={null}
                  pending={pendingSnap}
                  onPendingChange={handlePendingChange}
                  style={styles.snapCard}
                />
                {!barcodeLocked ? (
                  <Pressable style={styles.switchLink} onPress={changeBarcode} hitSlop={8} accessibilityRole="button">
                    <SarryIcon name="scan" size={font(20)} />
                    <Text style={styles.switchLinkText}>{t("form.hasBarcode")}</Text>
                  </Pressable>
                ) : null}
              </>
            ) : null}

            {/* The product photo: from the first Snap photo, or its own */}
            <View style={[styles.card, styles.foundRow]}>
              <Pressable
                style={[styles.photoBoxSmall, photo !== null ? styles.photoBoxFilled : null]}
                onPress={handleTakePhoto}
                accessibilityRole="button"
                accessibilityLabel={photo !== null ? t("form.retake") : t("form.addPhoto")}
              >
                {photo !== null ? (
                  <Image source={{ uri: photoUri(photo) }} style={styles.photo} />
                ) : (
                  <SarryIcon name="camera" size={font(24)} />
                )}
              </Pressable>
              <View style={styles.flex1}>
                <Text style={styles.cardTitle}>{t("form.productPhoto")}</Text>
                <Text style={styles.help}>{photo !== null ? t("form.photoTapRetake") : t("form.photoOptional")}</Text>
              </View>
              {photo !== null ? (
                <Pressable
                  onPress={() => {
                    forgetUnsavedPhoto();
                    setPhoto(null);
                  }}
                  hitSlop={8}
                  accessibilityRole="button"
                >
                  <Text style={styles.removePhoto}>{t("form.removePhoto")}</Text>
                </Pressable>
              ) : null}
            </View>
          </>
        ) : null}

        {/* ── Page 2: the name ── */}
        {steps && step === 2 ? (
          <View style={styles.card}>
            <Text style={styles.label}>{t("form.name")}</Text>
            <Shake trigger={shakeOf("name")}>
              <TextInput
                style={[styles.input, badBorder("name")]}
                placeholder={t("form.namePlaceholder")}
                placeholderTextColor={colors.textMuted}
                value={name}
                onChangeText={changeName}
                autoFocus={name === "" || name === copyName}
                accessibilityLabel={t("form.name")}
              />
            </Shake>
            {badLine("name")}
            {barcodeLocked ? <OnlineName key={barcode} barcode={barcode} name={name} onFill={changeName} /> : null}
            <NameIdeas name={name} onPick={pickIdea} />
            <Text style={[styles.label, styles.labelGap]}>{t("form.otherNames")}</Text>
            <TextInput
              style={styles.input}
              placeholder={t("form.otherNamesPlaceholder")}
              placeholderTextColor={colors.textMuted}
              value={otherNames}
              onChangeText={setOtherNames}
              autoCapitalize="none"
              accessibilityLabel={t("form.otherNames")}
            />
            <Text style={styles.otherNamesHint}>{t("form.otherNamesHint")}</Text>
          </View>
        ) : null}

        {/* ── Top: photo box + name + barcode (one page: Edit) ── */}
        {steps ? null : (
        <View style={styles.card}>
          <View style={styles.topRow}>
            {/* The photo box: tap to take (or retake) a photo. "Remove photo"
                sits right under it, so it's clear which photo it removes */}
            <View style={styles.photoColumn}>
            <Pressable
              style={[styles.photoBox, photo !== null ? styles.photoBoxFilled : null]}
              onPress={handleTakePhoto}
              accessibilityRole="button"
              accessibilityLabel={photo !== null ? t("form.retake") : t("form.addPhoto")}
            >
              {photo !== null ? (
                <Image source={{ uri: photoUri(photo) }} style={styles.photo} />
              ) : (
                <>
                  <SarryIcon name="camera" size={font(28)} />
                  <Text style={styles.photoText}>{t("form.addPhoto")}</Text>
                </>
              )}
              {photo !== null ? (
                <View style={styles.photoBadge}>
                  <Icon name="photo-camera" size={font(12)} color={colors.white} />
                </View>
              ) : null}
            </Pressable>
            {photo !== null ? (
              <Pressable
                onPress={() => {
                  forgetUnsavedPhoto();
                  setPhoto(null);
                }}
                hitSlop={8}
                accessibilityRole="button"
              >
                <Text style={styles.removePhoto}>{t("form.removePhoto")}</Text>
              </Pressable>
            ) : null}
            </View>

            <View style={styles.flex1}>
              <Text style={styles.label}>{t("form.name")}</Text>
              <Shake trigger={shakeOf("name")}>
                <TextInput
                  style={[styles.input, badBorder("name")]}
                  placeholder={t("form.namePlaceholder")}
                  placeholderTextColor={colors.textMuted}
                  value={name}
                  onChangeText={setName}
                  accessibilityLabel={t("form.name")}
                />
              </Shake>
              {badLine("name")}
              {barcodeBelow ? null : barcodeField}
            </View>
          </View>
          {barcodeBelow ? barcodeField : null}
          {/* Other names: full width under the photo row */}
          <Text style={[styles.label, styles.labelGap]}>{t("form.otherNames")}</Text>
          <TextInput
            style={styles.input}
            placeholder={t("form.otherNamesPlaceholder")}
            placeholderTextColor={colors.textMuted}
            value={otherNames}
            onChangeText={setOtherNames}
            autoCapitalize="none"
            accessibilityLabel={t("form.otherNames")}
          />
          <Text style={styles.otherNamesHint}>{t("form.otherNamesHint")}</Text>
        </View>
        )}

        {/* ── Money: selling price, puhunan, the tubo line, the pack helper ── */}
        {!steps || step === 2 ? (
        <View style={styles.card}>
          <Text style={styles.cardTitle}>{t("form.money")}</Text>
          <View style={styles.twoColumns}>
            <View style={styles.flex1}>
              <Text style={styles.label}>{t("form.price")}</Text>
              <Shake trigger={shakeOf("price")}>
                <View style={[styles.moneyBox, badBorder("price")]}>
                  <Text style={styles.peso}>₱</Text>
                  <TextInput
                    style={styles.moneyInput}
                    placeholder="0.00"
                    placeholderTextColor={colors.textMuted}
                    keyboardType="decimal-pad"
                    value={priceText}
                    onChangeText={(text) => {
                      setPriceText(text);
                      setPriceLater(false); // typing a price cancels "Price later"
                    }}
                    accessibilityLabel={t("form.price")}
                  />
                </View>
              </Shake>
              {badLine("price")}
              {priceLater ? (
                <Text style={styles.laterHint}>{t("priceAsk.laterHint")}</Text>
              ) : (
                <Pressable
                  onPress={() => {
                    setPriceText("");
                    setPriceLater(true);
                    setBad(null);
                  }}
                  hitSlop={8}
                  accessibilityRole="button"
                >
                  <Text style={styles.laterLink}>{t("priceAsk.later")}</Text>
                </Pressable>
              )}
            </View>
            {/* Simple mode: no puhunan box (the saved puhunan stays as it is) */}
            {simpleMode ? null : (
            <View style={styles.flex1}>
              <Text style={styles.label}>{t("form.cost")}</Text>
              <Shake trigger={shakeOf("cost")}>
                <View style={[styles.moneyBox, badBorder("cost")]}>
                  <Text style={styles.peso}>₱</Text>
                  <TextInput
                    style={styles.moneyInput}
                    placeholder={t("form.costPlaceholder")}
                    placeholderTextColor={colors.textMuted}
                    keyboardType="decimal-pad"
                    value={costText}
                    onChangeText={setCostText}
                    accessibilityLabel={t("form.cost")}
                  />
                </View>
              </Shake>
              {badLine("cost")}
            </View>
            )}
          </View>

          {/* Live: how much the store earns on one piece */}
          {hasBoth && !simpleMode ? (
            <Animated.View
              entering={FadeIn.duration(200)}
              style={[styles.tuboPill, { backgroundColor: tuboEach >= 0 ? colors.greenBg : colors.redBg }]}
            >
              <Icon name={tuboEach >= 0 ? "trending-up" : "trending-down"} size={font(16)} color={tuboEach >= 0 ? colors.green : colors.red} />
              <Text style={[styles.tuboText, { color: tuboEach >= 0 ? colors.green : colors.red }]}>
                {tuboEach >= 0
                  ? t("form.tuboEach", { amount: formatPeso(tuboEach), percent: tuboPercent })
                  : t("form.belowCost", { amount: formatPeso(-tuboEach) })}
              </Text>
            </Animated.View>
          ) : null}

          {simpleMode ? null : (
            <View style={styles.helpRow}>
              <Icon name="info-outline" size={font(14)} color={colors.textMuted} />
              <Text style={styles.help}>{t("form.costHelp")}</Text>
            </View>
          )}

          {/* Comes in cases or boxes? Said as one sentence: "It comes in a
              case of 24 pieces", then what you pay for one (fills the puhunan
              in) and, if you like, a price for selling the whole case */}
          <Pressable style={styles.packToggle} onPress={() => setPackOpen(!packOpen)} accessibilityRole="button">
            <Icon name="inventory-2" size={font(16)} color={colors.blue} />
            <Text style={styles.packToggleText}>{t("form.packToggle")}</Text>
            <Chevron open={packOpen} size={font(18)} color={colors.blue} />
          </Pressable>
          {packOpen ? (
            <Animated.View entering={FadeIn.duration(200)} style={styles.packBox}>
              {/* "It comes in a (case) box pack tie dozen bundle" */}
              <Text style={styles.label}>{t("form.packName")}</Text>
              <View style={styles.packNames}>
                {PACK_NAMES.map((name) => (
                  <Pressable
                    key={name}
                    style={[styles.packChip, packName === name ? styles.packChipOn : null]}
                    onPress={() => choosePackName(name)}
                    accessibilityRole="button"
                    accessibilityState={{ selected: packName === name }}
                  >
                    <Text style={[styles.packChipText, packName === name ? styles.packChipTextOn : null]}>{name}</Text>
                  </Pressable>
                ))}
              </View>
              {/* "of [24] pieces" */}
              <View style={styles.sentenceRow}>
                <Text style={styles.sentenceText}>{t("form.packOf")}</Text>
                <TextInput
                  style={[styles.input, styles.piecesInput]}
                  placeholder="24"
                  placeholderTextColor={colors.textMuted}
                  keyboardType="number-pad"
                  value={packPiecesText}
                  onChangeText={changePackPieces}
                  accessibilityLabel={t("form.packPiecesLabel", { name: packName })}
                />
                <Text style={styles.sentenceText}>{t("form.packPiecesWord")}</Text>
              </View>
              {!isNaN(packPieces) && packPieces >= 2 ? (
                <Text style={styles.packSaved}>{t("form.packSaved", { names: packWord(packName, 2) })}</Text>
              ) : null}

              {/* "I pay ₱[480] for one case" → puhunan each, filled in */}
              {!simpleMode && !isNaN(packPieces) && packPieces >= 2 ? (
                <View style={styles.packSell}>
                  <Text style={styles.label}>{t("form.packPrice", { name: packName })}</Text>
                  <View style={styles.moneyBox}>
                    <Text style={styles.peso}>₱</Text>
                    <TextInput
                      style={styles.moneyInput}
                      placeholder={t("form.optional")}
                      placeholderTextColor={colors.textMuted}
                      keyboardType="decimal-pad"
                      value={packPriceText}
                      onChangeText={changePackPrice}
                      accessibilityLabel={t("form.packPrice", { name: packName })}
                    />
                  </View>
                  {packEach !== null ? (
                    <Text style={styles.packSaved}>{t("form.packResult", { amount: formatPeso(packEach) })}</Text>
                  ) : null}
                </View>
              ) : null}

              {/* Selling a whole case at once (cigarettes, a tray of eggs) */}
              {!isNaN(packPieces) && packPieces >= 2 ? (
                <View style={styles.packSell}>
                  <Text style={styles.label}>{t("form.packSell", { name: packName })}</Text>
                  <Shake trigger={shakeOf("packSell")}>
                    <View style={[styles.moneyBox, badBorder("packSell")]}>
                      <Text style={styles.peso}>₱</Text>
                      <TextInput
                        style={styles.moneyInput}
                        placeholder={t("form.optional")}
                        placeholderTextColor={colors.textMuted}
                        keyboardType="decimal-pad"
                        value={packSellText}
                        onChangeText={setPackSellText}
                        accessibilityLabel={t("form.packSell", { name: packName })}
                      />
                    </View>
                  </Shake>
                  {badLine("packSell")}
                  <Text style={styles.packSaved}>
                    {packSellEach !== null && !isNaN(priceNumber) && priceNumber > 0
                      ? t("form.packSellEach", { each: formatPeso(packSellEach), price: formatPeso(priceNumber), name: packName })
                      : t("form.packSellHint")}
                  </Text>
                </View>
              ) : null}
            </Animated.View>
          ) : null}
        </View>
        ) : null}

        {/* ── Category: a search box, then every chip (wrapping, nothing
            hidden off the side). No match = "+ Add" that name. ── */}
        {!steps || step === 3 ? (
        <View style={styles.card}>
          <Text style={styles.cardTitle}>{t("form.category")}</Text>
          <TextInput
            style={[styles.input, styles.customInput]}
            placeholder={t("form.categorySearch")}
            placeholderTextColor={colors.textMuted}
            value={categorySearch}
            onChangeText={setCategorySearch}
            onSubmitEditing={() => addTypedCategory(categorySearch)}
            returnKeyType="done"
            accessibilityLabel={t("form.categorySearch")}
          />
          <View style={styles.chipWrap}>
            {shownCategories.map((name) => (
              <Pressable
                key={name}
                style={[styles.chip, category === name ? styles.chipActive : null]}
                onPress={() => chooseCategory(name)}
                hitSlop={4}
                accessibilityRole="button"
                accessibilityState={{ selected: category === name }}
              >
                <Text style={[styles.chipText, category === name ? styles.chipTextActive : null]}>{name}</Text>
              </Pressable>
            ))}
            {/* Typed something that isn't a category yet: add it */}
            {canAddTyped ? (
              <Pressable
                style={[styles.chip, styles.chipAdd]}
                onPress={() => addTypedCategory(categorySearch)}
                hitSlop={4}
                accessibilityRole="button"
              >
                <Text style={[styles.chipText, styles.chipAddText]}>
                  {t("form.addCategory", { name: categorySearch.trim() })}
                </Text>
              </Pressable>
            ) : null}
          </View>
          {looseNote ? <Text style={styles.help}>{t("form.looseNote")}</Text> : null}
        </View>
        ) : null}

        {/* ── Stock ── */}
        {!steps || step === 3 ? (
        <View style={styles.card}>
          {/* A Switch is an on/off toggle */}
          <View style={styles.switchRow}>
            <View style={styles.flex1}>
              <Text style={styles.cardTitle}>{t("form.trackStock")}</Text>
              <Text style={styles.help}>{t("form.trackStockHint")}</Text>
            </View>
            <Switch
              value={trackStock}
              onValueChange={setTrackStock}
              trackColor={{ true: colors.green, false: colors.disabled }}
              thumbColor={colors.white}
              accessibilityLabel={t("form.trackStock")}
            />
          </View>

          {trackStock ? (
            <>
              <View style={[styles.twoColumns, styles.stockRow]}>
                {/* Only show the stock box when the screen asks for it (Add, not Edit) */}
                {props.showStock ? (
                  <View style={styles.flex1}>
                    <Text style={styles.label}>{t("form.startingStock")}</Text>
                    <Shake trigger={shakeOf("stock")}>
                      <TextInput
                        style={[styles.input, badBorder("stock")]}
                        placeholder="0"
                        placeholderTextColor={colors.textMuted}
                        keyboardType="number-pad"
                        value={stockText}
                        onChangeText={(text) => {
                          setStockText(text);
                          // Wait a moment for the Expires line to appear, then
                          // bring it into view above the keyboard
                          setTimeout(() => scrollRef.current?.scrollToEnd({ animated: true }), 150);
                        }}
                      />
                    </Shake>
                    {badLine("stock")}
                  </View>
                ) : null}
                <View style={styles.flex1}>
                  <Text style={styles.label}>{t("form.lowAlert")}</Text>
                  <Shake trigger={shakeOf("low")}>
                    <TextInput
                      style={[styles.input, badBorder("low")]}
                      placeholderTextColor={colors.textMuted}
                      keyboardType="number-pad"
                      value={lowStockText}
                      onChangeText={setLowStockText}
                    />
                  </Shake>
                  {badLine("low")}
                </View>
              </View>
              <Text style={styles.help}>{t("form.lowAlertHint")}</Text>
              {/* Add Product: the starting stock's expiry date, once there IS
                  a starting stock. Starts on No date, so it costs no taps.
                  It's the last thing on the page, and typing the stock scrolls
                  the page to the end (see onChangeText), so it shows above
                  the keyboard instead of hiding under it. */}
              {props.showStock && parseCount(stockText) > 0 ? (
                <View style={styles.expiryBox}>
                  <ExpiryChooser value={expiresOn} onChange={setExpiresOn} />
                  <Text style={styles.help}>{t("expiry.optional")}</Text>
                </View>
              ) : null}
            </>
          ) : null}
        </View>
        ) : null}

        {/* ── No factory barcode: photos for Snap (one page: Edit; pages
            have them on page 1) ── */}
        {!steps && (barcode.trim() === "" || isStoreCode(barcode.trim())) ? (
          <SnapPhotosCard
            productId={props.productId ?? null}
            pending={pendingSnap}
            onPendingChange={handlePendingChange}
            style={styles.snapCard}
          />
        ) : null}
        </Animated.View>
      </ScrollView>

      {/* Save (or Back / Next) stays at the bottom of the screen, always in reach */}
      <View style={[styles.saveBar, { paddingBottom: 10 + insets.bottom }]}>
        {/* Adding many: the last page can save and start the next one */}
        {steps && step === 3 && props.onAddNext !== undefined ? (
          <Button
            title={t("form.saveAndNext")}
            mIcon="add-circle"
            color="green"
            size="big"
            done={showSaved === "next"}
            doneTitle={t("form.saved")}
            style={styles.saveNext}
            onPress={() => handleSave(true)}
          />
        ) : null}
        {steps ? (
          <View style={styles.stepButtons}>
            {step > firstStep ? (
              <Button
                title={t("form.back")}
                mIcon="arrow-back"
                color="grey"
                outline
                size="big"
                style={styles.backButton}
                onPress={() => moveTo((step - 1) as Step)}
              />
            ) : null}
            <Button
              title={step < 3 ? t("form.next") : props.onAddNext ? t("form.saveAndDone") : props.saveLabel}
              outline={step === 3 && props.onAddNext !== undefined}
              mIcon={step < 3 ? "arrow-forward" : "check-circle"}
              color="green"
              size="big"
              done={showSaved === "done"}
              doneTitle={t("form.saved")}
              style={styles.flex1}
              onPress={step < 3 ? goNext : () => handleSave(false)}
            />
          </View>
        ) : (
          <Button
            title={props.saveLabel}
            mIcon="check-circle"
            color="green"
            size="big"
            done={showSaved === "done"}
            doneTitle={t("form.saved")}
            onPress={() => handleSave(false)}
          />
        )}
      </View>

      {/* A Modal pops up over the whole screen while `visible` is true.
          onRequestClose = the phone's back button closes it. */}
      <QuickModal visible={scannerOpen} animationType="slide" onClose={() => setScannerOpen(false)}>
        {(close) => (
        <View style={styles.modal}>
          <BarcodeScanner onScanned={handleScanned} />
          <Button
            title={t("form.cancel")}
            color="grey"
            size="big"
            style={styles.cancelButton}
            onPress={close}
          />
        </View>
        )}
      </QuickModal>
    </KeyboardSafe>
  );
}

// Tidy the other names before saving: " Yelo ,, ice tubig " → "yelo, ice tubig".
// Nothing left = null (no other names).
function cleanOtherNames(typed: string): string | null {
  const kept: string[] = [];
  for (const part of typed.split(",")) {
    const word = part.trim().toLowerCase();
    if (word !== "" && !kept.includes(word)) {
      kept.push(word);
    }
  }
  return kept.length > 0 ? kept.join(", ") : null;
}

function makeStyles({ colors, font }: Theme) {
  return StyleSheet.create({
    screen: {
      padding: 14,
      paddingBottom: 24,
      gap: 10,
    },
    card: {
      padding: 14,
      borderRadius: radius.large,
      backgroundColor: colors.card,
      ...cardShadow, // a soft shadow instead of a border
    },
    cardTitle: {
      fontSize: font(14),
      fontFamily: fonts.label,
      color: colors.text,
    },
    flex1: {
      flex: 1,
    },
    topRow: {
      flexDirection: "row",
      gap: 12,
    },
    photoColumn: {
      width: 96,
      alignItems: "center",
    },
    photoBox: {
      width: 96,
      height: 96,
      borderRadius: radius.medium,
      borderWidth: 1.5,
      borderStyle: "dashed",
      borderColor: colors.green,
      backgroundColor: colors.greenBg,
      alignItems: "center",
      justifyContent: "center",
      gap: 4,
      overflow: "hidden",
    },
    // With a photo: no dashed "add one here" border around it
    photoBoxFilled: {
      borderWidth: 0,
    },
    photo: {
      width: "100%",
      height: "100%",
    },
    photoText: {
      fontSize: font(11),
      fontFamily: fonts.label,
      color: colors.green,
    },
    photoBadge: {
      position: "absolute",
      right: 6,
      bottom: 6,
      width: 22,
      height: 22,
      borderRadius: 11,
      backgroundColor: "rgba(0, 0, 0, 0.55)",
      alignItems: "center",
      justifyContent: "center",
    },
    removePhoto: {
      fontSize: font(12),
      fontFamily: fonts.label,
      color: colors.red,
      marginTop: 8,
    },
    label: {
      fontSize: font(12),
      fontFamily: fonts.label,
      color: colors.textSoft,
      marginBottom: 4,
    },
    labelGap: {
      marginTop: 8,
    },
    // A wrong box: red border, and the reason under it in red
    inputBad: {
      borderColor: colors.red,
    },
    badText: {
      marginTop: 4,
      fontSize: font(12),
      fontFamily: fonts.label,
      color: colors.red,
    },
    snapCard: {
      marginBottom: 0, // the form's gap already spaces the cards
    },
    // The cards inside the sliding page, spaced like the screen's own gap
    sections: {
      gap: 10,
    },
    stepHeader: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      paddingHorizontal: 4,
    },
    stepText: {
      fontSize: font(14),
      fontFamily: fonts.label,
      color: colors.textSoft,
    },
    cameraBox: {
      height: 260,
      marginTop: 10,
      borderRadius: radius.medium,
      overflow: "hidden",
      backgroundColor: "#000",
    },
    useButton: {
      paddingHorizontal: 14,
      justifyContent: "center",
      borderTopRightRadius: radius.small + 2,
      borderBottomRightRadius: radius.small + 2,
      backgroundColor: colors.green,
    },
    useText: {
      fontSize: font(14),
      fontFamily: fonts.label,
      color: colors.white,
    },
    switchLink: {
      flexDirection: "row",
      alignItems: "center",
      gap: 8,
      marginTop: 12,
      paddingVertical: 4,
    },
    switchLinkText: {
      fontSize: font(14),
      fontFamily: fonts.label,
      color: colors.green,
    },
    copyNote: {
      fontSize: font(14),
      fontFamily: fonts.label,
      color: colors.textSoft,
      paddingHorizontal: 4,
    },
    foundRow: {
      flexDirection: "row",
      alignItems: "center",
      gap: 12,
    },
    foundText: {
      flex: 1,
      fontSize: font(15),
      fontFamily: fonts.label,
      color: colors.text,
    },
    photoBoxSmall: {
      width: 64,
      height: 64,
      borderRadius: radius.medium,
      borderWidth: 1.5,
      borderStyle: "dashed",
      borderColor: colors.green,
      backgroundColor: colors.greenBg,
      alignItems: "center",
      justifyContent: "center",
      overflow: "hidden",
    },
    stepButtons: {
      flexDirection: "row",
      gap: 10,
    },
    saveNext: {
      marginBottom: 8,
    },
    addedRow: {
      flexDirection: "row",
      alignItems: "center",
      gap: 10,
      padding: 10,
      marginBottom: 8,
      borderRadius: radius.medium,
      backgroundColor: colors.greenBg,
    },
    addedText: {
      flex: 1,
      fontSize: font(13),
      fontFamily: fonts.label,
      color: colors.text,
    },
    backButton: {
      paddingHorizontal: 18,
    },
    otherNamesHint: {
      fontSize: font(12),
      color: colors.textMuted,
      marginTop: 4,
    },
    input: {
      minHeight: 42, // grows with Large / Extra large text
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: radius.small + 2,
      paddingHorizontal: 10,
      fontSize: font(15),
      fontFamily: fonts.body,
      color: colors.text,
      backgroundColor: colors.card,
    },
    inputRow: {
      flexDirection: "row",
    },
    inputWithButton: {
      borderTopRightRadius: 0,
      borderBottomRightRadius: 0,
    },
    scanButton: {
      width: 44,
      minHeight: 42, // as tall as the box next to it, also with bigger text
      borderTopRightRadius: radius.small + 2,
      borderBottomRightRadius: radius.small + 2,
      backgroundColor: colors.greenBg, // soft tint, so the cartoon's green frame shows
      alignItems: "center",
      justifyContent: "center",
    },
    twoColumns: {
      flexDirection: "row",
      gap: 10,
      marginTop: 10,
    },
    moneyBox: {
      flexDirection: "row",
      alignItems: "center",
      minHeight: 42, // grows with Large / Extra large text
      paddingHorizontal: 10,
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: radius.small + 2,
      backgroundColor: colors.card,
    },
    peso: {
      fontSize: font(15),
      fontFamily: fonts.money,
      fontVariant: ["tabular-nums"], // equal-width digits: amounts line up
      color: colors.textSoft,
      marginRight: 4,
    },
    moneyInput: {
      flex: 1,
      fontSize: font(16),
      fontFamily: fonts.money,
      fontVariant: ["tabular-nums"], // equal-width digits: amounts line up
      color: colors.text,
      paddingVertical: 0,
    },
    tuboPill: {
      flexDirection: "row",
      alignItems: "center",
      gap: 6,
      alignSelf: "flex-start",
      marginTop: 10,
      paddingHorizontal: 10,
      paddingVertical: 5,
      borderRadius: 999,
    },
    tuboText: {
      fontSize: font(12),
      fontFamily: fonts.label,
    },
    helpRow: {
      flexDirection: "row",
      gap: 6,
      marginTop: 10,
    },
    laterHint: {
      fontSize: font(12),
      fontFamily: fonts.body,
      color: colors.textMuted,
      marginTop: 6,
    },
    laterLink: {
      fontSize: font(13),
      fontFamily: fonts.label,
      color: colors.green,
      marginTop: 6,
    },
    help: {
      flex: 1,
      fontSize: font(12),
      fontFamily: fonts.body,
      color: colors.textMuted,
      marginTop: 2,
    },
    // Add Product: the starting stock's expiry, under the stock boxes
    expiryBox: {
      marginTop: 12,
      gap: 4,
    },
    packToggle: {
      flexDirection: "row",
      alignItems: "center",
      gap: 6,
      alignSelf: "flex-start",
      marginTop: 10,
      paddingVertical: 4,
    },
    packToggleText: {
      fontSize: font(13),
      fontFamily: fonts.label,
      color: colors.blue,
    },
    packSell: {
      marginTop: 12,
    },
    // "of [24] pieces": words and the box on one line
    sentenceRow: {
      flexDirection: "row",
      alignItems: "center",
      gap: 8,
    },
    sentenceText: {
      fontSize: font(15),
      fontFamily: fonts.label,
      color: colors.text,
    },
    piecesInput: {
      width: 80,
      textAlign: "center",
    },
    packBox: {
      padding: 10,
      marginTop: 4,
      borderRadius: radius.medium,
      backgroundColor: colors.blueBg,
    },
    packNames: {
      flexDirection: "row",
      flexWrap: "wrap",
      gap: 6,
      marginBottom: 10,
    },
    packChip: {
      paddingVertical: 5,
      paddingHorizontal: 12,
      borderRadius: 999,
      backgroundColor: colors.card,
    },
    packChipOn: {
      backgroundColor: colors.blue,
    },
    packChipText: {
      fontSize: font(13),
      fontFamily: fonts.label,
      color: colors.text,
    },
    packChipTextOn: {
      color: colors.white,
    },
    packSaved: {
      fontSize: font(12),
      fontFamily: fonts.body,
      color: colors.blue,
      marginTop: 8,
    },
    // All the category chips, wrapping onto as many lines as they need
    chipWrap: {
      flexDirection: "row",
      flexWrap: "wrap",
      gap: 8,
      paddingTop: 10,
    },
    // "+ Add "Frozen"": dashed, so it reads as "make a new one"
    chipAdd: {
      borderStyle: "dashed",
      borderColor: colors.green,
      backgroundColor: colors.greenBg,
    },
    chipAddText: {
      color: colors.green,
    },
    chip: {
      minHeight: 32, // grows with Large / Extra large text
      paddingHorizontal: 12,
      justifyContent: "center",
      borderRadius: 999,
      borderWidth: 1,
      borderColor: colors.border,
      backgroundColor: colors.card,
    },
    chipActive: {
      backgroundColor: colors.green,
      borderColor: colors.green,
    },
    chipText: {
      fontSize: font(12),
      fontFamily: fonts.label,
      color: colors.textSoft,
    },
    chipTextActive: {
      color: colors.white,
    },
    customInput: {
      marginTop: 8,
    },
    switchRow: {
      flexDirection: "row",
      alignItems: "center",
      gap: 8,
    },
    stockRow: {
      marginBottom: 4,
    },
    saveBar: {
      paddingHorizontal: 14,
      paddingTop: 10,
      borderTopWidth: 1,
      borderTopColor: colors.border,
      backgroundColor: colors.background,
    },
    modal: {
      flex: 1,
      backgroundColor: colors.black,
    },
    cancelButton: {
      margin: 16,
      marginBottom: 40,
    },
  });
}
