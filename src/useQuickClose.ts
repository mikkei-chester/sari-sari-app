import { useEffect, useState } from "react";

// Makes a popup disappear at once when Close is tapped.
// Closing normally changes the state of the screen behind it, and a big screen
// like Home then redraws before the popup goes away, so Close felt slow. Here
// the popup hides itself first (only it redraws) and the screen is told one
// frame later. requestAnimationFrame = "after the next screen refresh".
//   const { shown, close } = useQuickClose(props.visible, props.onClose);
//   <Modal visible={shown} onRequestClose={close}>
export function useQuickClose(visible: boolean, onClose: () => void) {
  const [closing, setClosing] = useState(false);

  // Opening again always starts fresh
  useEffect(() => {
    if (visible) {
      setClosing(false);
    }
  }, [visible]);

  function close() {
    setClosing(true);
    requestAnimationFrame(() => {
      onClose();
      setClosing(false); // if the screen kept it open on purpose, it comes back
    });
  }

  return { shown: visible && !closing, close: close };
}
