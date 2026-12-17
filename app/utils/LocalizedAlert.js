import { Alert as NativeAlert, Platform } from "react-native";
import { getCurrentLanguage, translateText } from "../i18n/translations";

const localizeButton = (button) => ({
  ...button,
  text: translateText(getCurrentLanguage(), button?.text),
});

const LocalizedAlert = {
  alert(title, message, buttons, options) {
    const translatedTitle = translateText(getCurrentLanguage(), title);
    const translatedMessage = translateText(getCurrentLanguage(), message);
    const translatedButtons = Array.isArray(buttons) ? buttons.map(localizeButton) : buttons;
    if (Platform.OS === "web" && typeof window !== "undefined" && !translatedButtons?.length) {
      window.alert([translatedTitle, translatedMessage].filter(Boolean).join("\n\n"));
      return;
    }
    NativeAlert.alert(
      translatedTitle,
      translatedMessage,
      translatedButtons,
      options
    );
  },
  prompt(title, message, buttons, type, defaultValue, keyboardType) {
    NativeAlert.prompt(
      translateText(getCurrentLanguage(), title),
      translateText(getCurrentLanguage(), message),
      Array.isArray(buttons) ? buttons.map(localizeButton) : buttons,
      type,
      defaultValue,
      keyboardType
    );
  },
};

export default LocalizedAlert;
