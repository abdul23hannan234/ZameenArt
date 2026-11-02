const showMessage = (message) => {
  if (typeof window !== "undefined") window.alert(message);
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

export const saveDesignImage = async (url, title) => {
  await downloadFromBrowser(url, title);
  showMessage("Design saved to your device downloads.");
};

export const shareDesignLink = async (url, title, designType) => {
  if (typeof navigator !== "undefined" && navigator.share) {
    await navigator.share({ title, text: `${title} — ${designType}`, url });
    return;
  }
  if (typeof navigator !== "undefined" && navigator.clipboard?.writeText) {
    await navigator.clipboard.writeText(url);
    showMessage("Design link copied. You can paste and share it.");
    return;
  }
  if (typeof window !== "undefined") window.prompt("Copy this design link", url);
};
