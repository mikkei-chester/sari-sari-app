import { File, Paths } from "expo-file-system";
import * as Sharing from "expo-sharing";
import { useSQLiteContext } from "expo-sqlite";
import { RefObject, useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { Share, StyleSheet, View } from "react-native";
import Svg, { G, Line, Path, Rect, Text as SvgText } from "react-native-svg";

import { getSetting } from "@/db";
import { sarryAlert } from "@/dialog";
import { SaleRecord, saleRecordText, saleSlipContent } from "@/saleRecord";
import { layoutSlip, paperPath, Slip, SLIP_WIDTH } from "@/slipLayout";
import { fonts, lightColors } from "@/theme";

// Share on a sale: asks Picture or Text, then opens the phone's share menu.
//   const { shareSale, slipDrawing } = useShareSale();
//   <Button onPress={() => shareSale(record)} />
//   {slipDrawing}   ← put this inside the screen: the picture is drawn there
//
// The picture is an SVG drawing placed far off the screen (never seen), saved
// as a PNG file. Same idea as Send QR in chat (customer/[id].tsx). It always
// uses the light colors and fixed text sizes: it's for the customer's chat,
// not for the owner's screen.

type Drawing = {
  slip: Slip; // what to draw (src/slipLayout.ts)
  number: string; // "R-000012", for the file name
};

// How big the PNG may be, in pixels
const PICTURE_WIDTH = 1080;
const PICTURE_MAX_HEIGHT = 6000; // a very long slip is made narrower instead

export function useShareSale() {
  const db = useSQLiteContext();
  const { t } = useTranslation();
  const [drawing, setDrawing] = useState<Drawing | null>(null); // null = nothing to draw
  const svgRef = useRef<Svg>(null); // a "handle" on the drawing, to ask it for its picture

  function couldntShare(error: unknown) {
    console.log("Couldn't share:", error);
    sarryAlert(t("receipt.couldntShare"), String(error));
  }

  async function shareText(record: SaleRecord) {
    try {
      await Share.share({ message: saleRecordText(record) });
    } catch (error) {
      couldntShare(error);
    }
  }

  // Step 1 of a picture: read the store name, then put the drawing on screen.
  // Step 2 is the useEffect below, which runs once the drawing is there.
  async function startPicture(record: SaleRecord) {
    try {
      const storeName = await getSetting(db, "store_name");
      setDrawing({ slip: layoutSlip(saleSlipContent(record, storeName)), number: record.number });
    } catch (error) {
      couldntShare(error);
    }
  }

  // The drawing → a PNG (as base64 text). toDataURL doesn't return the picture:
  // it takes a function and calls it later, when the picture is ready. A
  // Promise turns that into something we can `await`. resolve = "here it is",
  // reject = "it failed" (here: nothing came back after 8 seconds).
  function takePicture(svg: Svg, width: number, height: number): Promise<string> {
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => reject(new Error("The picture took too long")), 8000);
      svg.toDataURL(
        (data: string) => {
          clearTimeout(timer);
          resolve(data);
        },
        { width: width, height: height }
      );
    });
  }

  // Step 2: save the PNG in the app's cache folder and open the share menu
  async function sendPicture(current: Drawing) {
    if (svgRef.current === null) {
      return; // the screen closed in the meantime
    }
    const scale = Math.min(PICTURE_WIDTH / current.slip.width, PICTURE_MAX_HEIGHT / current.slip.height);
    const base64 = await takePicture(
      svgRef.current,
      Math.round(current.slip.width * scale),
      Math.round(current.slip.height * scale)
    );
    const file = new File(Paths.cache, "sarry-sale-" + current.number + ".png");
    if (file.exists) {
      file.delete();
    }
    file.create();
    file.write(base64, { encoding: "base64" });
    await Sharing.shareAsync(file.uri, { mimeType: "image/png", dialogTitle: t("receipt.share") });
  }

  useEffect(() => {
    if (drawing === null) {
      return;
    }
    // .finally = "when it's done, whether it worked or not": remove the drawing
    sendPicture(drawing)
      .catch(couldntShare)
      .finally(() => setDrawing(null));
  }, [drawing]);

  function shareSale(record: SaleRecord) {
    if (drawing !== null) {
      return; // still busy with the last picture
    }
    sarryAlert(t("receipt.shareAsTitle"), undefined, [
      { text: t("common.cancel"), style: "cancel" },
      { text: t("receipt.shareAsText"), onPress: () => shareText(record) },
      { text: t("receipt.sharePicture"), onPress: () => startPicture(record) },
    ]);
  }

  return {
    shareSale: shareSale,
    slipDrawing: drawing !== null ? <SlipDrawing slip={drawing.slip} svgRef={svgRef} /> : null,
  };
}

// The slip itself. Its size on screen is small (saves memory); the PNG's size
// is set in sendPicture, and an SVG stays sharp at any size.
function SlipDrawing({ slip, svgRef }: { slip: Slip; svgRef: RefObject<Svg | null> }) {
  return (
    <View style={styles.offScreen} pointerEvents="none">
      <Svg ref={svgRef} width={slip.width / 2} height={slip.height / 2} viewBox={`0 0 ${slip.width} ${slip.height}`}>
        <Rect x={0} y={0} width={slip.width} height={slip.height} fill={lightColors.greenBg} />
        <Path d={paperPath(slip.paperBottom)} fill={lightColors.card} />
        {slip.parts.map((part, index) => {
          if (part.kind === "dash") {
            return (
              <Line
                key={index}
                x1={32}
                x2={SLIP_WIDTH - 32}
                y1={part.y}
                y2={part.y}
                stroke={lightColors.disabled}
                strokeWidth={1}
                strokeDasharray="4 4"
              />
            );
          }
          if (part.kind === "stamp") {
            // A tilted box with the word in it, like a rubber stamp.
            // <G> = a group: the tilt applies to both things inside.
            const center = SLIP_WIDTH / 2;
            const color = lightColors[part.color];
            return (
              <G key={index} rotation={-10} origin={`${center}, ${part.y}`}>
                <Rect x={center - 50} y={part.y - 18} width={100} height={36} rx={6} fill="none" stroke={color} strokeWidth={3} />
                <SvgText
                  x={center}
                  y={part.y + 6.5}
                  fontSize={18}
                  fontFamily={fonts.money}
                  letterSpacing={2}
                  textAnchor="middle"
                  fill={color}
                >
                  {part.text}
                </SvgText>
              </G>
            );
          }
          return (
            <SvgText
              key={index}
              x={part.x}
              y={part.y}
              fontSize={part.size}
              fontFamily={fonts[part.font]}
              textAnchor={part.anchor}
              fill={lightColors[part.color]}
            >
              {part.text}
            </SvgText>
          );
        })}
      </Svg>
    </View>
  );
}

const styles = StyleSheet.create({
  offScreen: {
    position: "absolute", // drawn off the screen, never seen
    left: -10000,
    top: 0,
  },
});
