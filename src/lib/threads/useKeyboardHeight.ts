// @layer view
import { useEffect, useState } from 'react';
import { Keyboard, Platform } from 'react-native';

/** How far the on-screen keyboard reaches up from the screen's foot; 0 while it is down. */
export function useKeyboardHeight(): number {
  const [height, setHeight] = useState(0);
  useEffect(() => {
    const ios = Platform.OS === 'ios';
    const shown = Keyboard.addListener(ios ? 'keyboardWillShow' : 'keyboardDidShow', (e) => setHeight(e.endCoordinates.height));
    const hidden = Keyboard.addListener(ios ? 'keyboardWillHide' : 'keyboardDidHide', () => setHeight(0));
    return () => {
      shown.remove();
      hidden.remove();
    };
  }, []);
  return height;
}

/** Nothing on a phone: the system moves the page for the keyboard (the web's `visualViewport` shift, `useKeyboardHeight.web.ts`). */
export function useViewportTop(): number {
  return 0;
}

/** Nothing on a phone: the keyboard has no floating row over the app (`useKeyboardHeight.web.ts`). */
export function useAccessoryRoom(_keyboard: number): number {
  return 0;
}
