import React from "react";
import { TextInput as NativeTextInput } from "react-native";
import { useTheme } from "../Theme/ThemeProvider";
import { translateText } from "../i18n/translations";

export default function LocalizedTextInput({ placeholder, accessibilityLabel, style, ...props }) {
  const { language } = useTheme();
  const rtl = language === "Urdu";
  const isLtrValue = props.secureTextEntry || ["email-address", "phone-pad", "number-pad", "numeric", "decimal-pad"].includes(props.keyboardType);
  const directionStyle = rtl
    ? { writingDirection: isLtrValue ? "ltr" : "rtl", textAlign: isLtrValue ? "left" : "right" }
    : null;
  return (
    <NativeTextInput
      {...props}
      placeholder={translateText(language, placeholder)}
      accessibilityLabel={translateText(language, accessibilityLabel)}
      style={directionStyle ? [style, directionStyle] : style}
    />
  );
}
