// Which tools sit on Home (the rest are in All tools). The owner's choice is
// kept in the setting "home_tools" as ids in order: "restock,expenses,...".
// No setting = Sarry's own order.

// How many tools Home shows (the 6th tile is "All tools")
export const HOME_TILES = 5;

// "a,b,c" → ["a", "b", "c"]. Never chosen = an empty list.
export function readHomeTools(saved: string | null): string[] {
  if (saved === null || saved === "") {
    return [];
  }
  return saved.split(",");
}

// The tools for Home: the chosen ones in their order, then Sarry's own until
// there are 5. Filling up matters when a chosen tool can't show now (Simple
// mode hides the money tools) or was taken out of a later version.
//
// <T extends { id: string }> = "works for any kind of tool that has an id",
// and gives back that same kind.
export function pickHomeTools<T extends { id: string }>(tools: T[], chosen: string[]): T[] {
  const result: T[] = [];
  for (const id of chosen) {
    const tool = tools.find((one) => one.id === id);
    if (tool !== undefined && !result.includes(tool)) {
      result.push(tool);
    }
  }
  for (const tool of tools) {
    if (!result.includes(tool)) {
      result.push(tool);
    }
  }
  return result.slice(0, HOME_TILES);
}
