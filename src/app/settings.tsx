import Ionicons from "@expo/vector-icons/Ionicons";
import { ScrollView, StyleSheet, Text, View } from "react-native";

import { IconName } from "@/components/Button";
import Card from "@/components/Card";
import Header from "@/components/Header";
import ListRow from "@/components/ListRow";
import Money from "@/components/Money";
import { TextSize } from "@/theme";
import { Theme, ThemeSetting, useStyles, useTheme } from "@/useTheme";

// The choices, as lists, so the screen can draw one row per choice
const THEME_CHOICES: { value: ThemeSetting; title: string; subtitle: string; icon: IconName }[] = [
  { value: "system", title: "System", subtitle: "Same as the phone", icon: "phone-portrait-outline" },
  { value: "light", title: "Light", subtitle: "Light background", icon: "sunny-outline" },
  { value: "dark", title: "Dark", subtitle: "Dark grey, easier on the eyes at night", icon: "moon-outline" },
];

const TEXT_SIZE_CHOICES: { value: TextSize; title: string }[] = [
  { value: "normal", title: "Normal" },
  { value: "large", title: "Large" },
  { value: "xlarge", title: "Extra large" },
];

// This file is the route "/settings": how the app looks.
// Changes show right away (useTheme() redraws every screen) and are saved.
export default function SettingsScreen() {
  const { colors, font, themeSetting, setThemeSetting, textSize, setTextSize } = useTheme();
  const styles = useStyles(makeStyles);

  // A ✓ on the chosen row
  function check(chosen: boolean) {
    return chosen ? (
      <Ionicons name="checkmark-circle" size={font(24)} color={colors.green} />
    ) : (
      <Ionicons name="ellipse-outline" size={font(24)} color={colors.border} />
    );
  }

  return (
    <ScrollView contentContainerStyle={styles.screen}>
      <Header title="Theme" />
      <Card>
        {THEME_CHOICES.map((choice, index) => (
          <ListRow
            key={choice.value}
            icon={choice.icon}
            tone="green"
            title={choice.title}
            subtitle={choice.subtitle}
            right={check(themeSetting === choice.value)}
            onPress={() => setThemeSetting(choice.value)}
            last={index === THEME_CHOICES.length - 1}
          />
        ))}
      </Card>

      <Header title="Text size" />
      <Card>
        {TEXT_SIZE_CHOICES.map((choice, index) => (
          <ListRow
            key={choice.value}
            icon="text-outline"
            tone="blue"
            title={choice.title}
            right={check(textSize === choice.value)}
            onPress={() => setTextSize(choice.value)}
            last={index === TEXT_SIZE_CHOICES.length - 1}
          />
        ))}
      </Card>

      {/* A sample, so you can see the size before leaving this screen */}
      <Header title="Preview" />
      <Card>
        <Text style={styles.sampleLabel}>Sales today</Text>
        <Money value={1250.5} size={30} color={colors.green} />
        <Text style={styles.sampleText}>Coke Mismo ×2, SkyFlakes, Lucky Me! Pancit Canton</Text>
        <View style={styles.sampleHintRow}>
          <Ionicons name="information-circle-outline" size={font(16)} color={colors.textMuted} />
          <Text style={styles.sampleHint}>
            Screens are moving to the new look one by one; some still use the old size and colors.
          </Text>
        </View>
      </Card>
    </ScrollView>
  );
}

function makeStyles({ colors, font }: Theme) {
  return StyleSheet.create({
    screen: {
      padding: 16,
      paddingBottom: 40,
    },
    sampleLabel: {
      fontSize: font(14),
      color: colors.textMuted,
    },
    sampleText: {
      fontSize: font(16),
      color: colors.text,
      marginTop: 6,
    },
    sampleHintRow: {
      flexDirection: "row",
      gap: 6,
      marginTop: 12,
    },
    sampleHint: {
      flex: 1,
      fontSize: font(13),
      color: colors.textMuted,
    },
  });
}
