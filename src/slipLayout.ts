// Where everything goes on the sale slip picture. Only numbers and words here
// (no React), so it can be checked on a computer. src/components/useShareSale.tsx
// draws what this returns.
//
// An SVG drawing doesn't wrap long text or push things down by itself, so we
// do it here: split long names into lines, and keep `y` = how far down the
// slip we are.

export type SlipContent = {
  storeName: string;
  title: string; // "Sarry · Sales record"
  time: string;
  items: { name: string; amount: string }[]; // "2 × Coke Mismo", "₱40.00"
  totalLabel: string;
  total: string;
  payments: { label: string; value: string }[]; // Paid by, Cash, Change
  stamp: string; // "BAYAD" or "UTANG"
  utang: boolean;
  thanks: string;
  number: string;
  disclaimer: string;
};

// Names of colors and fonts, not the values: the drawing looks them up in theme.ts
export type SlipColor = "text" | "textSoft" | "textMuted" | "green" | "purple";
export type SlipFont = "body" | "bodySemibold" | "label" | "money";

// One thing to draw. `kind` tells which of the three it is.
export type SlipPart =
  | {
      kind: "text";
      x: number;
      y: number; // the bottom of the letters (the "baseline")
      text: string;
      size: number;
      font: SlipFont;
      color: SlipColor;
      anchor: "start" | "middle" | "end"; // is x the left edge, the middle or the right edge?
    }
  | { kind: "dash"; y: number } // a dashed line across the paper
  | { kind: "stamp"; y: number; text: string; color: SlipColor }; // y = its middle

export type Slip = {
  width: number;
  height: number;
  paperBottom: number; // where the torn edge starts
  parts: SlipPart[];
};

export const SLIP_WIDTH = 320;
export const PAPER_MARGIN = 16; // the green around the paper
export const TOOTH = 10; // how deep the torn edge's zig-zag is
const LEFT = 32; // where text starts
const RIGHT = SLIP_WIDTH - 32; // where amounts end
const CONTENT = RIGHT - LEFT;
const CENTER = SLIP_WIDTH / 2;

// About how wide one letter is, as a part of the text size. We can't ask the
// phone, so we guess a little WIDE: a line that wraps early looks fine, a line
// that runs into the price does not.
function charWidth(letter: string): number {
  if (" .,:;'!|ijlI".includes(letter)) {
    return 0.32;
  }
  if ("frt()-/".includes(letter)) {
    return 0.45;
  }
  if ("MWmw@%".includes(letter)) {
    return 0.98;
  }
  if (letter >= "A" && letter <= "Z") {
    return 0.76;
  }
  if ("0123456789₱".includes(letter)) {
    return 0.66;
  }
  return 0.6; // the other small letters
}

export function textWidth(text: string, size: number): number {
  let width = 0;
  for (const letter of text) {
    width = width + charWidth(letter) * size;
  }
  return width;
}

// "Lucky Me Pancit Canton Extra Hot" → ["Lucky Me Pancit", "Canton Extra Hot"]
export function wrapText(text: string, maxWidth: number, size: number): string[] {
  const lines: string[] = [];
  let line = "";
  // /\s+/ = split wherever there are spaces or new lines
  for (let word of text.trim().split(/\s+/)) {
    const longer = line === "" ? word : line + " " + word;
    if (textWidth(longer, size) <= maxWidth) {
      line = longer;
      continue;
    }
    if (line !== "") {
      lines.push(line);
    }
    // A single word too long for a whole line (no spaces): cut it in pieces
    while (textWidth(word, size) > maxWidth && word.length > 1) {
      let cut = word.length - 1;
      while (cut > 1 && textWidth(word.slice(0, cut), size) > maxWidth) {
        cut = cut - 1;
      }
      lines.push(word.slice(0, cut));
      word = word.slice(cut);
    }
    line = word;
  }
  if (line !== "") {
    lines.push(line);
  }
  return lines;
}

export function layoutSlip(content: SlipContent): Slip {
  const parts: SlipPart[] = [];
  let y = 48;

  // Adds one text to the drawing
  function write(
    text: string,
    x: number,
    size: number,
    font: SlipFont,
    color: SlipColor,
    anchor: "start" | "middle" | "end"
  ) {
    parts.push({ kind: "text", x: x, y: y, text: text, size: size, font: font, color: color, anchor: anchor });
  }

  // Centered text, on as many lines as it needs. y ends on the last line.
  function writeCentered(text: string, size: number, font: SlipFont, color: SlipColor) {
    wrapText(text, CONTENT, size).forEach((line, index) => {
      if (index > 0) {
        y = y + size + 4;
      }
      write(line, CENTER, size, font, color, "middle");
    });
  }

  // "Paid by ........ Cash": label on the left, value on the right
  function writePair(label: string, value: string) {
    write(label, LEFT, 12, "body", "textSoft", "start");
    const room = CONTENT - textWidth(label, 12) - 10;
    if (textWidth(value, 12) <= room) {
      write(value, RIGHT, 12, "body", "textSoft", "end");
      return;
    }
    // Too long to share the line ("On Maria Clara's utang"): go under the label
    for (const line of wrapText(value, CONTENT, 12)) {
      y = y + 16;
      write(line, RIGHT, 12, "body", "textSoft", "end");
    }
  }

  writeCentered(content.storeName, 18, "money", "text");
  y = y + 19;
  writeCentered(content.title, 11, "body", "textSoft");
  y = y + 16;
  writeCentered(content.time, 11, "body", "textMuted");
  y = y + 15;
  parts.push({ kind: "dash", y: y });
  y = y + 23;

  // The names get the space left of the widest amount
  let amountWidth = 0;
  for (const item of content.items) {
    amountWidth = Math.max(amountWidth, textWidth(item.amount, 12.5));
  }
  const nameWidth = CONTENT - amountWidth - 8;
  const indent = 14; // a name's second line starts a bit to the right

  content.items.forEach((item, index) => {
    if (index > 0) {
      y = y + 25;
    }
    write(item.amount, RIGHT, 12.5, "body", "text", "end");
    wrapText(item.name, nameWidth - indent, 12.5).forEach((line, lineNumber) => {
      if (lineNumber > 0) {
        y = y + 17;
      }
      write(line, lineNumber === 0 ? LEFT : LEFT + indent, 12.5, "body", "text", "start");
    });
  });

  y = y + 17;
  parts.push({ kind: "dash", y: y });
  y = y + 36;
  write(content.totalLabel, LEFT, 14, "label", "text", "start");
  write(content.total, RIGHT, 28, "money", "green", "end");

  y = y + 9;
  for (const payment of content.payments) {
    y = y + 19;
    writePair(payment.label, payment.value);
  }

  y = y + 42;
  parts.push({ kind: "stamp", y: y, text: content.stamp, color: content.utang ? "purple" : "green" });

  y = y + 47;
  writeCentered(content.thanks, 13, "label", "text");
  y = y + 24;
  writeCentered(content.number, 11, "body", "textSoft");
  y = y + 21;
  writeCentered(content.disclaimer, 11, "body", "textSoft");

  const paperBottom = y + 14;
  return {
    width: SLIP_WIDTH,
    height: paperBottom + TOOTH + 8,
    paperBottom: paperBottom,
    parts: parts,
  };
}

// The paper's outline for the SVG <Path>: across the top, down the right side,
// then back to the left in a zig-zag (the torn edge)
export function paperPath(paperBottom: number): string {
  const left = PAPER_MARGIN;
  const right = SLIP_WIDTH - PAPER_MARGIN;
  const teeth = 12;
  const step = (right - left) / teeth;
  // M = move there, L = line to there, Z = close the shape
  let path = `M${left} ${PAPER_MARGIN} L${right} ${PAPER_MARGIN} L${right} ${paperBottom}`;
  for (let tooth = 0; tooth < teeth; tooth++) {
    const x = right - tooth * step;
    path = path + ` L${x - step / 2} ${paperBottom + TOOTH} L${x - step} ${paperBottom}`;
  }
  return path + " Z";
}
