// QR Ph: the standard text inside every GCash / Maya / bank QR in the Philippines.
//
// The text is a chain of small pieces. Each piece is:
//   2 digits ID  +  2 digits LENGTH  +  the VALUE (that many characters)
// Example: "5303608" = ID "53" (currency), length "03", value "608" (pesos).
//
// Important IDs:
//   "00" format version (always "01", and always first)
//   "01" "11" = static QR (the customer types the amount)
//        "12" = dynamic QR (the amount is already in the code)
//   "54" the amount, e.g. "87.50"
//   "63" a checksum of everything before it (always last). If one character
//        changes, the checksum no longer matches and the wallet app refuses the QR.
//
// So to put an amount in my QR: add piece "54", switch "01" to "12", and
// calculate a new checksum.

// One piece of the chain
type QrPiece = {
  id: string;
  value: string;
};

// What readQrPh gives back. The `|` makes a "union type": the result is
// EITHER the first shape OR the second. Checking `result.ok` tells
// TypeScript which one it is, so `result.pieces` only exists when ok is true.
export type QrPhResult =
  | { ok: true; pieces: QrPiece[] }
  | { ok: false; reason: string };

// Split the text into its pieces. null = the text is not built from pieces.
function splitPieces(text: string): QrPiece[] | null {
  const pieces: QrPiece[] = [];
  let position = 0;
  while (position < text.length) {
    const id = text.slice(position, position + 2);
    const length = parseInt(text.slice(position + 2, position + 4), 10);
    if (id.length < 2 || isNaN(length)) {
      return null;
    }
    const value = text.slice(position + 4, position + 4 + length);
    if (value.length !== length) {
      return null; // the text ends in the middle of a piece
    }
    pieces.push({ id, value });
    position = position + 4 + length;
  }
  return pieces;
}

// Glue pieces back into text. The length always has 2 digits ("5" → "05").
function joinPieces(pieces: QrPiece[]): string {
  let text = "";
  for (const piece of pieces) {
    const length = String(piece.value.length).padStart(2, "0");
    text = text + piece.id + length + piece.value;
  }
  return text;
}

// The checksum QR Ph uses (called CRC-16/CCITT). It turns the whole text into
// a 4-character code like "A1F3". It works on the bits (0s and 1s) of each
// character: `^` = XOR (flip the bits that differ), `<<` = shift the bits left,
// `&` = keep only some bits. You don't need to follow every step; what matters
// is that the wallet app runs the same steps and must get the same 4 characters.
function checksum(text: string): string {
  let crc = 0xffff; // the starting value the standard says to use
  // The text as bytes (numbers 0–255). Same as the letters for A–Z and 0–9,
  // but a letter like "Ñ" in a store name becomes 2 bytes, as the standard wants.
  const bytes = new TextEncoder().encode(text);
  for (let i = 0; i < bytes.length; i++) {
    crc = crc ^ (bytes[i] << 8);
    for (let bit = 0; bit < 8; bit++) {
      if ((crc & 0x8000) !== 0) {
        crc = (crc << 1) ^ 0x1021;
      } else {
        crc = crc << 1;
      }
      crc = crc & 0xffff; // keep it 16 bits long
    }
  }
  return crc.toString(16).toUpperCase().padStart(4, "0");
}

// Check that a scanned text is a real QR Ph code (and not, say, a website link).
export function readQrPh(text: string): QrPhResult {
  const trimmed = text.trim();
  const pieces = splitPieces(trimmed);
  if (pieces === null || pieces.length < 3) {
    return { ok: false, reason: "This isn't a GCash / Maya payment QR." };
  }
  if (pieces[0].id !== "00" || pieces[0].value !== "01") {
    return { ok: false, reason: "This isn't a GCash / Maya payment QR." };
  }
  const last = pieces[pieces.length - 1];
  if (last.id !== "63" || last.value.length !== 4) {
    return { ok: false, reason: "The QR has no checksum at the end." };
  }
  // The checksum covers everything up to and including "6304"
  const withoutChecksum = trimmed.slice(0, trimmed.length - 4);
  if (checksum(withoutChecksum) !== last.value.toUpperCase()) {
    return { ok: false, reason: "The QR didn't read cleanly. Try a sharper picture." };
  }
  return { ok: true, pieces };
}

// Make a new QR text with the amount inside, from my saved QR text.
// Returns null if the saved text isn't a valid QR Ph code.
export function withAmount(text: string, amount: number): string | null {
  const result = readQrPh(text);
  if (!result.ok) {
    return null;
  }

  // Copy the pieces, leaving out the old amount (if any) and the old checksum
  const pieces: QrPiece[] = [];
  for (const piece of result.pieces) {
    if (piece.id === "54" || piece.id === "63") {
      continue;
    }
    if (piece.id === "01") {
      pieces.push({ id: "01", value: "12" }); // now a dynamic QR
    } else {
      pieces.push(piece);
    }
  }
  // Some QRs leave out "01". Then add it right after "00" (the first piece).
  const hasType = pieces.some((piece) => piece.id === "01");
  if (!hasType) {
    pieces.splice(1, 0, { id: "01", value: "12" });
  }

  // Put the amount in number order: just before the first piece with a higher ID
  const amountPiece: QrPiece = { id: "54", value: amount.toFixed(2) };
  let insertAt = pieces.length;
  for (let i = 0; i < pieces.length; i++) {
    if (parseInt(pieces[i].id, 10) > 54) {
      insertAt = i;
      break;
    }
  }
  pieces.splice(insertAt, 0, amountPiece);

  // The new checksum covers the text plus "6304" (ID 63, length 04)
  const body = joinPieces(pieces) + "6304";
  return body + checksum(body);
}
