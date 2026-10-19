import { router, useFocusEffect } from "expo-router";
import { useSQLiteContext } from "expo-sqlite";
import { useCallback, useState } from "react";
import { Alert, StyleSheet, Text, TextInput, View } from "react-native";

import Button from "@/components/Button";
import KeyboardSafe from "@/components/KeyboardSafe";
import { getOwnerPin, setOwnerPin } from "@/db";
import { Theme, useStyles, useTheme } from "@/useTheme";

// This file is the route "/pin": set, change or remove the owner PIN.
export default function PinScreen() {
  const { colors } = useTheme();
  const styles = useStyles(makeStyles);
  const db = useSQLiteContext();
  // Is a PIN set right now? (null while checking)
  const [hasPin, setHasPin] = useState<boolean | null>(null);

  const [currentText, setCurrentText] = useState("");
  const [newText, setNewText] = useState("");
  const [repeatText, setRepeatText] = useState("");

  async function loadPin() {
    try {
      const pin = await getOwnerPin(db);
      setHasPin(pin !== null);
    } catch (error) {
      console.log("Couldn't load the PIN:", error);
    }
  }

  useFocusEffect(
    useCallback(() => {
      loadPin();
    }, [])
  );

  // When a PIN is set, changing or removing it needs the current one
  async function currentPinIsRight(): Promise<boolean> {
    const pin = await getOwnerPin(db);
    if (pin !== null && currentText !== pin) {
      Alert.alert("Wrong PIN", "The current PIN isn't right.");
      return false;
    }
    return true;
  }

  async function handleSave() {
    try {
      if (!(await currentPinIsRight())) {
        return;
      }
      // At least 4 digits, numbers only. /^[0-9]+$/ is a pattern ("regular
      // expression"): from start (^) to end ($), only the digits 0–9, one or more (+).
      if (newText.length < 4 || !/^[0-9]+$/.test(newText)) {
        Alert.alert("PIN too short", "Use at least 4 numbers.");
        return;
      }
      if (newText !== repeatText) {
        Alert.alert("Not the same", "Type the new PIN the same way twice.");
        return;
      }
      await setOwnerPin(db, newText);
      Alert.alert("PIN saved", "Editing, removing, restoring and deleting now need this PIN.");
      router.back();
    } catch (error) {
      Alert.alert("Couldn't save", String(error));
    }
  }

  async function handleRemove() {
    try {
      if (!(await currentPinIsRight())) {
        return;
      }
      await setOwnerPin(db, null);
      Alert.alert("PIN removed", "Nothing is locked now.");
      router.back();
    } catch (error) {
      Alert.alert("Couldn't remove", String(error));
    }
  }

  if (hasPin === null) {
    return null;
  }

  return (
    <KeyboardSafe style={styles.screen}>
      <Text style={styles.info}>
        With a PIN, helpers can still sell, restock, add products, take utang and payments,
        count the shelf and close the day. Editing or removing products, restoring a backup
        and deleting utang, payments or expenses need the PIN.
      </Text>

      {hasPin ? (
        <>
          <Text style={styles.label}>Current PIN</Text>
          <TextInput
            placeholderTextColor={colors.textMuted}
            style={styles.input}
            keyboardType="number-pad"
            secureTextEntry
            value={currentText}
            onChangeText={setCurrentText}
          />
        </>
      ) : null}

      <Text style={styles.label}>{hasPin ? "New PIN" : "PIN (at least 4 numbers)"}</Text>
      <TextInput
        placeholderTextColor={colors.textMuted}
        style={styles.input}
        keyboardType="number-pad"
        secureTextEntry
        value={newText}
        onChangeText={setNewText}
      />
      <Text style={styles.label}>Type it again</Text>
      <TextInput
        placeholderTextColor={colors.textMuted}
        style={styles.input}
        keyboardType="number-pad"
        secureTextEntry
        value={repeatText}
        onChangeText={setRepeatText}
      />

      <Button
        title={hasPin ? "Change PIN" : "Set PIN"}
        icon="lock-closed-outline"
        color="blue"
        size="big"
        style={styles.saveButton}
        onPress={handleSave}
      />

      {hasPin ? (
        <Button
          title="Remove PIN"
          icon="lock-open-outline"
          color="red"
          outline
          style={styles.removeButton}
          onPress={handleRemove}
        />
      ) : null}
    </KeyboardSafe>
  );
}

function makeStyles({ colors, font }: Theme) {
  return StyleSheet.create({
    screen: {
      flex: 1,
      padding: 16,
    },
    info: {
      fontSize: font(14),
      color: colors.textSoft,
      marginBottom: 8,
    },
    label: {
      fontSize: font(14),
      color: colors.textMuted,
      marginTop: 12,
      marginBottom: 6,
    },
    input: {
      color: colors.text,
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: 12,
      paddingHorizontal: 10,
      backgroundColor: colors.card,
      paddingVertical: 10,
      fontSize: font(20),
      letterSpacing: 6,
    },
    saveButton: {
      marginTop: 24,
    },
    removeButton: {
      marginTop: 12,
    },
  });
}
