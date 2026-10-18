import { router, useFocusEffect } from "expo-router";
import { useSQLiteContext } from "expo-sqlite";
import { useCallback, useState } from "react";
import { Alert, Pressable, StyleSheet, Text, TextInput, View } from "react-native";

import { getOwnerPin, setOwnerPin } from "@/db";

// This file is the route "/pin": set, change or remove the owner PIN.
export default function PinScreen() {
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
    <View style={styles.screen}>
      <Text style={styles.info}>
        With a PIN, helpers can still sell, restock, add products, take utang and payments,
        count the shelf and close the day. Editing or removing products, restoring a backup
        and deleting utang, payments or expenses need the PIN.
      </Text>

      {hasPin ? (
        <>
          <Text style={styles.label}>Current PIN</Text>
          <TextInput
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
        style={styles.input}
        keyboardType="number-pad"
        secureTextEntry
        value={newText}
        onChangeText={setNewText}
      />
      <Text style={styles.label}>Type it again</Text>
      <TextInput
        style={styles.input}
        keyboardType="number-pad"
        secureTextEntry
        value={repeatText}
        onChangeText={setRepeatText}
      />

      <Pressable style={styles.saveButton} onPress={handleSave}>
        <Text style={styles.buttonText}>{hasPin ? "Change PIN" : "Set PIN"}</Text>
      </Pressable>

      {hasPin ? (
        <Pressable style={styles.removeButton} onPress={handleRemove}>
          <Text style={styles.buttonText}>Remove PIN</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    padding: 16,
  },
  info: {
    fontSize: 14,
    color: "#555",
    marginBottom: 8,
  },
  label: {
    fontSize: 14,
    color: "#777",
    marginTop: 12,
    marginBottom: 6,
  },
  input: {
    borderWidth: 1,
    borderColor: "#999",
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 10,
    fontSize: 20,
    letterSpacing: 6,
  },
  saveButton: {
    marginTop: 24,
    paddingVertical: 14,
    borderRadius: 8,
    backgroundColor: "#1565c0", // blue
    alignItems: "center",
  },
  removeButton: {
    marginTop: 12,
    paddingVertical: 14,
    borderRadius: 8,
    backgroundColor: "#d32f2f", // red
    alignItems: "center",
  },
  buttonText: {
    color: "#fff",
    fontWeight: "bold",
    fontSize: 16,
  },
});
