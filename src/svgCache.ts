import { parse } from "react-native-svg";

// Turning an icon's SVG text into drawing instructions is the slow part of
// showing it, and a long list does it again for every card that scrolls into
// view. This keeps each one, so an icon is only worked out once. There's a
// small, fixed number of icons and colors, so this list stays small.
const parsed = new Map<string, ReturnType<typeof parse>>();

export function parsedSvg(xml: string): ReturnType<typeof parse> {
  let ast = parsed.get(xml);
  if (ast === undefined) {
    ast = parse(xml);
    parsed.set(xml, ast);
  }
  return ast;
}
