import React from 'react';
import { Text as NativeText } from 'react-native';
import { useTheme } from '../Theme/ThemeProvider';

/** Keeps each screen's existing light colors and uses the shared text color in dark mode. */
export default function ThemedText({ style, ...props }) {
  const { darkMode, theme } = useTheme();

  return (
    <NativeText
      {...props}
      style={darkMode ? [style, { color: theme.text }] : style}
    />
  );
}
