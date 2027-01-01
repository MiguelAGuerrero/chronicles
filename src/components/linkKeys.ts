import { Platform } from 'react-native';

/**
 * tend explore T91: react-native-web leaves Enter on a `role="link"` to the browser's own link (an `<a>`), and a Pressable is a
 * `div`, so Enter did nothing; on the web the link opens on Enter itself, as a link does.
 */
export function linkKeys(onOpen: () => void): object {
  if (Platform.OS !== 'web') return {};
  return {
    onKeyDown: (e: { key?: string; nativeEvent?: { key?: string }; preventDefault?: () => void }) => {
      if ((e.key ?? e.nativeEvent?.key) !== 'Enter') return;
      e.preventDefault?.();
      onOpen();
    },
  };
}
