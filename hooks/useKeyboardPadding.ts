import { useEffect, useState } from 'react';
import { Keyboard, Platform } from 'react-native';

export function useKeyboardPadding(closed = 24, opened = 48) {
  const [pad, setPad] = useState(closed);

  useEffect(() => {
    const show = Keyboard.addListener(
      Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow',
      () => setPad(opened)
    );
    const hide = Keyboard.addListener(
      Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide',
      () => setPad(closed)
    );
    return () => { show.remove(); hide.remove(); };
  }, [closed, opened]);

  return pad;
}
