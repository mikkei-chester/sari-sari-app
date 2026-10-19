---
confidence: 1
topic: react-native
---
# SectionList

## In my own words (one or two sentences)
Like a FlatList, but the items are in groups (sections), each with its own header. The data is a list of `{ title, data: [...] }`.

## Smallest example
```tsx
const sections = [
  { title: "Drinks", data: ["Coke Mismo", "C2"] },
  { title: "Snacks", data: ["Piattos"] },
];

<SectionList
  sections={sections}
  keyExtractor={(item) => item}
  renderSectionHeader={({ section }) => <Text>{section.title}</Text>}
  renderItem={({ item }) => <Text>{item}</Text>}
/>
```

## Where I used it in the app
- `src/app/essentials.tsx`: the starter product list grouped by category

## Gotchas
- `stickySectionHeadersEnabled={false}` = headers scroll away (on iPhone they stick by default).
- Build the sections with a loop + `.find()` to get the group, then `push` into its `data`.
