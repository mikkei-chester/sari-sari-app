import { useSQLiteContext } from "expo-sqlite";
import { useRef, useState } from "react";
import { Alert, Modal, StyleSheet, Text, TextInput, View } from "react-native";

import Button from "@/components/Button";
import { getOwnerPin } from "@/db";
import { Theme, useStyles, useTheme } from "@/useTheme";

// A CUSTOM HOOK: a function whose name starts with "use" and that uses other
// hooks (useState, useRef...) inside. Any screen can call it to get:
//   askPin(action) → runs `action` right away if no PIN is set,
//                    otherwise asks for the PIN first
//   pinModal       → the PIN popup; the screen must put {pinModal} in its JSX
//
// Example in a screen:
//   const { askPin, pinModal } = usePinGate();
//   <Pressable onPress={() => askPin(() => router.push("/edit/3"))}>
//   ...
//   {pinModal}
export function usePinGate() {
  const db = useSQLiteContext();
  const { colors } = useTheme();
  const styles = useStyles(makeStyles);
  const [visible, setVisible] = useState(false);
  const [pinText, setPinText] = useState("");

  // useRef keeps a value between renders WITHOUT re-drawing the screen when
  // it changes. Here: the action waiting for the right PIN.
  const pendingAction = useRef<(() => void) | null>(null);

  async function askPin(action: () => void) {
    try {
      const pin = await getOwnerPin(db);
      if (pin === null) {
        action(); // no PIN set: nothing is locked
        return;
      }
      pendingAction.current = action;
      setPinText("");
      setVisible(true);
    } catch (error) {
      Alert.alert("Couldn't check the PIN", String(error));
    }
  }

  async function checkPin() {
    try {
      const pin = await getOwnerPin(db);
      if (pinText !== pin) {
        Alert.alert("Wrong PIN", "Ask the owner.");
        setPinText("");
        return;
      }
      setVisible(false);
      const action = pendingAction.current;
      pendingAction.current = null;
      if (action !== null) {
        action();
      }
    } catch (error) {
      Alert.alert("Couldn't check the PIN", String(error));
    }
  }

  function cancel() {
    pendingAction.current = null;
    setVisible(false);
  }

  const pinModal = (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={cancel}>
      {/* transparent = the screen behind stays visible; this dark box covers it */}
      <View style={styles.backdrop}>
        <View style={styles.box}>
          <Text style={styles.title}>Owner PIN</Text>
          <Text style={styles.text}>This needs the owner's PIN.</Text>
          <TextInput
            placeholderTextColor={colors.textMuted}
            style={styles.input}
            keyboardType="number-pad"
            secureTextEntry // shows dots instead of the numbers
            autoFocus
            value={pinText}
            onChangeText={setPinText}
            onSubmitEditing={checkPin}
          />
          <View style={styles.buttons}>
            <Button title="Cancel" color="grey" outline style={styles.flex1} onPress={cancel} />
            <Button title="OK" icon="lock-open-outline" color="blue" style={styles.flex1} onPress={checkPin} />
          </View>
        </View>
      </View>
    </Modal>
  );

  return { askPin, pinModal };
}

function makeStyles({ colors, font }: Theme) {
  return StyleSheet.create({
    backdrop: {
      flex: 1,
      backgroundColor: "rgba(0, 0, 0, 0.5)", // half-see-through black
      justifyContent: "center",
      padding: 24,
    },
    box: {
      backgroundColor: colors.card,
      borderRadius: 12,
      padding: 20,
    },
    title: {
      fontSize: font(20),
      fontWeight: "bold",
    },
    text: {
      fontSize: font(15),
      color: colors.textSoft,
      marginTop: 4,
      marginBottom: 12,
    },
    input: {
      color: colors.text,
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: 8,
      paddingHorizontal: 10,
      paddingVertical: 10,
      fontSize: font(22),
      letterSpacing: 8,
      textAlign: "center",
    },
    buttons: {
      flexDirection: "row",
      gap: 8,
      marginTop: 16,
    },
    flex1: {
      flex: 1,
    },
  });
}
