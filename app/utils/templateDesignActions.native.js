import { Alert, Share } from "react-native";
import { File, Paths } from "expo-file-system";
import { Asset, requestPermissionsAsync } from "expo-media-library";
import * as Sharing from "expo-sharing";

const makeFileName = (title, uri) => {
  const extension = uri?.match(/\.(png|jpe?g|webp)(?:[?#]|$)/i)?.[1]?.toLowerCase() || "jpg";
  const safeTitle = String(title || "design").trim().replace(/[^a-z0-9]+/gi, "-").replace(/^-|-$/g, "").toLowerCase() || "design";
  return `${safeTitle}-${Date.now()}.${extension}`;
};

const downloadToCache = (url, title) =>
  File.downloadFileAsync(url, new File(Paths.cache, makeFileName(title, url)));

export const downloadDesignImage = async (url, title) => {
  const file = await downloadToCache(url, title);
  if (await Sharing.isAvailableAsync()) {
    await Sharing.shareAsync(file.uri, { dialogTitle: `Download ${title}` });
    return;
  }
  Alert.alert("Design downloaded", "The image was downloaded to the app's temporary files.");
};

export const saveDesignImage = async (url, title) => {
  const permission = await requestPermissionsAsync(true, ["photo"]);
  if (permission.status !== "granted") {
    Alert.alert("Photo access needed", "Allow photo access to save this design to your gallery.");
    return;
  }
  const file = await downloadToCache(url, title);
  await Asset.create(file.uri);
  Alert.alert("Design saved", "The design has been saved to your photo library.");
};

export const shareDesignLink = async (url, title, designType) => {
  await Share.share({
    title,
    message: `${title} — ${designType}\n${url}`,
    url,
  });
};
