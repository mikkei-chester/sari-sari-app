import { useSQLiteContext } from "expo-sqlite";
import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { StyleSheet, Text } from "react-native";

import Button from "@/components/Button";
import Input from "@/components/Input";
import Sheet from "@/components/Sheet";
import { getDrawerStart, getLastStartingChange, setDrawerStart } from "@/db";
import { sarryError } from "@/dialog";
import { fonts, parsePeso } from "@/theme";
import { Theme, useStyles } from "@/useTheme";

// "Starting cash": what was in the drawer before the first sale today. Opened
// from Home's money card. The box starts with today's amount, or the one from
// the last closing (usually the same every day).
type DrawerStartSheetProps = {
  visible: boolean;
  onClose: () => void;
  onSaved: (amount: number) => void;
};

export default function DrawerStartSheet(props: DrawerStartSheetProps) {
  const db = useSQLiteContext();
  const { t } = useTranslation();
  const styles = useStyles(makeStyles);

  const [text, setText] = useState("");
  const [bad, setBad] = useState<{ message: string; count: number } | null>(null);
  const typedRef = useRef(false); // typed already: a slow read must not replace it

  useEffect(() => {
    if (!props.visible) {
      return;
    }
    async function fill() {
      try {
        let amount = await getDrawerStart(db);
        if (amount === null) {
          // A 0 from the last closing isn't filled in: typing 500 after it
          // gave "0500". The box already shows a grey 0.
          const last = await getLastStartingChange(db);
          amount = last === 0 ? null : last;
        }
        if (!typedRef.current) {
          setText(amount !== null ? String(amount) : "");
        }
      } catch (error) {
        console.log("Couldn't load the starting cash:", error);
      }
    }
    typedRef.current = false;
    setBad(null);
    fill();
  }, [props.visible]);

  async function save() {
    const amount = parsePeso(text);
    if (isNaN(amount) || amount < 0) {
      setBad((before) => ({ message: t("drawerStart.bad"), count: before === null ? 1 : before.count + 1 }));
      return;
    }
    try {
      await setDrawerStart(db, amount);
      props.onSaved(amount);
      props.onClose();
    } catch (error) {
      sarryError(error);
    }
  }

  return (
    <Sheet visible={props.visible} title={t("drawerStart.title")} onClose={props.onClose} scroll>
      <Text style={styles.hint}>{t("drawerStart.hint")}</Text>
      <Input
        label={t("drawerStart.label")}
        prefix="₱"
        keyboardType="decimal-pad"
        placeholder="0"
        value={text}
        onChangeText={(next) => {
          typedRef.current = true;
          setText(next);
          setBad(null);
        }}
        shake={bad !== null ? bad.count : 0}
        error={bad !== null ? bad.message : null}
        autoFocus
      />
      <Button title={t("product.save")} mIcon="check" color="green" style={styles.save} onPress={save} />
    </Sheet>
  );
}

function makeStyles({ colors, font }: Theme) {
  return StyleSheet.create({
    hint: {
      marginBottom: 10,
      fontSize: font(13),
      fontFamily: fonts.body,
      color: colors.textSoft,
    },
    save: {
      marginTop: 12,
    },
  });
}
