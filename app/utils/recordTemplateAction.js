import { supabase } from "../../Supabase";

export async function recordTemplateAction(templateId, action) {
  if (!templateId) return false;

  try {
    const { error } = await supabase.rpc("record_template_action", {
      p_template_id: templateId,
      p_action: action,
    });

    if (error) {
      console.warn(`Could not record template ${action}:`, error.message);
      return false;
    }
    return true;
  } catch (error) {
    // Metrics must not block the user's download, save, or share action.
    console.warn(`Could not record template ${action}:`, error?.message || error);
    return false;
  }
}
