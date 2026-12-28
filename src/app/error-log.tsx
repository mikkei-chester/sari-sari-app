import { useFocusEffect } from "expo-router";
import { useCallback, useState } from "react";
import { useTranslation } from "react-i18next";
import { FlatList, StyleSheet, Text, View } from "react-native";

import Button from "@/components/Button";
import EmptyState from "@/components/EmptyState";
import { sarryAlert } from "@/dialog";
import { clearErrorLog, getErrorLog, LoggedError, shareErrorLog } from "@/errorLog";
import { cardShadow, fonts, radius } from "@/theme";
import { Theme, useStyles } from "@/useTheme";

// This file is the route "/error-log" (More → Error log): the problems the
// app wrote down (src/errorLog.ts), newest first. Share sends them as a text
// file, so a tester can send them to Mikkei.
export default function ErrorLogScreen() {
  const styles = useStyles(makeStyles);
  const { t } = useTranslation();
  // Read at the first draw (it's a quick in-memory read), so "No problems"
  // never shows for a moment before the real list
  const [list, setList] = useState<LoggedError[]>(() => getErrorLog());

  useFocusEffect(
    useCallback(() => {
      setList(getErrorLog());
    }, [])
  );

  async function share() {
    try {
      await shareErrorLog();
    } catch (error) {
      sarryAlert(t("errorLog.couldntShare"), String(error));
    }
  }

  // Ask first: a cleared log can't be brought back
  function confirmClear() {
    sarryAlert(t("errorLog.clearTitle"), t("errorLog.clearMessage"), [
      { text: t("common.cancel"), style: "cancel" },
      { text: t("errorLog.clear"), style: "destructive", onPress: clear },
    ]);
  }

  function clear() {
    clearErrorLog();
    setList([]);
  }

  return (
    <View style={styles.screen}>
      <Text style={styles.intro}>{t("errorLog.intro")}</Text>
      <View style={styles.buttons}>
        <Button
          title={t("errorLog.share")}
          mIcon="share"
          color="blue"
          style={styles.flex1}
          disabled={list.length === 0}
          onPress={share}
        />
        <Button
          title={t("errorLog.clear")}
          mIcon="delete"
          color="red"
          outline
          style={styles.flex1}
          disabled={list.length === 0}
          onPress={confirmClear}
        />
      </View>
      <FlatList
        data={list}
        keyExtractor={(item, index) => item.at + index}
        contentContainerStyle={styles.listContent}
        ListEmptyComponent={
          <EmptyState icon="checkmark-circle-outline" title={t("errorLog.emptyTitle")} message={t("errorLog.empty")} />
        }
        renderItem={({ item }) => (
          <View style={styles.row}>
            <Text style={styles.at}>
              {item.at}
              {item.repeats !== undefined ? ` · ${t("errorLog.repeats", { count: item.repeats })}` : ""}
            </Text>
            <Text style={styles.message} selectable>
              {item.message}
            </Text>
          </View>
        )}
      />
    </View>
  );
}

function makeStyles({ colors, font }: Theme) {
  return StyleSheet.create({
    screen: {
      flex: 1,
      padding: 14,
    },
    intro: {
      fontSize: font(13),
      color: colors.textSoft,
      marginBottom: 10,
    },
    buttons: {
      flexDirection: "row",
      gap: 8,
      marginBottom: 10,
    },
    flex1: {
      flex: 1,
    },
    listContent: {
      paddingBottom: 24,
    },
    row: {
      padding: 10,
      marginBottom: 8,
      borderRadius: radius.medium,
      backgroundColor: colors.card,
      ...cardShadow,
    },
    at: {
      fontSize: font(11),
      fontFamily: fonts.label,
      color: colors.textMuted,
    },
    message: {
      marginTop: 2,
      fontSize: font(13),
      color: colors.text,
    },
  });
}
