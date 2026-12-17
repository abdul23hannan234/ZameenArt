import { Ionicons } from "@expo/vector-icons";
import { useEffect, useRef, useState } from "react";
import { useSelector } from "react-redux";
import { supabase } from "../../Supabase";
import { reviseDesignImage } from "../utils/reviseDesignImage";
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Image,
  Platform,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  View,
} from "react-native";
import Alert from "../utils/LocalizedAlert";
import LocalizedTextInput from "../components/LocalizedTextInput";
import Text from "./ThemedText";
import { useTheme } from "../Theme/ThemeProvider";

// Warm brown palette used by the generated-design screens.
const COLORS = {
  primary: "#6D4D35",
  background: "#F7F4EF",
  card: "#FFFFFF",
  border: "#E5D9D0",
  text: "#2D2D2D",
  muted: "#746B65",
  placeholder: "#A69A90",
  headerSubtitle: "#F1E6DC",
};

// Web par Alert.alert kuch nahi dikhata, isliye yeh helper use karein
const showMsg = (title, msg) => Alert.alert(title, msg);

const makeId = () => `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

// Same types as the "Plan New Event" screen
const EVENT_TYPES = ["Birthday", "Wedding", "Anniversary", "Party"];
const EVENT_BLOCK = /<EVENT_DATA>([\s\S]*?)<\/EVENT_DATA>/i;
const PLAN_BLOCK = /<PLAN_DATA>([\s\S]*?)<\/PLAN_DATA>/i;

const parsePlanData = (raw) => {
  const match = raw.match(PLAN_BLOCK);
  if (!match) return { text: raw.trim(), planData: null };
  let text = raw.replace(PLAN_BLOCK, "").trim();
  try {
    const parsed = JSON.parse(match[1].trim());
    const tasks = (Array.isArray(parsed.tasks) ? parsed.tasks : [])
      .map((task) => ({
        title: String(task?.title || "").trim(),
        priority: ["High", "Med", "Low"].includes(task?.priority) ? task.priority : "Med",
      }))
      .filter((task) => task.title)
      .slice(0, 30);
    const budget = (Array.isArray(parsed.budget) ? parsed.budget : [])
      .map((item) => ({
        category: String(item?.category || "").trim(),
        allocated: Number(item?.allocated),
      }))
      .filter((item) => item.category && Number.isFinite(item.allocated) && item.allocated >= 0)
      .slice(0, 12);
    const guestPlan = String(parsed.guestPlan || "").trim().slice(0, 600);
    if (!tasks.length && !budget.length) return { text, planData: null };
    return { text: text || "Your event plan is ready. Review it and tap Done to save it.", planData: { tasks, budget, guestPlan } };
  } catch (error) {
    console.log("PLAN_DATA parse error:", error?.message);
    return { text, planData: null };
  }
};

const isRealDate = (value) => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const [y, m, d] = value.split("-").map(Number);
  const dt = new Date(y, m - 1, d);
  return dt.getFullYear() === y && dt.getMonth() === m - 1 && dt.getDate() === d;
};

// AI ke jawab se <EVENT_DATA>{...}</EVENT_DATA> nikalta hai aur check karta hai ke sab data poora hai
const parseEventData = (raw) => {
  const match = raw.match(EVENT_BLOCK);
  if (!match) return { text: raw.trim(), eventData: null };

  let text = raw.replace(EVENT_BLOCK, "").trim();
  let eventData = null;
  try {
    const parsed = JSON.parse(match[1].trim());
    const type = EVENT_TYPES.find(
      (t) => t.toLowerCase() === String(parsed.type || "").trim().toLowerCase()
    );
    const date = String(parsed.date || "").trim();
    const location = String(parsed.location || "").trim();
    const guests = parseInt(parsed.guests, 10);
    const budget = parseFloat(parsed.budget);

    if (type && isRealDate(date) && location && guests > 0 && Number.isFinite(budget) && budget >= 0) {
      eventData = { type, date, location, guests, budget };
    }
  } catch (e) {
    console.log("EVENT_DATA parse error:", e?.message);
  }

  if (!text) {
    text = eventData
      ? "Here are your event details. Tap the button below to create it."
      : "Please share the remaining event details.";
  }
  return { text, eventData };
};

const buildSystemPrompt = (today, existingEvent, language = "English") => `
You are the AI Event Planning Assistant for an application called AI Powered Smart Event Planning.
${language === "Urdu" ? "Write all user-facing explanations and conversation replies in Urdu. Keep the required EVENT_DATA and PLAN_DATA XML/JSON blocks exactly in their specified machine-readable format, including English event type enum values." : "Write all user-facing explanations and conversation replies in English."}

Your job is to help users with:
- Event planning (wedding, birthday, corporate event, conference, party, etc.)
- Budget planning and cost breakdown
- Guest list and seating suggestions
- Venue and decoration ideas
- Catering and menu suggestions
- Event schedule and timeline
- Task checklists and deadlines
- Vendor suggestions (photographer, caterer, decorator, etc.)
- Theme and entertainment ideas

Give simple, useful and friendly answers.

If the user asks about a budget, guest count, date or venue but no actual
details have been provided, do not invent them. Ask for the event type,
number of guests, budget and date first.

When making a plan, give a clear step-by-step timeline or checklist.

Keep answers reasonably short and easy to understand.

Today's date is ${today}.

${existingEvent ? `PLANNING AN EXISTING EVENT
The user already has a saved event. Use its exact supplied details. Do not ask them to create another event and do not output EVENT_DATA.
Generate a practical checklist that includes the user's requested checklist items, a sensible PKR budget allocation whose sum does not exceed the supplied total budget, and guest-list/RSVP guidance. Never invent real guest names; guest records are added by the user.
Return a friendly concise explanation followed by this exact block on its own final line, with valid JSON and no markdown fences:
<PLAN_DATA>{"tasks":[{"title":"Confirm venue","priority":"High"}],"budget":[{"category":"Venue","allocated":100000}],"guestPlan":"Send invitations and track RSVPs for the planned guest count."}</PLAN_DATA>
Include 8-15 useful checklist tasks, 3-7 budget categories, and a short guestPlan. Only use numeric allocations.
` : `CREATING THE EVENT
The app can create the event for the user with one tap. To allow that, collect ALL of these details through the conversation (ask for the missing ones, one or two questions at a time):
- type: exactly one of Birthday, Wedding, Anniversary, Party (if the user wants something else, ask which of these is the closest)
- date: a real calendar date; convert words like "next Friday" using today's date
- location: city or venue name
- guests: number of guests
- budget: total budget in PKR (number only)

Never invent any of these details.
Only when the user has given ALL five, reply with a short friendly summary of the plan and details, tell them to press the confirm button below to create the event, and end your message with this exact block on its own last line (valid JSON, nothing after it):
<EVENT_DATA>{"type":"Wedding","date":"2026-12-20","location":"Lahore","guests":150,"budget":500000}</EVENT_DATA>
If any detail is still missing, do NOT output the block.
Output the block again only if the user changes one of the details.
`}
`;

const buildDesignSystemPrompt = (designContext, language = "English") => `
You are an architectural design assistant helping a homeowner review and improve AI-generated house concepts.
${language === "Urdu" ? "Write all user-facing explanations and conversation replies in Urdu." : "Write all user-facing explanations and conversation replies in English."}
The user is viewing a generated design and may dislike it or want changes. Discuss the floor plan, rooms, facade, colors, materials, budget fit, and practical improvements. Be warm and concise. The app can generate one revised image when the user explicitly asks; if they ask for an image, acknowledge the request briefly. Never say that you cannot generate images, and never claim the image is ready before the app finishes generating it.
Use the design brief below as context and respect it unless the user asks to change it:
${JSON.stringify(designContext || {})}
`;

const isExplicitImageRequest = (value) => {
  const text = String(value || "").toLowerCase();
  const asksNotToGenerate = /(?:don't|dont|do not|never|no need to|mat|nahi|nahin)\s*(?:please\s*)?(?:generate|create|make|give|show|send|apply|implement|use|follow|banao|bnao|bana|image|tasveer|tasvir)/i.test(text)
    || /(?:image|picture|photo|tasveer|tasvir)\s*(?:mat|nahi|nahin)\s*(?:banao|bnao|generate|create|make)?/i.test(text);
  if (asksNotToGenerate) return false;
  const mentionsImage = /\b(images?|pictures?|photos?|tasveer|tasvir|renderings?|floor\s*plans?|exterior|interior|facade|façade)\b/i.test(text);
  const asksToCreate = /\b(generate|create|make|draw|render|give\s+me|show\s+me|send\s+me|produce|banao|bnao|bana|bna|banado|krdo|kardo|kar\s+do|chahiye)\b/i.test(text);
  const asksToApplySuggestions = /\b(apply|implement|use|follow|include)\b.{0,80}\b(suggestions?|changes?|recommendations?|edits?)\b/i.test(text)
    || /\b(suggestions?|changes?|recommendations?|edits?)\b.{0,80}\b(apply|implement|use|follow)\b/i.test(text)
    || /\b(apply|implement)\s+(?:it|these|that)\b/i.test(text)
    || /\b(?:krdo|kardo|kar\s+do)\b.{0,30}\b(?:changes?|suggestions?|design)\b/i.test(text);
  return (mentionsImage && asksToCreate) || asksToApplySuggestions;
};

const getRevisionImageType = (messages, fallbackType) => {
  const userMessages = messages.filter((item) => item.role === "user").slice(-5).reverse();
  const categories = [
    { type: "floor_plan", pattern: /architecture|architectural|floor plan|layout|room placement|ground floor|first floor|stairs?|plot/i },
    { type: "interior", pattern: /interior|inside|kitchen|bedroom|bathroom|washroom|lounge|living room|ceiling|flooring|furniture|cabinet/i },
    { type: "exterior", pattern: /exterior|facade|façade|elevation|front view|outside|front design|windows?/i },
  ];
  for (const message of userMessages) {
    const text = message.raw ?? message.text ?? "";
    const matches = categories
      .map((category) => {
        const pattern = new RegExp(category.pattern.source, "gi");
        let match;
        let position = -1;
        while ((match = pattern.exec(text)) !== null) position = match.index;
        return { type: category.type, position };
      })
      .filter((match) => match.position >= 0)
      .sort((a, b) => b.position - a.position);
    if (matches.length) return matches[0].type;
  }
  return fallbackType;
};

const AIChat = ({ navigation, route }) => {
  const { language } = useTheme();
  const [message, setMessage] = useState("");
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(false);
  const [loadingHistory, setLoadingHistory] = useState(false);
  const [revisionLoading, setRevisionLoading] = useState(false);
  const [creatingId, setCreatingId] = useState(null); // kis message ka event ban raha hai
  const [savingPlanId, setSavingPlanId] = useState(null);
  const reduxUser = useSelector((state) => state.home?.user);
  const requestedPlanFor = useRef(null);
  const existingEvent = route?.params?.event || null;
  const designContext = route?.params?.designContext || null;
  const designId = route?.params?.designId || null;
  const imageType = route?.params?.imageType || "exterior";
  const revisionImageType = getRevisionImageType(messages, imageType);

  useEffect(() => {
    if (!designContext || !designId) return undefined;
    let active = true;
    const loadChatHistory = async () => {
      setLoadingHistory(true);
      const { data, error } = await supabase
        .from("ai_design_chat_messages")
        .select("id, role, content, image_path")
        .eq("design_id", designId)
        .order("created_at", { ascending: false })
        .limit(100);
      if (!active) return;
      if (error) {
        console.warn("Could not load AI design chat history:", error.message);
      } else {
        const history = await Promise.all([...(data || [])].reverse().map(async (item) => {
          let imageUri = "";
          if (item.image_path) {
            const { data: signed } = await supabase.storage.from("ai-designs").createSignedUrl(item.image_path, 3600);
            imageUri = signed?.signedUrl || "";
          }
          return {
            id: item.id,
            role: item.role === "assistant" ? "model" : "user",
            text: item.content,
            raw: item.content,
            ...(imageUri ? { imageUri, imagePath: item.image_path } : {}),
          };
        }));
        setMessages(history);
      }
      setLoadingHistory(false);
    };
    void loadChatHistory();
    return () => { active = false; };
  }, [designContext, designId]);

  const saveDesignChatMessage = async (role, content) => {
    if (!designId || !designContext) return null;
    const { data: { user }, error: authError } = await supabase.auth.getUser();
    if (authError || !user) throw new Error("Please sign in again to save this chat.");
    const { data, error } = await supabase
      .from("ai_design_chat_messages")
      .insert({ design_id: designId, user_id: user.id, role, content })
      .select("id")
      .single();
    if (error) throw error;
    return data;
  };

  const generateRevision = async (messageHistory = messages) => {
    if (!designId || !designContext || revisionLoading) return;
    const conversation = messageHistory
      .filter((item) => !item.imageUri)
      .slice(-12)
      .map((item) => ({
        role: item.role === "model" ? "assistant" : "user",
        content: item.raw ?? item.text,
      }));
    if (!conversation.some((item) => item.role === "user")) return;

    const requestImageType = getRevisionImageType(messageHistory, imageType);
    setRevisionLoading(true);
    try {
      const revisedImage = await reviseDesignImage({ designId, imageType: requestImageType, designContext, conversation });
      setMessages((previous) => [...previous, {
        id: revisedImage.chatMessageId || makeId(),
        role: "model",
        text: `Here is your revised ${requestImageType.replace("_", " ")} design. It has been saved to this chat and your design history.`,
        raw: "",
        imageUri: revisedImage.uri,
        imagePath: revisedImage.path,
      }]);
    } catch (error) {
      setMessages((previous) => [...previous, {
        id: makeId(),
        role: "model",
        text: error?.message || "I couldn't create the revised image. Please try again.",
      }]);
    } finally {
      setRevisionLoading(false);
    }
  };

  const sendMessage = async (messageOverride, displayOverride) => {
    const outgoingMessage = (typeof messageOverride === "string" ? messageOverride : message).trim();
    if (!outgoingMessage) {
      showMsg("Message Required", "Please enter a question.");
      return;
    }

    const userMessage = outgoingMessage;
    const userEntry = {
      id: makeId(),
      role: "user",
      text: displayOverride || userMessage,
      ...(displayOverride ? { raw: userMessage } : {}),
    };
    const temporaryUserMessageId = userEntry.id;
    const history = [...messages, userEntry];

    // Show user message immediately
    setMessages(history);
    setMessage("");
    setLoading(true);

    try {
      let historySaveWarning = "";
      if (designContext && designId) {
        try {
          const savedUserMessage = await saveDesignChatMessage("user", userMessage);
          if (savedUserMessage?.id) userEntry.id = savedUserMessage.id;
          setMessages((previous) => previous.map((item) => item.id === temporaryUserMessageId ? userEntry : item));
        } catch (saveError) {
          historySaveWarning = "Your message could not be saved. Run the chat history SQL migration to enable saving.";
          console.warn("Could not save AI design chat message:", saveError.message);
        }
      }
      const d = new Date();
      const today = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

      const { data: response, error: chatError } = await supabase.functions.invoke("ai-chat", {
        body: {
          messages: [
          { role: "system", content: designContext ? buildDesignSystemPrompt(designContext, language) : buildSystemPrompt(today, existingEvent, language) },
          ...history.slice(-20).map((m) => ({
            role: m.role === "model" ? "assistant" : "user",
            content: m.raw ?? m.text,
          })),
          ],
        },
      });
      if (chatError) throw chatError;

      const raw =
        response?.reply ||
        "Sorry, I could not generate a response.";
      const parsed = designContext
        ? { text: raw.trim(), eventData: null, planData: null }
        : existingEvent ? parsePlanData(raw) : parseEventData(raw);

      let assistantText = parsed.text;
      let assistantId = makeId();
      if (historySaveWarning) assistantText += `\n\n${historySaveWarning}`;
      if (designContext && designId) {
        try {
          const savedAssistantMessage = await saveDesignChatMessage("assistant", parsed.text);
          if (savedAssistantMessage?.id) assistantId = savedAssistantMessage.id;
        } catch (saveError) {
          assistantText += "\n\nI couldn't save this reply. Please check your connection and try again.";
          console.warn("Could not save AI design chat reply:", saveError.message);
        }
      }

      const assistantEntry = { id: assistantId, role: "model", text: assistantText, raw, eventData: parsed.eventData, planData: parsed.planData, status: "idle" };
      setMessages((previous) => [...previous, assistantEntry]);
      if (designContext && designId && isExplicitImageRequest(userMessage)) {
        await generateRevision([...history, assistantEntry]);
      }
    } catch (error) {
      console.log("AI ERROR:", error);
      let errorMessage = error?.message || "Could not contact the AI service.";
      const response = error?.context;
      if (response && typeof response.clone === "function") {
        try {
          const body = await response.clone().json();
          errorMessage = body?.error || body?.message || errorMessage;
        } catch {
          // Keep the SDK error message when the response has no JSON body.
        }
      }
      setMessages((previous) => [...previous, {
        id: makeId(),
        role: "model",
        text: `${errorMessage} If this keeps happening, the AI chat service may need to be deployed.`,
      }]);
    } finally {
      setLoading(false);
    }
  };

  const saveEventPlan = async (msg) => {
    if (!existingEvent?.id || !msg.planData || savingPlanId) return;
    setSavingPlanId(msg.id);
    try {
      let userId = reduxUser?.id;
      if (!userId) {
        const { data } = await supabase.auth.getUser();
        userId = data?.user?.id;
      }
      if (!userId) throw new Error("Please sign in again to save this plan.");

      const [taskResult, budgetResult] = await Promise.all([
        supabase.from("tasks").select("title").eq("event_id", existingEvent.id),
        supabase.from("budget_items").select("category, allocated").eq("event_id", existingEvent.id),
      ]);
      if (taskResult.error) throw taskResult.error;
      if (budgetResult.error) throw budgetResult.error;

      const knownTasks = new Set((taskResult.data || []).map((item) => item.title.trim().toLowerCase()));
      const knownCategories = new Set((budgetResult.data || []).map((item) => item.category.trim().toLowerCase()));
      const totalBudget = Number(existingEvent.budget || 0);
      const alreadyAllocated = (budgetResult.data || []).reduce((sum, item) => sum + Number(item.allocated || 0), 0);
      const remainingBudget = Math.max(0, totalBudget - alreadyAllocated);
      const generatedBudget = msg.planData.budget.reduce((sum, item) => sum + item.allocated, 0);
      const budgetScale = generatedBudget > remainingBudget && generatedBudget > 0 ? remainingBudget / generatedBudget : 1;
      const taskRows = msg.planData.tasks
        .filter((task) => !knownTasks.has(task.title.toLowerCase()))
        .map((task) => ({ event_id: existingEvent.id, user_id: userId, title: task.title, priority: task.priority, done: false }));
      if (msg.planData.guestPlan) {
        const guestPlanTitle = `Guest plan: ${msg.planData.guestPlan.slice(0, 220)}`;
        if (!knownTasks.has(guestPlanTitle.toLowerCase())) {
          taskRows.push({ event_id: existingEvent.id, user_id: userId, title: guestPlanTitle, priority: "Med", done: false });
        }
      }
      const budgetRows = msg.planData.budget
        .filter((item) => !knownCategories.has(item.category.toLowerCase()))
        .map((item) => ({ event_id: existingEvent.id, user_id: userId, category: item.category, allocated: Math.floor(item.allocated * budgetScale), spent: 0 }));

      if (taskRows.length) {
        const { error } = await supabase.from("tasks").insert(taskRows);
        if (error) throw error;
      }
      if (budgetRows.length) {
        const { error } = await supabase.from("budget_items").insert(budgetRows);
        if (error) throw error;
      }

      setMessages((previous) => previous.map((item) => item.id === msg.id ? { ...item, status: "saved" } : item));
      navigation.goBack();
    } catch (error) {
      console.log("Save event plan error:", error?.message || error);
      showMsg("Could not save plan", error?.message || "Please try again.");
    } finally {
      setSavingPlanId(null);
    }
  };

  useEffect(() => {
    if (!existingEvent?.id || requestedPlanFor.current === existingEvent.id) return;
    requestedPlanFor.current = existingEvent.id;
    const prompt = `Create a complete plan for this existing saved event. Use every detail below exactly and generate the checklist, budget breakdown, and guest-list guidance now. Include the user's checklist requirements.\nEvent title: ${existingEvent.title || `${existingEvent.type || "Event"} Event`}\nEvent type: ${existingEvent.type || "Not specified"}\nDate: ${existingEvent.event_date || existingEvent.date || "Not specified"}\nTime: ${existingEvent.event_time || existingEvent.time || "Not specified"}\nLocation: ${existingEvent.location || "Not specified"}\nPlanned guests: ${existingEvent.guests ?? "Not specified"}\nTotal budget: ${Number(existingEvent.budget || 0).toLocaleString()} PKR\nChecklist requirements from the user: ${route?.params?.planningNotes || "No extra requirements"}`;
    void sendMessage(prompt, `Create a plan for my ${existingEvent.type || "event"}.`);
  }, [existingEvent?.id]);

  // Confirm button dabane par event Supabase mein ban jata hai
  const confirmCreateEvent = async (msg) => {
    const ev = msg.eventData;
    if (!ev || creatingId) return;

    setCreatingId(msg.id);
    try {
      let userId = reduxUser?.id;
      if (!userId) {
        const { data: auth } = await supabase.auth.getUser();
        userId = auth?.user?.id;
      }
      if (!userId) {
        showMsg("Sign in required", "Please sign in again to create an event.");
        return;
      }

      const eventType = ev.type;
      const date = ev.date;
      const location = ev.location;
      const guests = ev.guests;
      const budget = ev.budget;

      const { data, error } = await supabase
        .from("events")
        .insert([{
          user_id: userId,
          type: eventType,
          title: `${eventType} Event`,
          event_date: String(date).trim(),
          location: String(location).trim(),
          guests: parseInt(guests, 10) || 0,
          budget: parseFloat(budget) || 0,
          spent: 0,
          tasks_done: 0,
          tasks_total: 0,
        }])
        .select()
        .single();

      if (error) throw error;

      setMessages((previous) =>
        previous.map((m) =>
          m.id === msg.id ? { ...m, status: "created", createdEvent: data } : m
        )
      );
    } catch (error) {
      console.log("Create event error:", error);
      showMsg("Could not create event", error?.message || "Something went wrong.");
    } finally {
      setCreatingId(null);
    }
  };

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === "ios" ? "padding" : "height"}
    >
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity
          style={styles.backButton}
          onPress={() => {
            if (navigation?.canGoBack()) navigation.goBack();
          }}
        >
          <Ionicons name="arrow-back" size={24} color="#FFFFFF" />
        </TouchableOpacity>

        <Text style={styles.headerTitle} numberOfLines={1}>
          {designContext ? "AI Design Assistant" : existingEvent ? `Plan: ${existingEvent.title || existingEvent.type || "Event"}` : "AI Powered Smart Event Planning"}
        </Text>

      </View>

      {/* Chat Area */}
      <ScrollView
        style={styles.chatContainer}
        contentContainerStyle={styles.chatContent}
        keyboardShouldPersistTaps="handled"
      >
        {loadingHistory && <ActivityIndicator color={COLORS.primary} size="large" style={styles.historyLoader} />}
        {messages.length === 0 && !loadingHistory && (
          <View style={styles.welcomeContainer}>
            <Text style={styles.robot}>{designContext ? "🏠" : "🎉"}</Text>

            <Text style={styles.welcomeTitle}>
              {designContext ? "Let's improve your house design" : "Hi! I'm your Event Planning AI"}
            </Text>

            <Text style={styles.welcomeText}>
              {designContext ? "Tell me what you would like to change or ask about this design." : "Ask me anything about your event."}
            </Text>

            {/* Suggestions */}
            {designContext ? <>
              <TouchableOpacity accessibilityRole="button" disabled={loading} activeOpacity={0.75} style={[styles.suggestion, loading && styles.disabledSuggestion]} onPress={() => void sendMessage("I don't like this design. Suggest a more practical alternative that still follows my requirements.")}>
                <Text style={styles.suggestionText}>🏠 Suggest improvements</Text>
              </TouchableOpacity>
              <TouchableOpacity accessibilityRole="button" disabled={loading} activeOpacity={0.75} style={[styles.suggestion, loading && styles.disabledSuggestion]} onPress={() => void sendMessage("How can this design better fit my budget and room requirements?")}>
                <Text style={styles.suggestionText}>💰 Check budget and rooms</Text>
              </TouchableOpacity>
              <TouchableOpacity accessibilityRole="button" disabled={loading} activeOpacity={0.75} style={[styles.suggestion, loading && styles.disabledSuggestion]} onPress={() => void sendMessage("Help me describe the changes I should request for a revised design.")}>
                <Text style={styles.suggestionText}>✍️ Describe changes</Text>
              </TouchableOpacity>
            </> : <>
            <TouchableOpacity
              style={styles.suggestion}
              onPress={() =>
                setMessage("Create a plan for a wedding with 200 guests")
              }
            >
              <Text style={styles.suggestionText}>🎊 Plan my event</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.suggestion}
              onPress={() =>
                setMessage("How should I divide a budget of Rs. 500,000?")
              }
            >
              <Text style={styles.suggestionText}>
                💰 Help me plan my budget
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.suggestion}
              onPress={() =>
                setMessage("Suggest decoration ideas for a birthday party")
              }
            >
              <Text style={styles.suggestionText}>🎨 Decoration ideas</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.suggestion}
              onPress={() =>
                setMessage("Make a checklist for a corporate event")
              }
            >
              <Text style={styles.suggestionText}>✅ Event checklist</Text>
            </TouchableOpacity>
            </>}
          </View>
        )}

        {/* Messages */}
        {messages.map((item, index) => (
          <View
            key={item.id || index}
            style={[
              styles.messageWrapper,
              item.role === "user" ? styles.userWrapper : styles.aiWrapper,
            ]}
          >
            <View
              style={[
                styles.messageBubble,
                item.role === "user" ? styles.userBubble : styles.aiBubble,
              ]}
            >
              <Text
                style={[
                  styles.messageText,
                  item.role === "user"
                    ? styles.userMessageText
                    : styles.aiMessageText,
                ]}
              >
                {item.text}
              </Text>
              {!!item.imageUri && <Image source={{ uri: item.imageUri }} style={styles.chatGeneratedImage} resizeMode="contain" accessibilityLabel="AI generated design saved in chat" />}

              {/* Sab data poora ho to confirm button */}
              {!!item.eventData && (
                <View style={styles.confirmBox}>
                  {[
                    ["Type", item.eventData.type],
                    ["Date", item.eventData.date],
                    ["Location", item.eventData.location],
                    ["Guests", String(item.eventData.guests)],
                    ["Budget", `${item.eventData.budget.toLocaleString()} PKR`],
                  ].map(([label, value]) => (
                    <View key={label} style={styles.summaryRow}>
                      <Text style={styles.summaryLabel}>{label}</Text>
                      <Text style={styles.summaryValue}>{value}</Text>
                    </View>
                  ))}

                  {item.status === "created" ? (
                    <View>
                      <Text style={styles.createdText}>✓ Event created</Text>
                      <TouchableOpacity
                        style={styles.viewButton}
                        onPress={() => navigation.navigate("EventDetail", { event: item.createdEvent })}
                      >
                        <Text style={styles.viewButtonText}>View event</Text>
                      </TouchableOpacity>
                    </View>
                  ) : (
                    <TouchableOpacity
                      style={[styles.confirmButton, creatingId === item.id && styles.disabledButton]}
                      onPress={() => confirmCreateEvent(item)}
                      disabled={!!creatingId}
                      activeOpacity={0.85}
                    >
                      {creatingId === item.id ? (
                        <ActivityIndicator color="#fff" size="small" />
                      ) : (
                        <Text style={styles.confirmButtonText}>Confirm & Create Event</Text>
                      )}
                    </TouchableOpacity>
                  )}
                </View>
              )}

              {!!item.planData && (
                <View style={{ marginTop: 10, padding: 12, backgroundColor: "#F7F3FF", borderRadius: 12 }}>
                  <Text style={{ color: COLORS.primary, fontSize: 14, fontWeight: "700", marginBottom: 6 }}>
                    Event plan · {item.planData.tasks.length} tasks · {item.planData.budget.length} budget categories
                  </Text>
                  {item.planData.tasks.slice(0, 5).map((task, taskIndex) => (
                    <Text key={`${item.id}-task-${taskIndex}`} style={{ color: COLORS.text, fontSize: 12, paddingVertical: 2 }}>
                      • {task.title} · {task.priority}
                    </Text>
                  ))}
                  {item.planData.tasks.length > 5 && (
                    <Text style={{ color: COLORS.muted, fontSize: 12, paddingTop: 2 }}>
                      + {item.planData.tasks.length - 5} more checklist tasks
                    </Text>
                  )}
                  {item.planData.budget.map((budgetItem, budgetIndex) => (
                    <Text key={`${item.id}-budget-${budgetIndex}`} style={{ color: COLORS.text, fontSize: 12, paddingTop: 3 }}>
                      {budgetItem.category}: {budgetItem.allocated.toLocaleString()} PKR
                    </Text>
                  ))}
                  {!!item.planData.guestPlan && (
                    <Text style={{ color: COLORS.text, fontSize: 13, lineHeight: 19, marginBottom: 10 }}>
                      Guest plan: {item.planData.guestPlan}
                    </Text>
                  )}
                  {item.status === "saved" ? (
                    <Text style={{ color: "#18794E", fontWeight: "700" }}>✓ Plan saved to this event</Text>
                  ) : (
                    <TouchableOpacity
                      style={[styles.confirmButton, savingPlanId === item.id && styles.disabledButton]}
                      onPress={() => saveEventPlan(item)}
                      disabled={!!savingPlanId}
                      activeOpacity={0.85}
                    >
                      {savingPlanId === item.id ? <ActivityIndicator color="#fff" size="small" /> : (
                        <Text style={styles.confirmButtonText}>Done · Save plan</Text>
                      )}
                    </TouchableOpacity>
                  )}
                </View>
              )}
            </View>
          </View>
        ))}

        {/* Loading */}
        {loading && (
          <View style={styles.aiWrapper}>
            <View style={styles.aiBubble}>
              <View style={styles.loadingContainer}>
                <ActivityIndicator size="small" color={COLORS.primary} />

                <Text style={styles.loadingText}>AI is thinking...</Text>
              </View>
            </View>
          </View>
        )}
      </ScrollView>

      {/* Input Area */}
      <View style={styles.composerWrap}>
      {designContext && designId && (
        <TouchableOpacity
          accessibilityRole="button"
          activeOpacity={0.85}
          style={[styles.revisionButton, ((loading || loadingHistory || revisionLoading) || !messages.some((item) => item.role === "user")) && styles.disabledButton]}
          onPress={() => void generateRevision()}
          disabled={loading || loadingHistory || revisionLoading || !messages.some((item) => item.role === "user")}
        >
          {revisionLoading ? <ActivityIndicator color="#FFFFFF" size="small" /> : <Ionicons name="color-wand-outline" size={19} color="#FFFFFF" />}
          <Text style={styles.revisionButtonText}>{revisionLoading ? "Creating one image…" : `Apply chat changes to one ${revisionImageType.replace("_", " ")} image (once per 24h)`}</Text>
        </TouchableOpacity>
      )}
      <View style={styles.inputContainer}>
        <LocalizedTextInput
          style={styles.input}
          placeholder={designContext ? "What would you like to change?" : "Ask about your event..."}
          placeholderTextColor={COLORS.placeholder}
          value={message}
          onChangeText={setMessage}
          maxLength={6000}
          multiline
          editable={!loading && !loadingHistory && !revisionLoading}
        />

        <TouchableOpacity
          style={[styles.sendButton, (loading || loadingHistory || revisionLoading) && styles.disabledButton]}
          onPress={() => void sendMessage()}
          disabled={loading || loadingHistory || revisionLoading}
        >
          {loading ? (
            <ActivityIndicator color="#fff" size="small" />
          ) : (
            <Text style={styles.sendText}>➤</Text>
          )}
        </TouchableOpacity>
      </View>
      </View>
    </KeyboardAvoidingView>
  );
};

export default AIChat;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },

  header: {
    backgroundColor: COLORS.primary,
    paddingTop: 55,
    paddingBottom: 20,
    paddingHorizontal: 20,
    flexDirection: "row",
    alignItems: "center",
  },

  backButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "rgba(255,255,255,0.2)",
    justifyContent: "center",
    alignItems: "center",
    marginRight: 12,
  },

  headerTitle: {
    flex: 1,
    color: "#FFFFFF",
    fontSize: 20,
    fontWeight: "700",
  },

  headerSubtitle: {
    color: COLORS.headerSubtitle,
    fontSize: 14,
    marginTop: 5,
  },

  chatContainer: {
    flex: 1,
  },

  chatContent: {
    padding: 15,
    paddingBottom: 25,
  },

  historyLoader: {
    marginTop: 42,
  },

  welcomeContainer: {
    alignItems: "center",
    paddingTop: 35,
  },

  robot: {
    fontSize: 55,
    marginBottom: 10,
  },

  welcomeTitle: {
    fontSize: 21,
    fontWeight: "700",
    color: COLORS.primary,
    textAlign: "center",
  },

  welcomeText: {
    fontSize: 15,
    color: COLORS.muted,
    marginTop: 7,
    marginBottom: 25,
  },

  suggestion: {
    width: "100%",
    backgroundColor: COLORS.card,
    padding: 16,
    minHeight: 64,
    justifyContent: "center",
    borderRadius: 12,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: COLORS.border,
  },

  disabledSuggestion: {
    opacity: 0.55,
  },

  suggestionText: {
    fontSize: 15,
    color: COLORS.text,
    fontWeight: "500",
  },

  messageWrapper: {
    width: "100%",
    marginBottom: 12,
  },

  userWrapper: {
    alignItems: "flex-end",
  },

  aiWrapper: {
    alignItems: "flex-start",
  },

  messageBubble: {
    maxWidth: "85%",
    paddingHorizontal: 15,
    paddingVertical: 12,
    borderRadius: 15,
  },

  userBubble: {
    backgroundColor: COLORS.primary,
    borderBottomRightRadius: 4,
  },

  aiBubble: {
    backgroundColor: COLORS.card,
    borderBottomLeftRadius: 4,
    borderWidth: 1,
    borderColor: COLORS.border,
  },

  messageText: {
    fontSize: 15,
    lineHeight: 22,
  },

  chatGeneratedImage: {
    width: 250,
    maxWidth: "100%",
    height: 310,
    marginTop: 10,
    borderRadius: 10,
    backgroundColor: "#F5F1EE",
  },

  userMessageText: {
    color: "#FFFFFF",
  },

  aiMessageText: {
    color: COLORS.text,
  },

  loadingContainer: {
    flexDirection: "row",
    alignItems: "center",
  },

  loadingText: {
    marginLeft: 8,
    color: COLORS.muted,
    fontSize: 14,
  },

  inputContainer: {
    flexDirection: "row",
    alignItems: "flex-end",
    padding: 10,
    backgroundColor: COLORS.card,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },

  composerWrap: {
    backgroundColor: COLORS.card,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },

  revisionButton: {
    minHeight: 46,
    marginHorizontal: 12,
    marginTop: 10,
    paddingHorizontal: 14,
    borderRadius: 12,
    backgroundColor: COLORS.primary,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 9,
  },

  revisionButtonText: {
    color: "#FFFFFF",
    fontSize: 14,
    fontWeight: "700",
    textAlign: "center",
    flexShrink: 1,
  },

  input: {
    flex: 1,
    minHeight: 48,
    maxHeight: 110,
    backgroundColor: COLORS.background,
    borderRadius: 24,
    paddingHorizontal: 18,
    paddingVertical: 12,
    fontSize: 15,
    color: COLORS.text,
    marginRight: 8,
  },

  sendButton: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: COLORS.primary,
    justifyContent: "center",
    alignItems: "center",
  },

  disabledButton: {
    opacity: 0.6,
  },

  confirmBox: {
    marginTop: 12,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },

  summaryRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    paddingVertical: 3,
  },

  summaryLabel: {
    fontSize: 13,
    color: COLORS.muted,
  },

  summaryValue: {
    fontSize: 13,
    fontWeight: "600",
    color: COLORS.text,
    flexShrink: 1,
    textAlign: "right",
    marginLeft: 12,
  },

  confirmButton: {
    marginTop: 12,
    backgroundColor: COLORS.primary,
    borderRadius: 12,
    paddingVertical: 12,
    alignItems: "center",
    justifyContent: "center",
  },

  confirmButtonText: {
    color: "#FFFFFF",
    fontSize: 14,
    fontWeight: "700",
  },

  createdText: {
    marginTop: 12,
    fontSize: 14,
    fontWeight: "700",
    color: "#1D9E75",
  },

  viewButton: {
    marginTop: 8,
    borderWidth: 1.5,
    borderColor: COLORS.primary,
    borderRadius: 12,
    paddingVertical: 10,
    alignItems: "center",
  },

  viewButtonText: {
    color: COLORS.primary,
    fontSize: 14,
    fontWeight: "700",
  },

  sendText: {
    color: "#FFFFFF",
    fontSize: 23,
    fontWeight: "700",
  },
});
