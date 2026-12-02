import { router, useFocusEffect } from 'expo-router';
import { useCallback } from 'react';

export { ScreenError as ErrorBoundary } from '../components/ScreenError';

/**
 * An address that is no page of the app (`/wispr/return`, `/callback?status=ok`, `/index.html`) opens Chronicle at `/`,
 * quietly: no words, no new screen, no black page (decision 0282, which extends 0112's stale link to every address;
 * specs/own-ground OG1). Without this route Expo Router draws its own "Unmatched Route", black in light mode too. Like
 * `chronicle.tsx` it goes back down to the tabs beneath: a `<Redirect>` (a replace) would stack a second set of tabs.
 * The layout hides its header; the stack's own colour is the app's, so the frame before the redirect is never black.
 */
export default function NotFound() {
  useFocusEffect(
    useCallback(() => {
      router.dismissTo('/');
    }, []),
  );
  return null;
}
