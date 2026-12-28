import { useTranslation } from "react-i18next";
import { Pressable, StyleSheet, Text, View } from "react-native";
import Animated from "react-native-reanimated";
import { popIn } from "@/motion";

import Button from "@/components/Button";
import CheckDraw from "@/components/CheckDraw";
import Mascot from "@/components/Mascot";
import Money from "@/components/Money";
import ProgressBar from "@/components/ProgressBar";
import RippleRing from "@/components/RippleRing";
import Sheet from "@/components/Sheet";
import { fonts, formatPeso } from "@/theme";
import { Theme, useStyles, useTheme } from "@/useTheme";

// Everything one "Bawas Utang" receipt shows
export type BayadInfo = {
  paymentId: number | null; // null = not known (then no Delete link)
  time: string; // e.g. "Oct 23, 2:05 PM"
  before: number; // what they owed just before this payment
  paid: number; // this payment
  after: number; // what they still owe after it
  percentPaid: number; // 0–100: of all their utang so far, how much is paid
  methodLabel: string; // "Cash" / "GCash" / "Maya"
  reference: string | null; // GCash / Maya reference number
};

type BayadReceiptProps = {
  info: BayadInfo | null; // null = closed
  customerName: string;
  onShare: (info: BayadInfo) => void;
  onDelete?: (paymentId: number) => void; // the old "tap to delete" for payments
  onClose: () => void;
};

// The receipt after a Bayad (or when a payment in the history is tapped):
// before → paid → still owes, and how much of the utang is paid now.
// Customers trust a payment more when they get this in writing.
export default function BayadReceipt(props: BayadReceiptProps) {
  const { colors } = useTheme();
  const styles = useStyles(makeStyles);
  const { t } = useTranslation();
  const info = props.info;
  const fullyPaid = info !== null && info.after < 0.005;

  return (
    <Sheet visible={info !== null} title={t("bayadReceipt.title")} onClose={props.onClose}>
      {info !== null ? (
        <View>
          <View style={styles.top}>
            {/* The ✓ pops in (Reanimated skips it when the phone asks for less motion) */}
            {fullyPaid ? (
              // All paid: Sarry celebrates (pops in)
              <Animated.View entering={popIn}>
                <Mascot pose="celebrate" size={110} />
              </Animated.View>
            ) : (
              // Bayad saved: the sheet slides up (0.25 s), then the check draws
              // itself and two purple rings (utang's color) ripple out
              <View>
                <RippleRing size={52} color={colors.purple} delayMs={260} style={styles.ripple} />
                <RippleRing size={52} color={colors.purple} delayMs={420} style={styles.ripple} />
                <Animated.View entering={popIn} style={styles.check}>
                  <CheckDraw size={36} color={colors.white} ring={false} delayMs={250} />
                </Animated.View>
              </View>
            )}
            <Text style={styles.name}>{props.customerName}</Text>
            <Text style={styles.time}>{info.time}</Text>
          </View>

          <View style={styles.line}>
            <Text style={styles.label}>{t("bayadReceipt.before")}</Text>
            <Text style={styles.value}>{formatPeso(info.before)}</Text>
          </View>
          <View style={styles.line}>
            <Text style={styles.label}>
              {t("bayadReceipt.paid")} · {info.methodLabel}
              {info.reference !== null ? ` · ${info.reference}` : ""}
            </Text>
            <Text style={[styles.value, { color: colors.green }]}>−{formatPeso(info.paid)}</Text>
          </View>

          <View style={styles.divider} />

          {fullyPaid ? (
            <Text style={styles.fullyPaid}>{t("bayadReceipt.fullyPaid")}</Text>
          ) : (
            <View style={styles.line}>
              <Text style={styles.leftLabel}>{t("bayadReceipt.stillOwes")}</Text>
              {/* Counts DOWN from what they owed to what's left */}
              <Money value={info.after} from={info.before} delayMs={250} countUp size={24} color={colors.purple} />
            </View>
          )}

          <View style={styles.progress}>
            <ProgressBar value={info.percentPaid / 100} color={colors.green} track={colors.greyBg} height={8} />
            <Text style={styles.percent}>{t("bayadReceipt.percentPaid", { percent: Math.round(info.percentPaid) })}</Text>
          </View>

          {/* Sarry isn't a BIR-registered POS: this note is a record, not an official receipt */}
          <Text style={styles.notOfficial}>{t("disclaimer.utangRecord")}</Text>

          <View style={styles.buttons}>
            <Button
              title={t("bayadReceipt.share")}
              mIcon="share"
              color="green"
              outline
              style={styles.flex1}
              onPress={() => props.onShare(info)}
            />
            <Button title={t("common.done")} color="green" style={styles.flex1} onPress={props.onClose} />
          </View>

          {props.onDelete !== undefined && info.paymentId !== null ? (
            <Pressable
              style={styles.deleteLink}
              onPress={() => {
                if (props.onDelete !== undefined && info.paymentId !== null) {
                  props.onDelete(info.paymentId);
                }
              }}
              hitSlop={8}
              accessibilityRole="button"
            >
              <Text style={styles.deleteText}>{t("bayadReceipt.delete")}</Text>
            </Pressable>
          ) : null}
        </View>
      ) : null}
    </Sheet>
  );
}

function makeStyles({ colors, font }: Theme) {
  return StyleSheet.create({
    flex1: {
      flex: 1,
    },
    top: {
      alignItems: "center",
      marginBottom: 14,
    },
    ripple: {
      position: "absolute",
      top: 0,
      left: 0,
    },
    check: {
      width: 52,
      height: 52,
      borderRadius: 26,
      backgroundColor: colors.green,
      alignItems: "center",
      justifyContent: "center",
      marginBottom: 8,
    },
    name: {
      fontSize: font(17),
      fontFamily: fonts.bodySemibold,
      color: colors.text,
    },
    time: {
      fontSize: font(13),
      fontFamily: fonts.body,
      color: colors.textMuted,
    },
    line: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      gap: 10,
      paddingVertical: 6,
    },
    label: {
      flex: 1,
      fontSize: font(14),
      fontFamily: fonts.body,
      color: colors.textSoft,
    },
    value: {
      fontSize: font(15),
      fontFamily: fonts.money,
      fontVariant: ["tabular-nums"], // equal-width digits: amounts line up
      color: colors.text,
    },
    divider: {
      height: 1,
      backgroundColor: colors.divider,
      marginVertical: 6,
    },
    leftLabel: {
      fontSize: font(15),
      fontFamily: fonts.label,
      color: colors.text,
    },
    fullyPaid: {
      textAlign: "center",
      fontSize: font(18),
      fontFamily: fonts.title,
      color: colors.green,
      paddingVertical: 6,
    },
    progress: {
      gap: 6,
      marginTop: 10,
    },
    percent: {
      fontSize: font(12),
      fontFamily: fonts.label,
      color: colors.textSoft,
      textAlign: "right",
    },
    // The small "not an official receipt" line above the buttons
    notOfficial: {
      fontSize: font(12),
      fontFamily: fonts.body,
      color: colors.textMuted,
      textAlign: "center",
      marginTop: 12,
    },
    buttons: {
      flexDirection: "row",
      gap: 8,
      marginTop: 16,
    },
    deleteLink: {
      alignSelf: "center",
      marginTop: 14,
    },
    deleteText: {
      fontSize: font(13),
      fontFamily: fonts.label,
      color: colors.red,
    },
  });
}
