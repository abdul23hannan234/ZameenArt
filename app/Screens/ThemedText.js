import React from 'react';
import { Text as NativeText } from 'react-native';
import { useTheme } from '../Theme/ThemeProvider';
import { translateText } from '../i18n/translations';

/** Keeps each screen's existing light colors and uses the shared text color in dark mode. */
export default function ThemedText({ style, ...props }) {
  const { darkMode, theme, language } = useTheme();
  const rawChildren = React.Children.toArray(props.children);
  const onlyText = rawChildren.every((child) => typeof child === 'string' || typeof child === 'number');
  const children = onlyText
    ? translateText(language, rawChildren.map(String).join(''))
    : React.Children.map(props.children, (child) =>
      typeof child === 'string' ? translateText(language, child) : child
    );

  return (
    <NativeText
      {...props}
      children={children}
      writingDirection={language === 'Urdu' ? 'rtl' : 'ltr'}
      style={[
        language === 'Urdu' ? { textAlign: 'right' } : null,
        style,
        darkMode ? { color: theme.text } : null,
      ]}
    />
  );
}
