import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { RefreshControl, StyleSheet, Text, View } from "react-native";
import Animated, {
  FadeIn,
  FadeOut,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
} from "react-native-reanimated";

import Mascot from "@/components/Mascot";
import { fonts } from "@/theme";
import { Theme, useStyles, useTheme } from "@/useTheme";

// Pull a list down to reload it, while Sarry sweeps at the top.
//   const pull = usePullRefresh(loadAll);
//   <FlatList refreshControl={pull.control} ListHeaderComponent={<><SarrySweeping visible={pull.refreshing} />...</>} />
export function usePullRefresh(load: () => Promise<void>) {
  const { colors } = useTheme();
  const [refreshing, setRefreshing] = useState(false);

  async function onRefresh() {
    setRefreshing(true);
    const started = Date.now();
    await load();
    // At least 0.8 s, so you SEE it happen (a fast phone reloads instantly).
    // new Promise + setTimeout = "wait this long" (see Promise around a callback)
    const left = 800 - (Date.now() - started);
    if (left > 0) {
      await new Promise((resolve) => setTimeout(resolve, left));
    }
    setRefreshing(false);
  }

  // The phone's own pull-down spinner, in Sarry's green
  const control = (
    <RefreshControl
      refreshing={refreshing}
      onRefresh={onRefresh}
      colors={[colors.green]}
      tintColor={colors.green}
      progressBackgroundColor={colors.card}
    />
  );

  return { refreshing: refreshing, control: control };
}

// Sarry sweeping + "Tidying up…", shown at the top of the list while it reloads.
// Nothing when Settings → Sarry's tips and reactions is off (the spinner stays).
export function SarrySweeping(props: { visible: boolean }) {
  const { sarryOn } = useTheme();
  const styles = useStyles(makeStyles);
  const { t } = useTranslation();
  // She rocks left and right like she's sweeping
  const tilt = useSharedValue(0);

  useEffect(() => {
    if (props.visible) {
      tilt.value = withRepeat(
        withSequence(withTiming(-8, { duration: 220 }), withTiming(8, { duration: 220 })),
        -1, // -1 = forever (until she's hidden)
        true
      );
    } else {
      tilt.value = 0;
    }
  }, [props.visible]);

  const sweepStyle = useAnimatedStyle(() => ({
    transform: [{ rotate: `${tilt.value}deg` }],
  }));

  if (!props.visible || !sarryOn) {
    return null;
  }

  return (
    <Animated.View entering={FadeIn.duration(180)} exiting={FadeOut.duration(180)} style={styles.row}>
      <Animated.View style={sweepStyle}>
        <Mascot pose="busy" size={52} />
      </Animated.View>
      <Text style={styles.text}>{t("refresh.tidying")}</Text>
    </Animated.View>
  );
}

function makeStyles({ colors, font }: Theme) {
  return StyleSheet.create({
    row: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "center",
      gap: 8,
      paddingVertical: 4,
    },
    text: {
      fontSize: font(14),
      fontFamily: fonts.label,
      color: colors.textSoft,
    },
  });
}
