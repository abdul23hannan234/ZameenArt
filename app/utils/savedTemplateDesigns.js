import AsyncStorage from "@react-native-async-storage/async-storage";

const keyFor = (userId) => `saved_template_designs_${userId}`;
const actionStatusKeyFor = (userId) => `template_action_status_${userId}`;

export async function getLocalTemplateActionStatuses(userId) {
  if (!userId) return {};
  try { return JSON.parse((await AsyncStorage.getItem(actionStatusKeyFor(userId))) || "{}"); }
  catch { return {}; }
}

export async function recordLocalTemplateActionStatus(userId, templateId, action) {
  if (!userId || !templateId || !["save", "download"].includes(action)) return {};
  const key = actionStatusKeyFor(userId);
  const existing = await getLocalTemplateActionStatuses(userId);
  const next = { ...existing, [templateId]: { ...(existing[templateId] || {}), [action]: true } };
  await AsyncStorage.setItem(key, JSON.stringify(next));
  return next;
}

export async function saveTemplateDesignLocally(userId, design) {
  const key = keyFor(userId);
  const existing = JSON.parse((await AsyncStorage.getItem(key)) || "[]");
  const next = [design, ...existing.filter((item) => item.template_image_id !== design.template_image_id)];
  await AsyncStorage.setItem(key, JSON.stringify(next));
  return next;
}

export async function getLocalSavedTemplateDesigns(userId) {
  if (!userId) return [];
  try { return JSON.parse((await AsyncStorage.getItem(keyFor(userId))) || "[]"); }
  catch { return []; }
}

export async function removeLocalSavedTemplateDesigns(userId, templateId) {
  const key = keyFor(userId);
  const existing = await getLocalSavedTemplateDesigns(userId);
  const next = existing.filter((item) => item.template_id !== templateId);
  await AsyncStorage.setItem(key, JSON.stringify(next));
  return next;
}
