import { createAudioPlayer, setAudioModeAsync } from "expo-audio";

const ALERT_SOUND = require("../../assets/sounds/custom_sound.wav");

export const playAlertSound = async () => {
  let player;
  let statusSubscription;
  try {
    await setAudioModeAsync({ playsInSilentMode: true, interruptionMode: "doNotMix" });
    player = createAudioPlayer(ALERT_SOUND);
    player.volume = 1;
    statusSubscription = player.addListener("playbackStatusUpdate", (status) => {
      if (status.didJustFinish) {
        statusSubscription?.remove();
        player?.remove();
      }
    });
    player.play();
  } catch (error) {
    statusSubscription?.remove();
    player?.remove();
    console.warn("Could not play alert sound:", error.message);
  }
};
