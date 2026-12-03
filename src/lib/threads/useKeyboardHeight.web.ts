// @layer view
import { useEffect, useState } from 'react';
import { accessoryRoom, floatsAccessory, keyboardLift, viewportTop } from '../journal/keyboard';

/**
 * How far the on-screen keyboard reaches up from the page's foot; 0 while it is down. react-native-web's `Keyboard`
 * reports nothing, so this reads `visualViewport` (a web exception, `docs/ARCHITECTURE.md`): what the visual viewport
 * leaves uncovered at the bottom of the layout viewport, which `#root` is pinned to.
 */
export function useKeyboardHeight(): number {
  const [height, setHeight] = useState(0);
  useEffect(() => {
    const vv = typeof window !== 'undefined' ? window.visualViewport : null;
    if (!vv) return;
    // Nothing while the page is pinch-zoomed: a zoom shrinks the visual viewport too (chronicle journal JN19).
    const read = () => setHeight(keyboardLift(window.innerHeight, vv.height, vv.offsetTop, vv.scale));
    vv.addEventListener('resize', read);
    vv.addEventListener('scroll', read);
    // A page that mounts with the keyboard already up hears no event: read once, a frame on (never setState in the effect body).
    const frame = requestAnimationFrame(read);
    return () => {
      cancelAnimationFrame(frame);
      vv.removeEventListener('resize', read);
      vv.removeEventListener('scroll', read);
    };
  }, []);
  return height;
}

/**
 * How far down the layout viewport the visible part begins (fix notes-expand-keyboard): iOS scrolls the layout viewport
 * when the keyboard opens, so a page pinned to its top is drawn that far above the screen. A page that shifts by this
 * and lifts by `useKeyboardHeight` fills exactly what shows.
 */
export function useViewportTop(): number {
  const [top, setTop] = useState(0);
  useEffect(() => {
    const vv = typeof window !== 'undefined' ? window.visualViewport : null;
    if (!vv) return;
    const read = () => setTop(viewportTop(vv.offsetTop, vv.scale));
    vv.addEventListener('resize', read);
    vv.addEventListener('scroll', read);
    const frame = requestAnimationFrame(read);
    return () => {
      cancelAnimationFrame(frame);
      vv.removeEventListener('resize', read);
      vv.removeEventListener('scroll', read);
    };
  }, []);
  return top;
}

/**
 * The room a bar keeps under its controls for the keyboard's own floating row (fix keyboard-accessory): an iPhone's
 * browser draws it over the page's foot, and `visualViewport` does not count it. Asked once, as the bar opens.
 */
export function useAccessoryRoom(keyboard: number): number {
  const [floating] = useState(
    () => typeof navigator !== 'undefined' && typeof CSS !== 'undefined'
      && floatsAccessory({ ua: navigator.userAgent, touchPoints: navigator.maxTouchPoints, supports: (q) => CSS.supports(q) }),
  );
  return accessoryRoom({ keyboard, floating });
}
