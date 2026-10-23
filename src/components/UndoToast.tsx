import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";

import Toast from "@/components/Toast";
import { sarryAlert } from "@/dialog";
import { onUndo, UndoRequest } from "@/undo";

// Shows the "Deleted: Coke · UNDO" toast from showUndo() (src/undo.ts), on
// top of any screen. A new delete replaces the old toast (only the newest
// one can be undone, like in Gmail).
export default function UndoToast() {
  const { t } = useTranslation();
  const [request, setRequest] = useState<UndoRequest | null>(null);

  useEffect(() => {
    return onUndo((next) => setRequest(next));
  }, []);

  async function handleUndo() {
    if (request === null) {
      return;
    }
    const undo = request.undo;
    setRequest(null); // hide first, so UNDO can't be tapped twice
    try {
      await undo();
    } catch (error) {
      sarryAlert(t("undo.couldnt"), String(error));
    }
  }

  return (
    <Toast
      message={request !== null ? request.message : null}
      onHide={() => setRequest(null)}
      action={{ label: t("undo.button"), onPress: handleUndo }}
    />
  );
}
