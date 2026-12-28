import { useSQLiteContext } from "expo-sqlite";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { StyleSheet, Text } from "react-native";

import Button from "@/components/Button";
import Input from "@/components/Input";
import Sheet from "@/components/Sheet";
import { AskPriceRequest, onAskPrice, PriceAnswer } from "@/askPrice";
import { sarryError } from "@/dialog";
import { getTypicalMarkupPercent, setProductPrice } from "@/db";
import { fonts, formatPeso, parsePeso } from "@/theme";
import { Theme, useStyles } from "@/useTheme";

// A plain guess when the store has too few priced products to learn from
const DEFAULT_MARKUP = 20;

// The popup of askPrice(): "What's the price?" for a product with no price.
// With a puhunan, the box starts with a suggestion (puhunan + the store's
// usual markup, rounded to a peso). Nothing is saved until the button is tapped.
export default function PriceAskHost() {
  const db = useSQLiteContext();
  const { t } = useTranslation();
  const styles = useStyles(makeStyles);
  // Requests waiting; the first one is on screen
  const [queue, setQueue] = useState<AskPriceRequest[]>([]);
  const [priceText, setPriceText] = useState("");
  const [guessed, setGuessed] = useState(false); // the suggestion used the plain default
  const [bad, setBad] = useState<{ message: string; count: number } | null>(null);
  // In a Set prices round, between one product and the next the queue is
  // empty for a moment. This keeps the sheet up so it doesn't slide down and
  // back up for every product.
  const [between, setBetween] = useState(false);

  useEffect(() => {
    return onAskPrice((request) => setQueue((current) => [...current, request]));
  }, []);

  const now = queue[0];
  const nowId = now !== undefined ? now.product.id : null;

  // A new request is on screen: work out the suggestion
  useEffect(() => {
    if (now !== undefined) {
      setBetween(false); // the next product arrived
    }
    setBad(null);
    setPriceText("");
    setGuessed(false);
    if (now === undefined) {
      return;
    }
    const cost = now.product.cost;
    if (cost === null || cost <= 0) {
      return;
    }
    let cancelled = false;
    getTypicalMarkupPercent(db)
      .then((percent) => {
        if (cancelled) {
          return;
        }
        const markup = percent !== null ? percent : DEFAULT_MARKUP;
        let suggestion = Math.round(cost * (1 + markup / 100));
        if (suggestion <= cost) {
          suggestion = Math.ceil(cost) + 1; // never zero tubo
        }
        setPriceText(String(suggestion));
        setGuessed(percent === null);
      })
      .catch(() => {
        // No suggestion: the box stays empty
      });
    return () => {
      cancelled = true;
    };
  }, [nowId]);

  // Answer the request on screen (the product with its price, or null) and
  // move to the next one
  function finish(answer: PriceAnswer) {
    if (now === undefined) {
      return;
    }
    // More products coming in this round: keep the sheet up meanwhile
    // (and let go after half a second, in case nothing comes)
    if (now.chain !== undefined && now.chain.step < now.chain.total && answer !== null) {
      setBetween(true);
      setTimeout(() => setBetween(false), 500);
    }
    now.resolve(answer);
    setQueue((current) => current.slice(1));
  }

  async function handleSave() {
    if (now === undefined) {
      return;
    }
    const price = parsePeso(priceText);
    if (isNaN(price) || price <= 0) {
      setBad((before) => ({ message: t("form.invalidPriceMessage"), count: before === null ? 1 : before.count + 1 }));
      return;
    }
    try {
      await setProductPrice(db, now.product.id, price);
      finish({ ...now.product, price: price });
    } catch (error) {
      sarryError(error);
    }
  }

  const cost = now !== undefined ? now.product.cost : null;
  const chain = now !== undefined ? now.chain : undefined;
  const typed = parsePeso(priceText);
  const tubo = cost !== null && !isNaN(typed) && typed > 0 ? Math.round((typed - cost) * 100) / 100 : null;

  return (
    <Sheet
      visible={now !== undefined || between}
      title={now !== undefined ? now.product.name : ""}
      onClose={() => (now !== undefined ? finish(null) : setBetween(false))}
    >
      {chain !== undefined ? (
        <Text style={styles.step}>{t("priceAsk.chainStep", { step: chain.step, total: chain.total })}</Text>
      ) : null}
      <Text style={styles.hint}>{t("priceAsk.hint")}</Text>
      {cost !== null && cost > 0 ? (
        <Text style={styles.hint}>
          {t("priceAsk.puhunan", { amount: formatPeso(cost) })}
          {guessed ? " · " + t("priceAsk.guess", { percent: DEFAULT_MARKUP }) : ""}
        </Text>
      ) : null}
      <Input
        label={t("form.price")}
        prefix="₱"
        keyboardType="decimal-pad"
        placeholder="0.00"
        value={priceText}
        onChangeText={(text) => {
          setPriceText(text);
          setBad(null);
        }}
        shake={bad !== null ? bad.count : 0}
        error={bad !== null ? bad.message : null}
        autoFocus
      />
      {tubo !== null ? <Text style={styles.hint}>{t("priceAsk.tubo", { amount: formatPeso(tubo) })}</Text> : null}
      <Button
        title={chain !== undefined && chain.step < chain.total ? t("priceAsk.saveAndNext") : t("priceAsk.save")}
        mIcon="check"
        color="green"
        style={styles.gapTop}
        onPress={handleSave}
      />
      {/* Only in a round: leave this one without a price and go on */}
      {chain !== undefined ? (
        <Button title={t("priceAsk.skip")} color="grey" outline style={styles.gapSmall} onPress={() => finish("skip")} />
      ) : null}
    </Sheet>
  );
}

function makeStyles({ colors, font }: Theme) {
  return StyleSheet.create({
    hint: {
      fontSize: font(14),
      lineHeight: font(20),
      fontFamily: fonts.body,
      color: colors.textSoft,
      marginBottom: 8,
    },
    gapTop: {
      marginTop: 12,
    },
    gapSmall: {
      marginTop: 8,
    },
    step: {
      fontSize: font(13),
      fontFamily: fonts.label,
      color: colors.textMuted,
      marginBottom: 4,
    },
  });
}
