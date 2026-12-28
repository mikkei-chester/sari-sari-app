import { ReactElement } from "react";
import { useTranslation } from "react-i18next";
import { FlatList, Image, StyleSheet, Text, View } from "react-native";

import { categoryIcon } from "@/categoryIcon";
import PressableScale from "@/components/PressableScale";
import SarryIcon from "@/components/SarryIcon";
import SideDots from "@/components/SideDots";
import { Product } from "@/db";
import { photoUri } from "@/photos";
import { fonts, radius } from "@/theme";
import { DOTS_FULL } from "@/trainSnap";
import { Theme, useStyles, useTheme } from "@/useTheme";

// What the shelf needs to know about one item
export type ShelfItem = {
  id: number;
  product: Product;
  photos: number; // Snap photos it has
  dots: number; // sides Snap got right
};

type SnapShelfProps = {
  items: ShelfItem[];
  header: ReactElement; // shown above the shelf, scrolls with it
  emptyText: string; // shown when there are no items (a search found nothing)
  onTrain: (id: number) => void; // tap
  onOpen: (id: number) => void; // hold
};

const COLUMNS = 3;

// Train Snap's showcase: the store's own items on a wooden shelf, the trained
// ones first. Items Snap has never seen are faded. It only shows pictures
// (the Snap model isn't used here), and FlatList draws only the rows near the
// screen, so a long shelf stays quick.
export default function SnapShelf(props: SnapShelfProps) {
  const { colors, font } = useTheme();
  const styles = useStyles(makeStyles);
  const { t } = useTranslation();

  // Most dots first, then by name ([...items] = a copy: sort changes the list itself)
  const cells: (ShelfItem | null)[] = [...props.items].sort((a, b) => {
    if (a.dots !== b.dots) {
      return b.dots - a.dots;
    }
    return a.product.name.localeCompare(b.product.name);
  });
  // Empty places (null) fill the last row, so its items keep the same width
  while (cells.length % COLUMNS !== 0) {
    cells.push(null);
  }

  function levelOf(item: ShelfItem): string {
    if (item.dots >= DOTS_FULL) {
      return t("trainSnap.levelTrained");
    }
    return item.dots > 0 || item.photos > 0 ? t("trainSnap.levelLearning") : t("trainSnap.levelNew");
  }

  return (
    <FlatList
      style={styles.list}
      contentContainerStyle={styles.content}
      data={cells}
      numColumns={COLUMNS}
      keyExtractor={(item, index) => (item !== null ? String(item.id) : "empty" + index)}
      initialNumToRender={15}
      ListHeaderComponent={props.header}
      ListEmptyComponent={<Text style={styles.empty}>{props.emptyText}</Text>}
      keyboardShouldPersistTaps="handled" // one tap picks an item, even while typing
      columnWrapperStyle={styles.board}
      renderItem={({ item }) => {
        if (item === null) {
          return <View style={styles.cell} />;
        }
        const isNew = item.dots === 0 && item.photos === 0;
        return (
          <View style={styles.cell}>
            <PressableScale
              style={styles.item}
              onPress={() => props.onTrain(item.id)}
              onLongPress={() => props.onOpen(item.id)}
              accessibilityLabel={`${item.product.name}, ${levelOf(item)}`}
            >
              {item.product.photo !== null ? (
                <Image
                  source={{ uri: photoUri(item.product.photo) }}
                  style={[styles.picture, isNew ? styles.faded : null]}
                />
              ) : (
                <View style={[styles.picture, styles.iconTile, isNew ? styles.faded : null]}>
                  <SarryIcon name={categoryIcon(item.product.category)} size={font(36)} />
                </View>
              )}
              <Text style={styles.name} numberOfLines={1}>
                {item.product.name}
              </Text>
              <SideDots dots={item.dots} size={10} color={colors.white} />
            </PressableScale>
          </View>
        );
      }}
    />
  );
}

function makeStyles({ colors, font }: Theme) {
  return StyleSheet.create({
    list: {
      flex: 1,
    },
    content: {
      padding: 16,
    },
    // One row of the shelf
    board: {
      marginBottom: 8,
      backgroundColor: colors.wood,
      borderRadius: radius.medium,
      borderBottomWidth: 8, // the plank the items stand on
      borderBottomColor: colors.woodDark,
    },
    cell: {
      flex: 1,
    },
    item: {
      alignItems: "center",
      gap: 4,
      paddingHorizontal: 6,
      paddingTop: 12,
      paddingBottom: 8,
    },
    picture: {
      width: 72,
      height: 72,
      borderRadius: radius.small,
      backgroundColor: colors.greyBg,
    },
    iconTile: {
      alignItems: "center",
      justifyContent: "center",
      backgroundColor: colors.yellowBg,
    },
    empty: {
      marginTop: 16,
      textAlign: "center",
      fontSize: font(15),
      fontFamily: fonts.body,
      color: colors.textSoft,
    },
    faded: {
      opacity: 0.45,
    },
    name: {
      maxWidth: "100%",
      fontSize: font(13),
      fontFamily: fonts.bodySemibold,
      color: colors.white,
    },
  });
}
