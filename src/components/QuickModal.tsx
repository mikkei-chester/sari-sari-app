import { ReactNode } from "react";
import { Modal, ModalProps } from "react-native";

import { useQuickClose } from "@/useQuickClose";

// A Modal whose Close goes away at once, even when it sits inside a big screen.
//
// Why a wrapper and not just useQuickClose in the screen? The hook keeps a
// "closing" state. If that state lived in Home or Sell, tapping Close would
// redraw the whole screen first, which is the slowness we are removing. Here
// the state lives in this small component, so only the popup redraws.
//
// The popup's content is a function that receives `close`. Use that for every
// Close / Cancel / Done button inside:
//   <QuickModal visible={open} onClose={() => setOpen(false)}>
//     {(close) => <Button title="Close" onPress={close} />}
//   </QuickModal>
//
// "children is a function" = instead of passing the content, you pass a
// recipe that makes the content once QuickModal can hand it `close`.
type QuickModalProps = Omit<ModalProps, "visible" | "onRequestClose" | "children"> & {
  visible: boolean;
  onClose: () => void;
  children: (close: () => void) => ReactNode;
};

export default function QuickModal(props: QuickModalProps) {
  const { visible, onClose, children, ...modalProps } = props;
  const { shown, close } = useQuickClose(visible, onClose);

  return (
    <Modal {...modalProps} visible={shown} onRequestClose={close}>
      {children(close)}
    </Modal>
  );
}
