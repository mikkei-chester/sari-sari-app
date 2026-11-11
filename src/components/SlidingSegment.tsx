import { useEffect, useState } from "react";
import { LayoutChangeEvent, Pressable, StyleSheet, Text, View } from "react-native";
import Animated, { Easing, useAnimatedStyle, useSharedValue, withTiming } from "react-native-reanimated";

import { fonts } from "@/theme";
import { useTheme } from "@/useTheme";

// A row of choices where the "on" pill SLIDES to the one you tap (200 ms,
// no bounce), so you see where you moved. Report (Today / 7 days / 30 days)
// and GCash & load (Cash-in / Cash-out / Load) use it.
//   <SlidingSegment options={[{ value: 1, label: "Today" }, ...]} value={days} onChange={setDays} />
// `T` is a "type parameter": the type of the values (numbers on Report, text
// on GCash), so onChange gives back the same type you put in.
type Option<T> = { value: T; label: string };

type SlidingSegmentProps<T> = {
  options: Option<T>[];
  value: T;
  onChange: (value: T) => void;
  // The look: the pill's color, the words' colors (off / on), how round
  thumbColor: string;
  textColor: string;
  textOnColor: string;
  radius: number;
  padding?: number; // space between the row's edge and the pill (default 3)
  minHeight?: number; // default 36
};

export default function SlidingSegment<T>(props: SlidingSegmentProps<T>) {
  const { font } = useTheme();
  const padding = props.padding ?? 3;
  // The row's width, measured once it's drawn (onLayout); each choice gets an equal share
  const [rowWidth, setRowWidth] = useState(0);
  const itemWidth = rowWidth > 0 ? (rowWidth - padding * 2) / props.options.length : 0;
  const index = Math.max(
    0,
    props.options.findIndex((option) => option.value === props.value)
  );

  // Where the pill is (px from the left). withTiming slides it there.
  const x = useSharedValue(0);
  useEffect(() => {
    x.value = withTiming(index * itemWidth, { duration: 200, easing: Easing.out(Easing.cubic) });
  }, [index, itemWidth]);
  const thumbStyle = useAnimatedStyle(() => ({ transform: [{ translateX: x.value }] }));

  function measure(event: LayoutChangeEvent) {
    const width = event.nativeEvent.layout.width;
    if (width !== rowWidth) {
      // The first measure puts the pill in place at once (no slide in from 0)
      x.value = index * ((width - padding * 2) / props.options.length);
      setRowWidth(width);
    }
  }

  return (
    <View style={[styles.row, { padding: padding, borderRadius: props.radius }]} onLayout={measure}>
      {/* The pill that slides (under the words) */}
      {itemWidth > 0 ? (
        <Animated.View
          style={[
            styles.thumb,
            {
              top: padding,
              bottom: padding,
              left: padding,
              width: itemWidth,
              borderRadius: props.radius,
              backgroundColor: props.thumbColor,
            },
            thumbStyle,
          ]}
        />
      ) : null}
      {props.options.map((option) => {
        const on = option.value === props.value;
        return (
          <Pressable
            key={String(option.value)}
            style={[styles.item, { minHeight: props.minHeight ?? 36 }]}
            onPress={() => props.onChange(option.value)}
            accessibilityRole="button"
            accessibilityState={{ selected: on }}
          >
            <Text style={[styles.text, { fontSize: font(13), color: on ? props.textOnColor : props.textColor }]}>
              {option.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flex: 1,
    flexDirection: "row",
  },
  thumb: {
    position: "absolute",
  },
  item: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  text: {
    fontFamily: fonts.label,
  },
});
