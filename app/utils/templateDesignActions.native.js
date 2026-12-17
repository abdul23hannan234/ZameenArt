import { Share } from "react-native";
import { File, Paths } from "expo-file-system";
import * as Print from "expo-print";
import * as Sharing from "expo-sharing";
import { supabase, supabaseKey, supabaseUrl } from "../../Supabase";
import { recordTemplateAction } from "./recordTemplateAction";
import Alert from "./LocalizedAlert";

const makeFileName = (title, uri) => {
  const extension = uri?.match(/\.(png|jpe?g|webp)(?:[?#]|$)/i)?.[1]?.toLowerCase() || "jpg";
  const safeTitle = String(title || "design").trim().replace(/[^a-z0-9]+/gi, "-").replace(/^-|-$/g, "").toLowerCase() || "design";
  return `${safeTitle}-${Date.now()}.${extension}`;
};
const escapeHtml = (value) => String(value || "").replace(/[&<>"']/g, (character) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[character]);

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

export const downloadTemplateImages = async (images, title, templateId) => {
  const availableImages = (images || []).filter((image) => image?.image);
  if (!availableImages.length) return;

  const pages = availableImages.map((image) => `
    <section class="page">
      <h1>${escapeHtml(title)}</h1>
      <h2>${escapeHtml(image.type || "Design")}</h2>
      <img src="${escapeHtml(image.image)}" />
    </section>
  `).join("");
  const html = `<!doctype html><html><head><meta name="viewport" content="width=device-width, initial-scale=1" />
    <style>
      @page { size: A4 portrait; margin: 12mm; }
      * { box-sizing: border-box; }
      body { margin: 0; font-family: Arial, sans-serif; color: #38291f; }
      .page { height: 270mm; display: flex; flex-direction: column; align-items: center; page-break-after: always; break-after: page; }
      .page:last-child { page-break-after: auto; break-after: auto; }
      h1 { width: 100%; margin: 0 0 2mm; font-size: 18pt; }
      h2 { width: 100%; margin: 0 0 6mm; font-size: 13pt; font-weight: 500; }
      img { width: 100%; height: 235mm; object-fit: contain; }
    </style></head><body>${pages}</body></html>`;
  // Let Android render and save the PDF itself; exporting the temporary PDF
  // through SAF/base64 can produce damaged files in some Android document providers.
  await Print.printAsync({ html });
  return recordTemplateAction(templateId, "download");
};

export const saveDesignImage = async (url, title, templateId) => {
  const file = await downloadToCache(url, title);
  if (await Sharing.isAvailableAsync()) {
    await Sharing.shareAsync(file.uri, { dialogTitle: `Save ${title}` });
    return recordTemplateAction(templateId, "save");
  }
  Alert.alert("Design downloaded", "The image was downloaded to the app's temporary files.");
  return recordTemplateAction(templateId, "save");
};

export const shareTemplateLink = async (templateId, title) => {
  const { data: shareToken, error } = await supabase.rpc("create_template_public_share", {
    p_template_id: templateId,
  });
  if (error || !shareToken) throw error || new Error("Could not create a public link for this design.");

  const shareUrl = new URL(`${supabaseUrl}/functions/v1/share-template`);
  shareUrl.searchParams.set("shareToken", String(shareToken));
  // Supabase's public gateway requires an API key even for public functions.
  shareUrl.searchParams.set("apikey", supabaseKey);
  const result = await Share.share({
    title,
    message: `${title}\n${shareUrl.toString()}`,
  });
  if (result.action === Share.sharedAction) return recordTemplateAction(templateId, "share");
  return true;
};
