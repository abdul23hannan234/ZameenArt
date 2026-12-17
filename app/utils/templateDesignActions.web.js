import { supabase, supabaseKey, supabaseUrl } from "../../Supabase";
import { recordTemplateAction } from "./recordTemplateAction";
import Alert from "./LocalizedAlert";

const showMessage = (message) => {
  Alert.alert("", message);
};

const downloadFromBrowser = async (url, title) => {
  const response = await fetch(url);
  if (!response.ok) throw new Error("The design image could not be downloaded.");
  const objectUrl = URL.createObjectURL(await response.blob());
  const anchor = document.createElement("a");
  anchor.href = objectUrl;
  anchor.download = `${String(title || "design").replace(/[^a-z0-9]+/gi, "-")}.jpg`;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  URL.revokeObjectURL(objectUrl);
};

export const downloadDesignImage = downloadFromBrowser;

export const downloadTemplateImages = async (images, title, templateId) => {
  const availableImages = (images || []).filter((image) => image?.image);
  if (!availableImages.length) return;

  const printWindow = window.open("", "_blank");
  if (!printWindow) throw new Error("Please allow pop-ups to create the combined PDF.");
  const escapeHtml = (value) => String(value || "").replace(/[&<>"']/g, (character) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[character]);
  const pages = availableImages.map((image, index) => `
    <section class="page">
      <h2>${escapeHtml(image.type || `Design ${index + 1}`)}</h2>
      <img src="${escapeHtml(image.image)}" />
    </section>
  `).join("");
  printWindow.document.write(`<!doctype html><html><head><meta charset="utf-8"><title>${escapeHtml(title)}</title>
    <style>
      @page { size: A4 portrait; margin: 12mm; }
      * { box-sizing: border-box; }
      body { margin: 0; font-family: Arial, sans-serif; color: #38291f; }
      .page { height: 270mm; display: flex; flex-direction: column; page-break-after: always; break-after: page; }
      .page:last-child { page-break-after: auto; break-after: auto; }
      h2 { margin: 0 0 8mm; font-size: 18pt; }
      img { width: 100%; height: 235mm; object-fit: contain; }
    </style></head><body>${pages}<script>
      window.addEventListener('load', async () => {
        await Promise.all(Array.from(document.images, image => image.decode().catch(() => {})));
        window.print();
      });
    </script></body></html>`);
  printWindow.document.close();
  return recordTemplateAction(templateId, "download");
};

export const saveDesignImage = async (url, title, templateId) => {
  await downloadFromBrowser(url, title);
  showMessage("Design saved to your device downloads.");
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
  if (typeof navigator !== "undefined" && navigator.share) {
    await navigator.share({ title, text: title, url: shareUrl.toString() });
    return recordTemplateAction(templateId, "share");
  }
  if (typeof navigator !== "undefined" && navigator.clipboard?.writeText) {
    await navigator.clipboard.writeText(shareUrl.toString());
    const recorded = await recordTemplateAction(templateId, "share");
    showMessage("Template link copied. You can paste it into any app, including email.");
    return recorded;
  }
  if (typeof window !== "undefined") {
    const copied = window.prompt("Copy this template link", shareUrl.toString());
    if (copied !== null) return recordTemplateAction(templateId, "share");
  }
  return true;
};
