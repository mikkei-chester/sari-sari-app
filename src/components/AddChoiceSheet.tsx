import { Href, router } from "expo-router";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";

import ListRow from "@/components/ListRow";
import SarryIcon from "@/components/SarryIcon";
import Sheet from "@/components/Sheet";
import { useTheme } from "@/useTheme";

// "Add item" on Home asks first: how do you want to add it?
// Home opens it through `openRef` (the same trick as the All tools sheet), so
// opening it redraws only this sheet, not the whole Home screen.
type AddChoiceSheetProps = {
  openRef: { current: (() => void) | null };
};

export default function AddChoiceSheet(props: AddChoiceSheetProps) {
  const { t } = useTranslation();
  const { font } = useTheme();
  const [open, setOpen] = useState(false);

  useEffect(() => {
    props.openRef.current = () => setOpen(true);
  }, []);

  // Close the sheet, then open the chosen screen
  function go(screen: Href) {
    setOpen(false);
    router.push(screen);
  }

  return (
    <Sheet visible={open} title={t("addChoice.title")} onClose={() => setOpen(false)}>
      <ListRow
        leading={<SarryIcon name="scan" size={font(36)} />}
        title={t("addChoice.scan")}
        subtitle={t("addChoice.scanSub")}
        onPress={() => go("/add")}
      />
      <ListRow
        leading={<SarryIcon name="type-item" size={font(36)} />}
        title={t("addChoice.type")}
        subtitle={t("addChoice.typeSub")}
        onPress={() => go({ pathname: "/add", params: { typeIt: "1" } })}
      />
      <ListRow
        leading={<SarryIcon name="essentials" size={font(36)} />}
        title={t("addChoice.common")}
        subtitle={t("addChoice.commonSub")}
        onPress={() => go("/essentials")}
        last
      />
    </Sheet>
  );
}
