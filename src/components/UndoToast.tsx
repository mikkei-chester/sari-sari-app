import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";

import Toast from "@/components/Toast";
import { sarryAlert } from "@/dialog";
import { onUndo, UndoRequest } from "@/undo";

// Shows the "Deleted: Coke · UNDO" toast from showUndo() (src/undo.ts), on
// top of any screen. Deleting more while it shows gathers them:
// "Deleted 3 items · UNDO" puts all 3 back.
export default function UndoToast() {
  const { t } = useTranslation();
  // Everything deleted while the toast is showing (oldest first)
  const [requests, setRequests] = useState<UndoRequest[]>([]);

  useEffect(() => {
    return onUndo((next) => setRequests((current) => [...current, next]));
  }, []);

  async function handleUndo() {
    const toUndo = requests;
    setRequests([]); // hide first, so UNDO can't be tapped twice
    // Newest first, the opposite order they were deleted in
    for (let i = toUndo.length - 1; i >= 0; i--) {
      try {
        await toUndo[i].undo();
      } catch (error) {
        sarryAlert(t("undo.couldnt"), String(error));
      }
    }
  }

  let message: string | null = null;
  if (requests.length === 1) {
    message = requests[0].message;
  } else if (requests.length > 1) {
    message = t("undo.many", { count: requests.length });
  }

  return (
    <Toast
      message={message}
      onHide={() => setRequests([])}
      action={{ label: t("undo.button"), onPress: handleUndo }}
    />
  );
}
