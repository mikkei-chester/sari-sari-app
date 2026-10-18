import { useSQLiteContext } from "expo-sqlite";
import { useRef, useState } from "react";
import { Alert, Modal, Pressable, StyleSheet, Text, TextInput, View } from "react-native";

import { getOwnerPin } from "@/db";
import { colors } from "@/theme";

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
            style={styles.input}
            keyboardType="number-pad"
            secureTextEntry // shows dots instead of the numbers
            autoFocus
            value={pinText}
            onChangeText={setPinText}
            onSubmitEditing={checkPin}
          />
          <View style={styles.buttons}>
            <Pressable style={styles.cancelButton} onPress={cancel}>
              <Text style={styles.buttonText}>Cancel</Text>
            </Pressable>
            <Pressable style={styles.okButton} onPress={checkPin}>
              <Text style={styles.buttonText}>OK</Text>
            </Pressable>
          </View>
        </View>
      </View>
    </Modal>
  );

  return { askPin, pinModal };
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: "rgba(0, 0, 0, 0.5)", // half-see-through black
    justifyContent: "center",
    padding: 24,
  },
  box: {
    backgroundColor: colors.white,
    borderRadius: 12,
    padding: 20,
  },
  title: {
    fontSize: 20,
    fontWeight: "bold",
  },
  text: {
    fontSize: 15,
    color: colors.textSoft,
    marginTop: 4,
    marginBottom: 12,
  },
  input: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 10,
    fontSize: 22,
    letterSpacing: 8,
    textAlign: "center",
  },
  buttons: {
    flexDirection: "row",
    marginTop: 16,
  },
  cancelButton: {
    flex: 1,
    marginRight: 8,
    paddingVertical: 12,
    borderRadius: 8,
    backgroundColor: colors.textMuted,
    alignItems: "center",
  },
  okButton: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 8,
    backgroundColor: colors.blue,
    alignItems: "center",
  },
  buttonText: {
    color: colors.white,
    fontWeight: "bold",
    fontSize: 16,
  },
});
