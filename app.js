const IS_DEMO = true;

(() => {
  const STORAGE_API_KEY = "api_key";
  const STORAGE_MODELS_KEY = "ai_terminal_models";
  const CHAT_RETENTION_MS = 60 * 60 * 1000;
  const MAX_DEMO_CHATS = 2;
  const IMAGE_MIME_TYPES = ["image/jpeg", "image/png", "image/gif", "image/webp"];
  const IMAGE_PROVIDER_ERROR = "[ERR] Image upload requires a vision-capable key (OpenAI, Gemini, or Claude).";
  const SYSTEM_INSTRUCTION =
    "Never use emojis or emoticons in your responses. Use plain text, standard punctuation, or ASCII formatting only.";

  const PROVIDERS = [
    {
      prefix: "AIza",
      id: "gemini",
      label: "Gemini",
      model: "gemini-2.5-flash",
      kind: "openai",
      url: "https://generativelanguage.googleapis.com/v1beta/openai/chat/completions",
    },
    {
      prefix: "sk-ant-",
      id: "claude",
      label: "Claude",
      model: "claude-3-7-sonnet-latest",
      kind: "anthropic",
      url: "https://api.anthropic.com/v1/messages",
    },
    {
      prefix: "gsk_",
      id: "groq",
      label: "Groq",
      model: "openai/gpt-oss-120b",
      kind: "openai",
      url: "https://api.groq.com/openai/v1/chat/completions",
    },
    {
      prefix: "sk-or-",
      id: "openrouter",
      label: "OpenRouter",
      model: "openai/gpt-4o-mini",
      kind: "openai",
      url: "https://openrouter.ai/api/v1/chat/completions",
    },
    {
      prefix: "xai-",
      id: "xai",
      label: "xAI",
      model: "grok-2-latest",
      kind: "openai",
      url: "https://api.x.ai/v1/chat/completions",
    },
    {
      prefix: "sk-",
      id: "openai",
      label: "OpenAI",
      model: "gpt-4o-mini",
      kind: "openai",
      url: "https://api.openai.com/v1/chat/completions",
    },
  ];

  const apiKeyInput = document.getElementById("api-key-input");
  const saveKeyBtn = document.getElementById("save-key-btn");
  const saveBadge = document.getElementById("save-badge");
  const modelSelect = document.getElementById("model-select");
  const modelOptions = document.getElementById("model-options");
  const providerBadge = document.getElementById("provider-badge");
  const providerBadgeText = document.getElementById("provider-badge-text");
  const newChatBtn = document.getElementById("new-chat-btn");
  const chatList = document.getElementById("chat-list");
  const exportChatsBtn = document.getElementById("export-chats-btn");
  const importChatsBtn = document.getElementById("import-chats-btn");
  const importChatsInput = document.getElementById("import-chats-input");
  const messagesEl = document.getElementById("messages");
  const thoughtLogTemplate = document.getElementById("thought-log-template");
  const emptyState = document.getElementById("empty-state");
  const composerForm = document.getElementById("composer-form");
  const messageInput = document.getElementById("message-input");
  const sendBtn = document.getElementById("send-btn");
  const imageInput = document.getElementById("image-input");
  const imageUploadBtn = document.getElementById("image-upload-btn");
  const imagePreview = document.getElementById("image-preview");
  const imagePreviewImage = document.getElementById("image-preview-image");
  const removeImageBtn = document.getElementById("remove-image-btn");
  const composerError = document.getElementById("composer-error");
  const composerProviderName = document.getElementById("composer-provider-name");
  const composerModelName = document.getElementById("composer-model-name");
  const composerProvider = document.querySelector(".composer-provider");
  const toastEl = document.getElementById("toast");
  const settingsModal = document.getElementById("settings-modal");
  const openSettingsBtn = document.getElementById("open-settings-btn");
  const closeSettingsBtn = document.getElementById("close-settings-btn");
  const accountTrigger = document.getElementById("account-trigger");
  const authModal = document.getElementById("auth-modal");
  const authTitle = document.getElementById("auth-title");
  const authForm = document.getElementById("auth-form");
  const authEmail = document.getElementById("auth-email");
  const authPassword = document.getElementById("auth-password");
  const authConfirmPassword = document.getElementById("auth-confirm-password");
  const confirmPasswordField = document.getElementById("confirm-password-field");
  const authError = document.getElementById("auth-error");
  const authSubmitBtn = document.getElementById("auth-submit-btn");
  const signInTab = document.getElementById("sign-in-tab");
  const signUpTab = document.getElementById("sign-up-tab");
  const closeAuthBtn = document.getElementById("close-auth-btn");
  const googleAuthBtn = document.getElementById("google-auth-btn");
  const githubAuthBtn = document.getElementById("github-auth-btn");
  const accountModal = document.getElementById("account-modal");
  const accountEmail = document.getElementById("account-email");
  const accountJoined = document.getElementById("account-joined");
  const closeAccountBtn = document.getElementById("close-account-btn");
  const signOutBtn = document.getElementById("sign-out-btn");
  const deleteAccountBtn = document.getElementById("delete-account-btn");
  const deleteAccountConfirmation = document.getElementById("delete-account-confirmation");
  const cancelDeleteAccountBtn = document.getElementById("cancel-delete-account-btn");
  const confirmDeleteAccountBtn = document.getElementById("confirm-delete-account-btn");
  const deleteAccountError = document.getElementById("delete-account-error");
  const activeChatTitle = document.getElementById("chat-logo");
  const sidebarToggle = document.getElementById("sidebar-toggle");
  const demoNotice = document.getElementById("demo-notice");
  const CHAT_STORAGE_KEY = "ai_terminal_chats";
  const SUPABASE_URL = "https://mxzfhsurjvzckqvuphsa.supabase.co";
  const SUPABASE_ANON_KEY = "sb_publishable_0U7nF4w6fHmXV-vQCV808g_19OpjM8V";
  const supabaseClient = window.supabase?.createClient
    ? window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY)
    : null;

  let conversationHistory = [];
  let chats = [];
  let activeChatId = null;
  let historyLoadError = "";
  let selectedImage = null;
  let isReadingImage = false;
  let isSending = false;
  let abortController = null;
  let saveBadgeTimer = null;
  let toastTimer = null;
  let authUser = null;
  let authMode = "sign-in";

  function clearObsoleteSettings() {
    localStorage.removeItem("base_url");
    localStorage.removeItem("model_name");
  }

  function getSavedApiKey() {
    return (localStorage.getItem(STORAGE_API_KEY) || "").trim();
  }

  function currentApiKey() {
    return apiKeyInput.value.trim() || getSavedApiKey();
  }

  function detectProvider(apiKey) {
    const key = String(apiKey || "").trim();
    if (!key) {
      return null;
    }
    return PROVIDERS.find((provider) => key.startsWith(provider.prefix)) || null;
  }

  function keyErrorMessage(apiKey) {
    if (!String(apiKey || "").trim()) {
      return "Paste and save an API key before sending a message.";
    }
    return "This API key prefix is not recognized. Use a Gemini, Claude, Groq, OpenRouter, xAI, or OpenAI key.";
  }

  function updateProviderBadge() {
    const provider = detectProvider(currentApiKey());
    updateComposerProvider();
    if (!provider) {
      providerBadge.hidden = true;
      providerBadgeText.textContent = "Inactive";
      renderModelOptions(null);
      return;
    }
    providerBadge.hidden = false;
    providerBadgeText.textContent = `${provider.label} active`;
    renderModelOptions(provider);
  }

  function updateComposerProvider() {
    const provider = detectProvider(currentApiKey());
    if (!provider) {
      composerProviderName.textContent = "No provider";
      composerModelName.textContent = "Save a key to select a model";
      composerProvider.classList.remove("is-active");
      return;
    }
    composerProviderName.textContent = provider.label;
    composerModelName.textContent = selectedModel(provider);
    composerProvider.classList.add("is-active");
  }

  function savedModels() {
    try {
      const value = JSON.parse(localStorage.getItem(STORAGE_MODELS_KEY) || "{}");
      return value && typeof value === "object" && !Array.isArray(value) ? value : {};
    } catch (_error) {
      return {};
    }
  }

  function selectedModel(provider) {
    const models = savedModels();
    return typeof models[provider.id] === "string" && models[provider.id].trim()
      ? models[provider.id].trim()
      : provider.model;
  }

  function renderModelOptions(provider) {
    modelOptions.replaceChildren();
    if (!provider) {
      modelSelect.value = "";
      modelSelect.placeholder = "Save a key to select a model";
      modelSelect.disabled = true;
      return;
    }
    const option = document.createElement("option");
    option.value = provider.model;
    modelOptions.appendChild(option);
    modelSelect.placeholder = provider.model;
    modelSelect.value = selectedModel(provider);
    modelSelect.disabled = false;
  }

  function currentProviderLabel() {
    const provider = detectProvider(currentApiKey());
    return provider ? provider.label : "AI";
  }

  function showToast(message) {
    toastEl.textContent = message;
    toastEl.classList.remove("hidden");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      toastEl.classList.add("hidden");
    }, 2200);
  }

  function showSaveBadge() {
    saveBadge.hidden = false;
    clearTimeout(saveBadgeTimer);
    saveBadgeTimer = setTimeout(() => {
      saveBadge.hidden = true;
    }, 2200);
  }

  function restoreApiKey() {
    apiKeyInput.value = getSavedApiKey();
    updateProviderBadge();
    updateComposerProvider();
  }

  function saveApiKey() {
    const enteredKey = apiKeyInput.value.trim();
    const key = enteredKey || getSavedApiKey();
    const provider = detectProvider(key);
    if (!provider) {
      showToast(keyErrorMessage(key));
      updateProviderBadge();
      return;
    }
    if (enteredKey) {
      localStorage.setItem(STORAGE_API_KEY, key);
    }
    const models = savedModels();
    models[provider.id] = modelSelect.value || provider.model;
    localStorage.setItem(STORAGE_MODELS_KEY, JSON.stringify(models));
    apiKeyInput.value = key;
    updateProviderBadge();
    updateComposerProvider();
    showSaveBadge();
    showToast(enteredKey ? `${provider.label} key saved locally.` : "Settings saved locally.");
    closeSettings();
  }

  function hideEmptyState() {
    if (emptyState) {
      emptyState.hidden = true;
    }
  }

  function showEmptyState() {
    if (emptyState) {
      emptyState.hidden = false;
    }
  }

  function scrollToBottom() {
    messagesEl.scrollTo({
      top: messagesEl.scrollHeight,
      behavior: "smooth",
    });
  }

  function createMessageRow(kind) {
    const row = document.createElement("article");
    row.className = `message message-${kind}`;
    const bubble = document.createElement("div");
    bubble.className = "bubble";
    row.appendChild(bubble);
    return { row, bubble };
  }

  function appendLabel(bubble, text) {
    const label = document.createElement("div");
    label.className = "msg-label";
    label.textContent = text;
    bubble.appendChild(label);
  }

  function appendUserMessage(text, imageDataUrl) {
    hideEmptyState();
    const { row, bubble } = createMessageRow("user");
    appendLabel(bubble, "YOU >");
    if (text) {
      const body = document.createElement("div");
      body.className = "msg-body";
      body.textContent = text;
      bubble.appendChild(body);
    }
    if (imageDataUrl) {
      const image = document.createElement("img");
      image.className = "message-image";
      image.src = imageDataUrl;
      image.alt = "Attached image";
      bubble.appendChild(image);
    }
    messagesEl.appendChild(row);
    scrollToBottom();
  }

  function showComposerError(message) {
    composerError.textContent = String(message).replace(/^\[ERR\]\s*/, "");
    composerError.classList.remove("hidden");
  }

  function clearComposerError() {
    composerError.textContent = "";
    composerError.classList.add("hidden");
  }

  function setSelectedImage(image) {
    selectedImage = image;
    if (image) {
      imagePreviewImage.src = image.dataUrl;
    } else {
      imagePreviewImage.removeAttribute("src");
    }
    imagePreview.classList.toggle("hidden", !image);
  }

  function readImageFile(file) {
    if (IS_DEMO) {
      showToast("Image upload and vision analysis are available in the full desktop app.");
      return;
    }
    setSelectedImage(null);
    clearComposerError();
    const mimeType = file.type.toLowerCase();
    if (!IMAGE_MIME_TYPES.includes(mimeType)) {
      showComposerError("[ERR] Select a valid image file.");
      return;
    }
    isReadingImage = true;
    updateComposerControls();
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result !== "string" || !reader.result.startsWith(`data:${mimeType};base64,`)) {
        showComposerError("[ERR] Could not read this image. Try another file.");
        isReadingImage = false;
        updateComposerControls();
        return;
      }
      setSelectedImage({ dataUrl: reader.result, mimeType });
      isReadingImage = false;
      updateComposerControls();
    };
    reader.onerror = reader.onabort = () => {
      showComposerError("[ERR] Could not read this image. Try another file.");
      isReadingImage = false;
      updateComposerControls();
    };
    try {
      reader.readAsDataURL(file);
    } catch (_error) {
      showComposerError("[ERR] Could not read this image. Try another file.");
      isReadingImage = false;
      updateComposerControls();
    }
  }

  function updateComposerControls() {
    imageUploadBtn.disabled = isSending || isReadingImage;
    imageUploadBtn.setAttribute("aria-disabled", String(IS_DEMO || isSending || isReadingImage));
    imageUploadBtn.classList.toggle("is-demo-disabled", IS_DEMO);
    imageUploadBtn.textContent = IS_DEMO ? "Image (Desktop)" : "Image";
    removeImageBtn.disabled = isSending || isReadingImage;
    sendBtn.disabled = isSending || isReadingImage;
    newChatBtn.disabled = isSending || isReadingImage;
    renderChatList();
  }

  function renderMarkdown(text) {
    if (window.marked && typeof window.marked.parse === "function") {
      return window.marked.parse(text, { gfm: true, breaks: true });
    }
    const fallback = document.createElement("div");
    fallback.textContent = text;
    return fallback.innerHTML.replace(/\n/g, "<br>");
  }

  function sanitizeHtml(html) {
    const template = document.createElement("template");
    template.innerHTML = html;
    template.content
      .querySelectorAll("script, iframe, object, embed, link, meta, style")
      .forEach((node) => node.remove());
    template.content.querySelectorAll("*").forEach((node) => {
      Array.from(node.attributes).forEach((attr) => {
        const name = attr.name.toLowerCase();
        const value = attr.value.trim().toLowerCase();
        if (name.startsWith("on") || value.startsWith("javascript:")) {
          node.removeAttribute(attr.name);
        }
      });
    });
    return template.innerHTML;
  }

  async function copyCodeText(text) {
    if (navigator.clipboard && typeof navigator.clipboard.writeText === "function") {
      try {
        await navigator.clipboard.writeText(text);
        return true;
      } catch (_error) {
        // Fall through to the legacy copy path when the Clipboard API is blocked.
      }
    }
    const area = document.createElement("textarea");
    area.value = text;
    area.setAttribute("readonly", "");
    area.style.position = "fixed";
    area.style.left = "-9999px";
    document.body.appendChild(area);
    area.select();
    let copied = false;
    try {
      copied = document.execCommand("copy");
    } catch (_error) {
      copied = false;
    }
    area.remove();
    return copied;
  }

  function languageFromCode(codeEl) {
    const className = codeEl ? codeEl.className : "";
    const match = className.match(/language-([a-z0-9_+-]+)/i);
    return match ? match[1] : "CODE";
  }

  function enhanceCodeBlocks(container) {
    container.querySelectorAll("pre").forEach((pre) => {
      if (pre.parentElement && pre.parentElement.classList.contains("code-block")) {
        return;
      }
      const wrapper = document.createElement("div");
      wrapper.className = "code-block";
      const toolbar = document.createElement("div");
      toolbar.className = "code-toolbar";
      const lang = document.createElement("span");
      lang.className = "code-lang";
      lang.textContent = languageFromCode(pre.querySelector("code"));
      const copyBtn = document.createElement("button");
      copyBtn.type = "button";
      copyBtn.className = "copy-btn";
      copyBtn.textContent = "Copy";
      copyBtn.addEventListener("click", async () => {
        const code = pre.textContent || "";
        const copied = await copyCodeText(code);
        if (!copied) {
          copyBtn.textContent = "Copy";
          return;
        }
        copyBtn.textContent = "Copied";
        copyBtn.classList.add("is-copied");
        setTimeout(() => {
          copyBtn.textContent = "Copy";
          copyBtn.classList.remove("is-copied");
        }, 1600);
      });
      toolbar.appendChild(lang);
      toolbar.appendChild(copyBtn);
      pre.replaceWith(wrapper);
      wrapper.appendChild(toolbar);
      wrapper.appendChild(pre);
    });
  }

  function createThoughtLog(thoughtLog, thoughtDuration, pending, startedAt) {
    const fragment = thoughtLogTemplate.content.cloneNode(true);
    const section = fragment.querySelector(".thought-log");
    const toggle = section.querySelector(".thought-toggle");
    const marker = section.querySelector(".thought-marker");
    const status = section.querySelector(".thought-status");
    const details = section.querySelector(".thought-details");
    const entries = section.querySelector(".thought-entries");
    let isPending = pending;
    let finalDuration = thoughtDuration;

    function renderEntries() {
      entries.replaceChildren();
      thoughtLog.forEach((entry) => {
        const item = document.createElement("li");
        item.className = `thought-entry thought-entry-${entry.type}`;
        if (entry.timestamp) {
          const time = document.createElement("time");
          time.dateTime = entry.timestamp;
          time.textContent = new Date(entry.timestamp).toLocaleTimeString();
          item.appendChild(time);
        }
        const text = document.createElement("span");
        const entryText = cleanAssistantText(entry.text);
        text.textContent = entry.type === "reasoning" ? `Reasoning: ${entryText}` : entryText;
        item.appendChild(text);
        entries.appendChild(item);
      });
    }

    function setExpanded(expanded) {
      toggle.setAttribute("aria-expanded", String(expanded));
      marker.textContent = expanded ? "⌄" : "›";
      details.hidden = !expanded;
    }

    function updateStatus() {
      const duration = isPending
        ? Math.floor((Date.now() - startedAt) / 1000)
        : finalDuration;
      status.textContent = isPending ? `Thinking · ${duration}s` : `Thought for ${duration}s`;
    }

    toggle.addEventListener("click", () => {
      setExpanded(toggle.getAttribute("aria-expanded") !== "true");
    });
    renderEntries();
    updateStatus();
    setExpanded(false);
    return {
      section,
      renderEntries,
      updateStatus,
      setExpanded,
      finish(duration) {
        isPending = false;
        finalDuration = duration;
        updateStatus();
      },
    };
  }

  function appendModelMessage(text, thoughtDuration, thoughtLog) {
    hideEmptyState();
    const { row, bubble } = createMessageRow("model");
    appendLabel(bubble, `AI // ${currentProviderLabel()}`);
    if (Number.isFinite(thoughtDuration) && Array.isArray(thoughtLog)) {
      const thought = createThoughtLog(thoughtLog, thoughtDuration, false, 0);
      bubble.appendChild(thought.section);
    }
    const body = document.createElement("div");
    body.className = "msg-body";
    body.innerHTML = sanitizeHtml(renderMarkdown(cleanAssistantText(text)));
    enhanceCodeBlocks(body);
    bubble.appendChild(body);
    messagesEl.appendChild(row);
    scrollToBottom();
  }

  function appendPendingAssistantMessage(provider, thoughtLog, startedAt) {
    hideEmptyState();
    const { row, bubble } = createMessageRow("model");
    appendLabel(bubble, `AI // ${provider.label.toUpperCase()}`);
    const thought = createThoughtLog(thoughtLog, 0, true, startedAt);
    bubble.appendChild(thought.section);
    messagesEl.appendChild(row);
    scrollToBottom();

    const timer = setInterval(thought.updateStatus, 1000);
    return {
      addActivity(text) {
        thoughtLog.push({ type: "activity", timestamp: new Date().toISOString(), text });
        thought.renderEntries();
        scrollToBottom();
      },
      finish(text, duration, reasoning) {
        clearInterval(timer);
        if (reasoning) {
          thoughtLog.push({ type: "reasoning", timestamp: new Date().toISOString(), text: cleanAssistantText(reasoning) });
        }
        thought.renderEntries();
        thought.setExpanded(false);
        thought.finish(duration);
        const body = document.createElement("div");
        body.className = "msg-body";
        body.innerHTML = sanitizeHtml(renderMarkdown(cleanAssistantText(text)));
        enhanceCodeBlocks(body);
        bubble.appendChild(body);
        scrollToBottom();
      },
      remove() {
        clearInterval(timer);
        row.remove();
      },
    };
  }

  function appendErrorMessage(text) {
    hideEmptyState();
    const { row, bubble } = createMessageRow("error");
    const message = String(text || "");
    bubble.textContent = message.replace(/^\[ERR\]\s*/, "");
    messagesEl.appendChild(row);
    scrollToBottom();
  }

  function showTypingIndicator() {
    hideTypingIndicator();
    hideEmptyState();
    const { row, bubble } = createMessageRow("typing");
    row.id = "typing-indicator";
    appendLabel(bubble, `AI // ${currentProviderLabel()}`);
    const cursor = document.createElement("span");
    cursor.className = "terminal-cursor";
    cursor.setAttribute("aria-label", "Assistant is typing");
    bubble.appendChild(cursor);
    messagesEl.appendChild(row);
    scrollToBottom();
  }

  function hideTypingIndicator() {
    const existing = document.getElementById("typing-indicator");
    if (existing) {
      existing.remove();
    }
  }

  function setSendingState(sending) {
    isSending = sending;
    updateComposerControls();
    messageInput.disabled = sending;
  }

  function autoResizeTextarea() {
    messageInput.style.height = "auto";
    messageInput.style.height = `${Math.min(messageInput.scrollHeight, 180)}px`;
  }

  function resetConversationView() {
    conversationHistory = [];
    Array.from(messagesEl.querySelectorAll(".message")).forEach((node) => {
      node.remove();
    });
    hideTypingIndicator();
    showEmptyState();
    messageInput.value = "";
    imageInput.value = "";
    setSelectedImage(null);
    clearComposerError();
    autoResizeTextarea();
    messageInput.focus();
  }

  function createChatId() {
    if (window.crypto && typeof window.crypto.randomUUID === "function") {
      return window.crypto.randomUUID();
    }
    return `chat-${Date.now()}-${Math.random().toString(36).slice(2)}`;
  }

  function isValidChatMessage(message) {
    if (!message || typeof message !== "object" || Array.isArray(message)) {
      return false;
    }
    if (!["user", "assistant"].includes(message.role) || typeof message.content !== "string") {
      return false;
    }
    if (message.image === undefined && message.mimeType === undefined) {
      return isValidThoughtMetadata(message);
    }
    if (message.role !== "user" || typeof message.image !== "string" || !IMAGE_MIME_TYPES.includes(message.mimeType)) {
      return false;
    }
    return isValidThoughtMetadata(message) && message.image.startsWith(`data:${message.mimeType};base64,`) &&
      /^data:image\/(?:jpeg|png|gif|webp);base64,[A-Za-z0-9+/]+={0,2}$/.test(message.image);
  }

  function isValidThoughtMetadata(message) {
    if ((message.thoughtDuration === undefined) !== (message.thoughtLog === undefined)) {
      return false;
    }
    if (message.thoughtDuration !== undefined &&
      (!Number.isFinite(message.thoughtDuration) || message.thoughtDuration < 0)) {
      return false;
    }
    if (message.thoughtLog !== undefined &&
      (!Array.isArray(message.thoughtLog) || !message.thoughtLog.every((entry) =>
        entry &&
        typeof entry === "object" &&
        !Array.isArray(entry) &&
        ["activity", "reasoning"].includes(entry.type) &&
        typeof entry.text === "string" &&
        typeof entry.timestamp === "string" &&
        Number.isFinite(Date.parse(entry.timestamp))
      ))) {
      return false;
    }
    return message.role === "assistant" ||
      (message.thoughtDuration === undefined && message.thoughtLog === undefined);
  }

  function validateChatList(value) {
    if (!Array.isArray(value)) {
      throw new Error("Backup must contain an array of chats.");
    }
    const validated = value.map((chat) => {
      if (
        !chat ||
        typeof chat !== "object" ||
        Array.isArray(chat) ||
        typeof chat.id !== "string" ||
        !chat.id.trim() ||
        typeof chat.title !== "string" ||
        typeof chat.updatedAt !== "string" ||
        !Number.isFinite(Date.parse(chat.updatedAt)) ||
        (chat.createdAt !== undefined &&
          (typeof chat.createdAt !== "string" || !Number.isFinite(Date.parse(chat.createdAt)))) ||
        !Array.isArray(chat.messages) ||
        !chat.messages.every(isValidChatMessage)
      ) {
        throw new Error("Backup contains an invalid chat or message.");
      }
      return {
        id: chat.id,
        title: chat.title.slice(0, 160),
        createdAt: chat.createdAt || chat.updatedAt,
        updatedAt: chat.updatedAt,
        messages: chat.messages.map((message) => ({
          role: message.role,
          content: message.content,
          ...(message.image ? { image: message.image, mimeType: message.mimeType } : {}),
          ...(message.role === "assistant" && message.thoughtDuration !== undefined
            ? { thoughtDuration: message.thoughtDuration }
            : {}),
          ...(message.role === "assistant" && message.thoughtLog !== undefined
            ? { thoughtLog: message.thoughtLog.map((entry) => ({ ...entry })) }
            : {}),
        })),
      };
    });
    return validated;
  }

  function isChatExpired(chat, now = Date.now()) {
    if (!IS_DEMO) {
      return false;
    }
    const createdAt = Date.parse(chat.createdAt || chat.updatedAt);
    return !Number.isFinite(createdAt) || now - createdAt >= CHAT_RETENTION_MS;
  }

  function pruneExpiredChats() {
    if (!IS_DEMO) {
      return false;
    }
    const remaining = chats
      .filter((chat) => !isChatExpired(chat))
      .sort((left, right) => Date.parse(right.updatedAt) - Date.parse(left.updatedAt))
      .slice(0, MAX_DEMO_CHATS);
    if (remaining.length === chats.length) {
      return false;
    }
    const activeExpired = activeChatId && !remaining.some((chat) => chat.id === activeChatId);
    chats = remaining;
    try {
      localStorage.setItem(CHAT_STORAGE_KEY, JSON.stringify(chats));
    } catch (_error) {
      showComposerError("Expired chats were removed from this session but could not be cleared from browser storage.");
    }
    if (activeExpired) {
      activeChatId = null;
      conversationHistory = [];
      resetConversationView();
    }
    return true;
  }

  function readSavedChats() {
    try {
      const saved = localStorage.getItem(CHAT_STORAGE_KEY);
      if (!saved) {
        return [];
      }
      const sourceChats = JSON.parse(saved);
      const loaded = validateChatList(sourceChats);
      const retained = IS_DEMO
        ? loaded
          .filter((chat) => !isChatExpired(chat))
          .sort((left, right) => Date.parse(right.updatedAt) - Date.parse(left.updatedAt))
          .slice(0, MAX_DEMO_CHATS)
        : loaded;
      const needsTimestampMigration = sourceChats.some((chat) => !chat.createdAt);
      if (retained.length !== loaded.length || needsTimestampMigration) {
        localStorage.setItem(CHAT_STORAGE_KEY, JSON.stringify(retained));
      }
      return retained;
    } catch (error) {
      historyLoadError = `[ERR] Local chat history could not be loaded: ${error.message}`;
      return [];
    }
  }

  function renderChatList() {
    pruneExpiredChats();
    chatList.replaceChildren();
    chats
      .slice()
      .sort((left, right) => Date.parse(right.updatedAt) - Date.parse(left.updatedAt))
      .forEach((chat) => {
        const item = document.createElement("div");
        item.className = "chat-list-item";
        item.classList.toggle("is-active", chat.id === activeChatId);

        const select = document.createElement("button");
        select.type = "button";
        select.className = "chat-select-btn";
        select.disabled = isSending || isReadingImage;
        select.setAttribute("aria-current", chat.id === activeChatId ? "true" : "false");
        const title = document.createElement("span");
        title.className = "chat-title";
        title.textContent = chat.title || "New Chat";
        const updated = document.createElement("span");
        updated.className = "chat-updated";
        updated.textContent = new Date(chat.updatedAt).toLocaleString();
        select.append(title, updated);
        select.addEventListener("click", () => selectChat(chat.id));

        const remove = document.createElement("button");
        remove.type = "button";
        remove.className = "chat-delete-btn";
        remove.textContent = "Delete";
        remove.setAttribute("aria-label", `Delete ${chat.title || "New Chat"}`);
        remove.disabled = isSending || isReadingImage;
        remove.addEventListener("click", () => deleteChat(chat.id));

        item.append(select, remove);
        chatList.appendChild(item);
      });
    newChatBtn.disabled = isSending || isReadingImage;
    demoNotice.hidden = !IS_DEMO;
    if (activeChatTitle) {
      const active = activeChat();
      activeChatTitle.textContent = active ? (active.title || "New chat") : "New chat";
    }
  }

  function persistChats(nextChats) {
    const candidates = IS_DEMO ? nextChats.filter((chat) => !isChatExpired(chat)) : nextChats;
    if (IS_DEMO && candidates.length > MAX_DEMO_CHATS) {
      showToast("Web Demo allows up to 2 active chats. Delete an existing chat or download the desktop app.");
      return false;
    }
    chats = candidates;
    try {
      localStorage.setItem(CHAT_STORAGE_KEY, JSON.stringify(chats));
      historyLoadError = "";
      renderChatList();
      return true;
    } catch (error) {
      showComposerError("[ERR] Could not save local chat history. Check available browser storage.");
      renderChatList();
      return false;
    }
  }

  function activeChat() {
    return chats.find((chat) => chat.id === activeChatId) || null;
  }

  function saveActiveChat() {
    if (!activeChatId) {
      activeChatId = createChatId();
    }
    const current = activeChat();
    const updatedAt = new Date().toISOString();
    const messages = conversationHistory.map((message) => ({
      role: message.role,
      content: message.content,
      ...(message.image ? { image: message.image, mimeType: message.mimeType } : {}),
      ...(message.role === "assistant" && message.thoughtDuration !== undefined
        ? { thoughtDuration: message.thoughtDuration }
        : {}),
      ...(message.role === "assistant" && message.thoughtLog !== undefined
        ? { thoughtLog: message.thoughtLog.map((entry) => ({ ...entry })) }
        : {}),
    }));
    const firstUserMessage = messages.find((message) => message.role === "user");
    const title = current && current.title !== "New Chat"
      ? current.title
      : firstUserMessage
        ? (firstUserMessage.content.trim() || (firstUserMessage.image ? "Image chat" : "New Chat")).slice(0, 52)
        : "New Chat";
    const chat = {
      id: activeChatId,
      title,
      createdAt: current ? current.createdAt : updatedAt,
      updatedAt,
      messages,
    };
    const nextChats = [chat, ...chats.filter((item) => item.id !== activeChatId)];
    persistChats(nextChats);
  }

  function displayChat(chat) {
    activeChatId = chat ? chat.id : null;
    resetConversationView();
    conversationHistory = chat ? chat.messages.map((message) => ({ ...message })) : [];
    conversationHistory.forEach((message) => {
      if (message.role === "user") {
        appendUserMessage(message.content, message.image || null);
      } else {
        appendModelMessage(message.content, message.thoughtDuration, message.thoughtLog);
      }
    });
    renderChatList();
    if (chatView.classList.contains("is-sidebar-open")) {
      chatView.classList.remove("is-sidebar-open");
      sidebarToggle.setAttribute("aria-expanded", "false");
    }
    if (historyLoadError) {
      showComposerError(historyLoadError);
    }
  }

  function selectChat(id) {
    const chat = chats.find((item) => item.id === id);
    if (chat) {
      displayChat(chat);
    }
  }

  function deleteChat(id) {
    if (!window.confirm("Delete this chat from local browser storage?")) {
      return;
    }
    const remaining = chats.filter((chat) => chat.id !== id);
    if (id === activeChatId) {
      const next = remaining.slice().sort((left, right) => Date.parse(right.updatedAt) - Date.parse(left.updatedAt))[0];
      persistChats(remaining);
      displayChat(next || null);
    } else {
      persistChats(remaining);
    }
  }

  function exportChats() {
    pruneExpiredChats();
    const blob = new Blob([JSON.stringify(chats, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "ai-terminal-chats.json";
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 0);
    showToast("Chat backup exported.");
  }

  async function importChats(file) {
    try {
      pruneExpiredChats();
      const importedChats = validateChatList(JSON.parse(await file.text()));
      const imported = IS_DEMO ? importedChats.filter((chat) => !isChatExpired(chat)) : importedChats;
      const activeBefore = activeChat();
      const merged = new Map(chats.map((chat) => [chat.id, chat]));
      imported.forEach((chat) => {
        const existing = merged.get(chat.id);
        if (!existing || Date.parse(chat.updatedAt) > Date.parse(existing.updatedAt)) {
          merged.set(chat.id, chat);
        }
      });
      const mergedChats = Array.from(merged.values());
      if (IS_DEMO && mergedChats.length > MAX_DEMO_CHATS) {
        showToast("Web Demo allows up to 2 active chats. Delete an existing chat or download the desktop app.");
        return;
      }
      if (persistChats(mergedChats)) {
        const activeAfter = activeChat();
        if (activeBefore && activeAfter && activeAfter.updatedAt !== activeBefore.updatedAt) {
          displayChat(activeAfter);
        }
        clearComposerError();
        showToast("Chat backup imported.");
      }
    } catch (error) {
      showComposerError(`[ERR] Chat backup was not imported: ${error.message}`);
    } finally {
      importChatsInput.value = "";
    }
  }

  function newChat() {
    if (isSending || isReadingImage) {
      return;
    }
    pruneExpiredChats();
    if (IS_DEMO && chats.length >= MAX_DEMO_CHATS) {
      showToast("Web Demo allows up to 2 active chats. Delete an existing chat or download the desktop app.");
      return;
    }
    const now = new Date().toISOString();
    const chat = {
      id: createChatId(),
      title: "New Chat",
      createdAt: now,
      updatedAt: now,
      messages: [],
    };
    displayChat(chat);
    persistChats([chat, ...chats]);
  }

  function stripEmoji(text) {
    return String(text || "")
      .replace(/\p{Extended_Pictographic}/gu, (match) =>
        match === "\u00A9" || match === "\u00AE" || match === "\u2122" ? match : ""
      )
      .replace(/\p{Emoji_Modifier}/gu, "")
      .replace(/[\u{1F1E6}-\u{1F1FF}]/gu, "")
      .replace(/[\u{E0020}-\u{E007F}]/gu, "")
      .replace(/[\uFE0E\uFE0F\u200D\u20E3]/g, "");
  }

  function cleanAssistantText(text) {
    return stripEmoji(text).trim();
  }

  function toOpenAiMessages(history) {
    return [
      { role: "system", content: SYSTEM_INSTRUCTION },
      ...history.map((turn) => {
        if (!turn.image) {
          return {
            role: turn.role === "assistant" ? "assistant" : "user",
            content: turn.content,
          };
        }
        const content = [];
        if (turn.content) {
          content.push({ type: "text", text: turn.content });
        }
        content.push({
          type: "image_url",
          image_url: { url: turn.image },
        });
        return {
          role: turn.role === "assistant" ? "assistant" : "user",
          content,
        };
      }),
    ];
  }

  function toAnthropicMessages(history) {
    const messages = [];
    history.forEach((turn) => {
      const role = turn.role === "assistant" ? "assistant" : "user";
      if (messages.length === 0 && role !== "user") {
        return;
      }
      const last = messages[messages.length - 1];
      if (last && last.role === role) {
        if (!last.image && !turn.image && typeof last.content === "string") {
          last.content = `${last.content}\n\n${turn.content}`;
        } else {
          if (!Array.isArray(last.content)) {
            last.content = last.content ? [{ type: "text", text: last.content }] : [];
          }
          if (turn.content) {
            last.content.push({ type: "text", text: turn.content });
          }
          if (turn.image) {
            last.content.push({
              type: "image",
              source: {
                type: "base64",
                media_type: turn.mimeType,
                data: turn.image.split(",")[1],
              },
            });
          }
        }
        return;
      }
      if (!turn.image) {
        messages.push({ role, content: turn.content });
        return;
      }
      const content = [];
      if (turn.content) {
        content.push({ type: "text", text: turn.content });
      }
      content.push({
        type: "image",
        source: {
          type: "base64",
          media_type: turn.mimeType,
          data: turn.image.split(",")[1],
        },
      });
      messages.push({ role, content });
    });
    return messages;
  }

  function extractApiMessage(payload) {
    if (!payload || typeof payload !== "object") {
      return "";
    }
    if (typeof payload.error === "string") {
      return payload.error;
    }
    return payload.error?.message || payload.message || payload.error?.code || "";
  }

  function extractOpenAiText(message) {
    const content = message?.content;
    if (typeof content === "string") {
      return content.trim();
    }
    if (Array.isArray(content)) {
      return content
        .map((part) => (typeof part === "string" ? part : typeof part?.text === "string" ? part.text : ""))
        .join("")
        .trim();
    }
    return "";
  }

  function extractOpenAiReasoning(message) {
    return [message?.reasoning_content, message?.reasoning]
      .filter((text) => typeof text === "string" && text.trim())
      .join("\n\n")
      .trim();
  }

  function extractClaudeText(data) {
    const blocks = data?.content;
    if (!Array.isArray(blocks)) {
      return "";
    }
    return blocks
      .map((block) => (block?.type === "text" && typeof block.text === "string" ? block.text : ""))
      .join("")
      .trim();
  }

  function extractClaudeReasoning(data) {
    if (!Array.isArray(data?.content)) {
      return "";
    }
    return data.content
      .map((block) => block?.type === "thinking" && typeof block.thinking === "string" ? block.thinking : "")
      .filter(Boolean)
      .join("\n\n")
      .trim();
  }

  function friendlyHttpError(status, payload) {
    const apiMessage = extractApiMessage(payload);
    if (status === 401) {
      return apiMessage
        ? `Unauthorized (401): ${apiMessage}`
        : "Unauthorized (401). The API key is missing or invalid for this provider.";
    }
    if (status === 403) {
      return apiMessage
        ? `Forbidden (403): ${apiMessage}`
        : "Forbidden (403). This key or endpoint refused the request.";
    }
    if (status === 429) {
      return apiMessage
        ? `Rate limited (429): ${apiMessage}`
        : "The provider rate-limited this request. Wait a moment and try again.";
    }
    if (apiMessage) {
      return `The request failed (${status}): ${apiMessage}`;
    }
    return `The request failed with status ${status}. Please try again.`;
  }

  function networkErrorMessage() {
    return "Could not reach the provider. Check your connection. A browser may block the request with CORS, and opening index.html from file:// or a local page can also cause this.";
  }

  async function parseJsonSafe(response) {
    try {
      return await response.json();
    } catch (_error) {
      return null;
    }
  }

  async function postJson(url, headers, body, provider, addActivity) {
    abortController = new AbortController();
    addActivity(`Sending request to ${provider.label}`);
    const response = await fetch(url, {
      method: "POST",
      headers,
      body: JSON.stringify(body),
      signal: abortController.signal,
    });
    addActivity("Response received");
    const payload = await parseJsonSafe(response);
    return { response, payload };
  }

  async function requestOpenAiCompatible(provider, apiKey, history, addActivity) {
    const body = {
      model: provider.model,
      messages: toOpenAiMessages(history),
    };
    const { response, payload } = await postJson(
      provider.url,
      {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      body,
      provider,
      addActivity
    );

    if (!response.ok) {
      throw new Error(friendlyHttpError(response.status, payload));
    }

    const message = payload?.choices?.[0]?.message;
    const text = cleanAssistantText(extractOpenAiText(message));
    if (!text) {
      throw new Error(`${provider.label} returned an empty response. Please try again.`);
    }
    return { text, reasoning: extractOpenAiReasoning(message) };
  }

  async function requestClaude(provider, apiKey, history, addActivity) {
    const body = {
      model: provider.model,
      max_tokens: 4096,
      system: SYSTEM_INSTRUCTION,
      messages: toAnthropicMessages(history),
    };
    const { response, payload } = await postJson(
      provider.url,
      {
        "Content-Type": "application/json",
        "x-api-key": apiKey,
        "anthropic-version": "2023-06-01",
        "anthropic-dangerous-direct-browser-access": "true",
      },
      body,
      provider,
      addActivity
    );

    if (!response.ok) {
      throw new Error(friendlyHttpError(response.status, payload));
    }

    const text = cleanAssistantText(extractClaudeText(payload));
    if (!text) {
      throw new Error("Claude returned an empty response. Please try again.");
    }
    return { text, reasoning: extractClaudeReasoning(payload) };
  }

  async function requestAssistantReply(provider, apiKey, history, addActivity) {
    if (provider.kind === "anthropic") {
      return requestClaude(provider, apiKey, history, addActivity);
    }
    return requestOpenAiCompatible(provider, apiKey, history, addActivity);
  }

  async function sendMessage() {
    if (isSending || isReadingImage) {
      return;
    }
    const text = messageInput.value.trim();
    const image = selectedImage;
    pruneExpiredChats();
    if (IS_DEMO && image) {
      showToast("Image upload and vision analysis are available in the full desktop app.");
      return;
    }
    if (!text && !image) {
      return;
    }

    const apiKey = currentApiKey();
    const detectedProvider = detectProvider(apiKey);
    if (!detectedProvider) {
      appendErrorMessage(keyErrorMessage(apiKey));
      return;
    }
    const provider = { ...detectedProvider, model: selectedModel(detectedProvider) };

    if (image && !["openai", "gemini", "claude"].includes(provider.id)) {
      showComposerError(IMAGE_PROVIDER_ERROR);
      return;
    }

    clearComposerError();
    appendUserMessage(text, image ? image.dataUrl : null);
    conversationHistory.push({
      role: "user",
      content: text,
      ...(image ? { image: image.dataUrl, mimeType: image.mimeType } : {}),
    });
    saveActiveChat();

    messageInput.value = "";
    imageInput.value = "";
    setSelectedImage(null);
    autoResizeTextarea();
    setSendingState(true);
    const startedAt = Date.now();
    const thoughtLog = [];
    const pendingMessage = appendPendingAssistantMessage(provider, thoughtLog, startedAt);

    try {
      pendingMessage.addActivity("Preparing request");
      if (image) {
        pendingMessage.addActivity("Attaching image payload");
      }
      const historyForRequest = IS_DEMO
        ? conversationHistory.map(({ image: _image, mimeType: _mimeType, ...message }) => message)
        : conversationHistory;
      const reply = await requestAssistantReply(provider, apiKey, historyForRequest, pendingMessage.addActivity);
      const thoughtDuration = Math.floor((Date.now() - startedAt) / 1000);
      conversationHistory.push({
        role: "assistant",
        content: reply.text,
        thoughtDuration,
        thoughtLog,
      });
      pendingMessage.finish(reply.text, thoughtDuration, reply.reasoning);
      saveActiveChat();
    } catch (error) {
      pendingMessage.remove();
      saveActiveChat();
      if (error && error.name === "AbortError") {
        return;
      }
      const message =
        error && error.name === "TypeError"
          ? networkErrorMessage()
          : error && error.message
            ? error.message
            : networkErrorMessage();
      appendErrorMessage(message);
    } finally {
      abortController = null;
      setSendingState(false);
      messageInput.focus();
    }
  }

  const homeView = document.getElementById("home-view");
  const chatView = document.getElementById("chat-view");
  const chatLogo = document.getElementById("chat-logo");
  const providerTabs = document.getElementById("provider-tabs");
  const providerFilename = document.getElementById("provider-filename");
  const providerCode = document.getElementById("provider-code");
  const TAB_ORDER = ["openai", "groq", "gemini", "claude", "openrouter", "xai"];

  function providerById(id) {
    return PROVIDERS.find((provider) => provider.id === id) || null;
  }

  function providerSnippet(provider) {
    if (provider.kind === "anthropic") {
      return [
        "prefix: " + provider.prefix,
        "endpoint: " + provider.url,
        "default_model: " + provider.model,
        "",
        "fetch(\"" + provider.url + "\", {",
        "  method: \"POST\",",
        "  headers: {",
        "    \"x-api-key\": key,",
        "    \"anthropic-version\": \"2023-06-01\"",
        "  },",
        "  body: JSON.stringify({",
        "    model: \"" + provider.model + "\",",
        "    system: SYSTEM_INSTRUCTION,",
        "    messages",
        "  })",
        "})",
      ].join("\n");
    }
    return [
      "prefix: " + provider.prefix,
      "endpoint: " + provider.url,
      "default_model: " + provider.model,
      "",
      "fetch(\"" + provider.url + "\", {",
      "  method: \"POST\",",
      "  headers: { Authorization: \"Bearer \" + key },",
      "  body: JSON.stringify({",
      "    model: \"" + provider.model + "\",",
      "    messages",
      "  })",
      "})",
    ].join("\n");
  }

  function showProvider(id) {
    const provider = providerById(id);
    if (!provider || !providerTabs || !providerFilename || !providerCode) {
      return;
    }
    providerTabs.querySelectorAll(".provider-tab").forEach((tab) => {
      const active = tab.dataset.provider === provider.id;
      tab.classList.toggle("is-active", active);
      tab.setAttribute("aria-selected", active ? "true" : "false");
    });
    providerFilename.textContent = provider.id + ".config.json";
    providerCode.textContent = providerSnippet(provider);
  }

  function renderProviderTabs() {
    if (!providerTabs) {
      return;
    }
    providerTabs.innerHTML = "";
    TAB_ORDER.forEach((id) => {
      const provider = providerById(id);
      if (!provider) {
        return;
      }
      const tab = document.createElement("button");
      tab.type = "button";
      tab.className = "provider-tab";
      tab.dataset.provider = provider.id;
      tab.setAttribute("role", "tab");
      const cursor = document.createElement("span");
      cursor.className = "tab-cursor";
      cursor.setAttribute("aria-hidden", "true");
      tab.appendChild(cursor);
      tab.appendChild(document.createTextNode(provider.label + " " + provider.prefix));
      tab.addEventListener("click", () => showProvider(provider.id));
      providerTabs.appendChild(tab);
    });
    showProvider("openai");
  }

  const verifyModal = document.getElementById("verify-modal");
  const verifyError = document.getElementById("verify-error");
  const turnstileScript = document.getElementById("turnstile-script");
  const turnstileContainer = document.getElementById("turnstile-widget");
  const TURNSTILE_SITE_KEY = "0x4AAAAAAG8P4ez07U6I4D6V";
  const VERIFY_FLAG = "ai_terminal_human_verified";
  let turnstileRendered = false;

  function openTerminal() {
    homeView.classList.add("hidden");
    chatView.classList.remove("hidden");
    messageInput.focus();
  }

  function openSettings() {
    restoreApiKey();
    settingsModal.classList.remove("hidden");
    apiKeyInput.focus();
  }

  function closeSettings() {
    settingsModal.classList.add("hidden");
    openSettingsBtn.focus();
  }

  function renderAccountTrigger() {
    document.querySelectorAll(".js-open-terminal").forEach((button) => {
      button.textContent = authUser ? "Open Terminal" : "Sign in";
    });
    if (!authUser) {
      accountTrigger.textContent = "Sign in";
      accountTrigger.title = "Sign in to your account";
      accountTrigger.setAttribute("aria-label", "Sign in");
      return;
    }
    const email = authUser.email || "Account";
    accountTrigger.textContent = email;
    accountTrigger.title = email;
    accountTrigger.setAttribute("aria-label", `Account for ${email}`);
  }

  function renderAccountDetails() {
    if (!authUser) {
      return;
    }
    accountEmail.textContent = authUser.email || "Unavailable";
    const joinedAt = Date.parse(authUser.created_at || "");
    accountJoined.textContent = Number.isFinite(joinedAt)
      ? new Intl.DateTimeFormat(undefined, { dateStyle: "medium" }).format(new Date(joinedAt))
      : "Unavailable";
  }

  function setAuthUser(user) {
    authUser = user;
    renderAccountTrigger();
    if (!authUser) {
      resetDeleteAccountConfirmation();
    }
    if (!accountModal.classList.contains("hidden")) {
      if (authUser) {
        renderAccountDetails();
      } else {
        accountModal.classList.add("hidden");
      }
    }
  }

  function requireSupabaseClient() {
    if (!supabaseClient) {
      throw new Error("Authentication is unavailable because the Supabase client could not be loaded.");
    }
    return supabaseClient;
  }

  async function initializeAuth() {
    if (!supabaseClient) {
      return;
    }
    supabaseClient.auth.onAuthStateChange((_event, session) => {
      setAuthUser(session?.user || null);
    });
    const { data, error } = await supabaseClient.auth.getSession();
    if (error) {
      throw error;
    }
    setAuthUser(data.session?.user || null);
  }

  function setAuthMode(mode) {
    authMode = mode;
    const isSignUp = mode === "sign-up";
    authTitle.textContent = isSignUp ? "Create account" : "Sign in";
    authSubmitBtn.textContent = isSignUp ? "Create account" : "Sign in";
    authPassword.autocomplete = isSignUp ? "new-password" : "current-password";
    confirmPasswordField.classList.toggle("hidden", !isSignUp);
    authConfirmPassword.required = isSignUp;
    signInTab.classList.toggle("is-active", !isSignUp);
    signInTab.setAttribute("aria-selected", String(!isSignUp));
    signInTab.tabIndex = isSignUp ? -1 : 0;
    signUpTab.classList.toggle("is-active", isSignUp);
    signUpTab.setAttribute("aria-selected", String(isSignUp));
    signUpTab.tabIndex = isSignUp ? 0 : -1;
    authError.classList.remove("is-success");
    authError.classList.add("hidden");
    authError.textContent = "";
  }

  function openAuthModal() {
    setAuthMode("sign-in");
    authForm.reset();
    authModal.classList.remove("hidden");
    authEmail.focus();
  }

  function closeAuthModal() {
    authModal.classList.add("hidden");
    accountTrigger.focus();
  }

  function openAccountModal() {
    if (!authUser) {
      openAuthModal();
      return;
    }
    resetDeleteAccountConfirmation();
    renderAccountDetails();
    accountModal.classList.remove("hidden");
    closeAccountBtn.focus();
  }

  function closeAccountModal() {
    accountModal.classList.add("hidden");
    accountTrigger.focus();
  }

  function showAuthError(message) {
    authError.textContent = message;
    authError.classList.remove("is-success");
    authError.classList.remove("hidden");
  }

  async function signInWithEmail(email, password) {
    if (!email || !password) {
      throw new Error("Enter an email and password.");
    }
    const { data, error } = await requireSupabaseClient().auth.signInWithPassword({ email, password });
    if (error) {
      throw error;
    }
    setAuthUser(data.user);
    return data.user;
  }

  async function signUpWithEmail(email, password) {
    if (!email || !password) {
      throw new Error("Enter an email and password.");
    }
    const { data, error } = await requireSupabaseClient().auth.signUp({ email, password });
    if (error) {
      throw error;
    }
    setAuthUser(data.session?.user || null);
    return data;
  }

  async function signOutUser() {
    const { error } = await requireSupabaseClient().auth.signOut();
    if (error) {
      throw error;
    }
    setAuthUser(null);
  }

  async function signInWithOAuth(provider) {
    authError.classList.add("hidden");
    const redirectTo = `${window.location.origin}${window.location.pathname}`;
    const { error } = await requireSupabaseClient().auth.signInWithOAuth({
      provider,
      options: { redirectTo },
    });
    if (error) {
      throw error;
    }
  }

  function resetDeleteAccountConfirmation() {
    deleteAccountConfirmation.classList.add("hidden");
    deleteAccountError.classList.add("hidden");
    deleteAccountError.textContent = "";
    deleteAccountBtn.disabled = false;
    confirmDeleteAccountBtn.disabled = false;
  }

  function showDeleteAccountError(message) {
    deleteAccountError.textContent = message;
    deleteAccountError.classList.remove("hidden");
  }

  async function confirmDeleteAccount() {
    deleteAccountError.classList.add("hidden");
    deleteAccountBtn.disabled = true;
    confirmDeleteAccountBtn.disabled = true;
    signOutBtn.disabled = true;
    try {
      const { error } = await requireSupabaseClient().rpc("delete_user");
      if (error) {
        throw error;
      }
      const { error: signOutError } = await requireSupabaseClient().auth.signOut({ scope: "local" });
      if (signOutError) {
        throw new Error(`Account deleted, but the local session could not be cleared: ${signOutError.message}`);
      }
      setAuthUser(null);
      closeAccountModal();
      showToast("Account deleted.");
    } catch (error) {
      showDeleteAccountError(error instanceof Error ? error.message : "Could not delete the account.");
      deleteAccountBtn.disabled = false;
      confirmDeleteAccountBtn.disabled = false;
    } finally {
      signOutBtn.disabled = false;
    }
  }

  async function submitAuthForm(event) {
    event.preventDefault();
    authError.classList.add("hidden");
    const email = authEmail.value.trim();
    const password = authPassword.value;
    if (!authEmail.validity.valid) {
      showAuthError("Enter a valid email address.");
      authEmail.focus();
      return;
    }
    if (password.length < 8) {
      showAuthError("Password must be at least 8 characters.");
      authPassword.focus();
      return;
    }
    if (authMode === "sign-up" && password !== authConfirmPassword.value) {
      showAuthError("Passwords do not match.");
      authConfirmPassword.focus();
      return;
    }
    try {
      if (authMode === "sign-up") {
        const data = await signUpWithEmail(email, password);
        if (!data.session) {
          authForm.reset();
          showAuthError("Account created. Check your email to confirm your address, then sign in.");
          authError.classList.add("is-success");
          return;
        }
      } else {
        await signInWithEmail(email, password);
      }
      authForm.reset();
      closeAuthModal();
    } catch (error) {
      showAuthError(error instanceof Error ? error.message : "Authentication failed. Please try again.");
    }
  }

  function closeVerifyModal() {
    if (verifyModal) {
      verifyModal.classList.add("hidden");
    }
  }

  let pendingVerifyError = "";

  function showVerifyError(message) {
    pendingVerifyError = String(message).replace(/^\[ERR\]\s*/, "");
    if (!verifyError) {
      return;
    }
    verifyError.textContent = pendingVerifyError;
    if (verifyModal && !verifyModal.classList.contains("hidden")) {
      verifyError.classList.remove("hidden");
    }
  }

  function clearVerifyError() {
    pendingVerifyError = "";
    if (verifyError) {
      verifyError.textContent = "";
      verifyError.classList.add("hidden");
    }
  }

  function renderTurnstileWidget() {
    if (!verifyModal || verifyModal.classList.contains("hidden") || turnstileRendered) {
      return;
    }
    if (!window.turnstile || typeof window.turnstile.render !== "function") {
      showVerifyError("[ERR] Verification script is unavailable. Check your connection and try again.");
      return;
    }
    try {
      window.turnstile.render(turnstileContainer, {
        sitekey: TURNSTILE_SITE_KEY,
        callback: window.onTurnstileSuccess,
        "error-callback": window.onTurnstileError,
        "expired-callback": window.onTurnstileExpired,
      });
      turnstileRendered = true;
      clearVerifyError();
    } catch (error) {
      console.error("Turnstile widget render failed:", error);
      showVerifyError("[ERR] Verification widget could not be rendered. Try again.");
    }
  }

  function requestTerminal() {
    if (!authUser) {
      openAuthModal();
      return;
    }
    if (sessionStorage.getItem(VERIFY_FLAG) === "true") {
      closeVerifyModal();
      openTerminal();
      return;
    }
    if (verifyError) {
      if (pendingVerifyError) {
        verifyError.textContent = pendingVerifyError;
        verifyError.classList.remove("hidden");
      } else {
        verifyError.classList.add("hidden");
      }
    }
    if (verifyModal) {
      verifyModal.classList.remove("hidden");
      renderTurnstileWidget();
    }
  }

  window.onTurnstileSuccess = function () {
    pendingVerifyError = "";
    sessionStorage.setItem(VERIFY_FLAG, "true");
    closeVerifyModal();
    openTerminal();
  };

  window.onTurnstileError = function () {
    showVerifyError("[ERR] Verification failed. Try again.");
  };

  window.onTurnstileExpired = function () {
    showVerifyError("[ERR] Verification expired. Try again.");
  };

  if (turnstileScript) {
    turnstileScript.addEventListener("load", () => {
      if (verifyModal && !verifyModal.classList.contains("hidden")) {
        clearVerifyError();
        renderTurnstileWidget();
      }
    });
    turnstileScript.addEventListener("error", () => {
      showVerifyError("[ERR] Verification script failed to load. Check your connection and try again.");
    });
  }

  function showHome() {
    chatView.classList.add("hidden");
    homeView.classList.remove("hidden");
  }

  document.querySelectorAll(".js-open-terminal").forEach((button) => {
    button.addEventListener("click", requestTerminal);
  });
  if (chatLogo) {
    chatLogo.addEventListener("click", showHome);
  }
  document.querySelectorAll(".js-provider-jump").forEach((button) => {
    button.addEventListener("click", () => {
      showProvider(button.dataset.provider);
      const section = document.getElementById("providers");
      if (section) {
        section.scrollIntoView({ behavior: "smooth", block: "start" });
      }
    });
  });
  renderProviderTabs();

  saveKeyBtn.addEventListener("click", saveApiKey);
  openSettingsBtn.addEventListener("click", openSettings);
  closeSettingsBtn.addEventListener("click", closeSettings);
  settingsModal.addEventListener("click", (event) => {
    if (event.target === settingsModal) {
      closeSettings();
    }
  });
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && !settingsModal.classList.contains("hidden")) {
      closeSettings();
    } else if (event.key === "Escape" && !authModal.classList.contains("hidden")) {
      closeAuthModal();
    } else if (event.key === "Escape" && !accountModal.classList.contains("hidden")) {
      closeAccountModal();
    }
  });
  accountTrigger.addEventListener("click", openAccountModal);
  closeAuthBtn.addEventListener("click", closeAuthModal);
  authModal.addEventListener("click", (event) => {
    if (event.target === authModal) {
      closeAuthModal();
    }
  });
  signInTab.addEventListener("click", () => setAuthMode("sign-in"));
  signUpTab.addEventListener("click", () => setAuthMode("sign-up"));
  authForm.addEventListener("submit", submitAuthForm);
  googleAuthBtn.addEventListener("click", async () => {
    try {
      await signInWithOAuth("google");
    } catch (error) {
      showAuthError(error instanceof Error ? error.message : "Google sign-in failed. Please try again.");
    }
  });
  githubAuthBtn.addEventListener("click", async () => {
    try {
      await signInWithOAuth("github");
    } catch (error) {
      showAuthError(error instanceof Error ? error.message : "GitHub sign-in failed. Please try again.");
    }
  });
  closeAccountBtn.addEventListener("click", closeAccountModal);
  accountModal.addEventListener("click", (event) => {
    if (event.target === accountModal) {
      closeAccountModal();
    }
  });
  signOutBtn.addEventListener("click", async () => {
    try {
      await signOutUser();
      closeAccountModal();
    } catch (error) {
      showToast(error instanceof Error ? error.message : "Could not sign out.");
    }
  });
  deleteAccountBtn.addEventListener("click", () => {
    deleteAccountError.classList.add("hidden");
    deleteAccountConfirmation.classList.remove("hidden");
    confirmDeleteAccountBtn.focus();
  });
  cancelDeleteAccountBtn.addEventListener("click", () => {
    resetDeleteAccountConfirmation();
    deleteAccountBtn.focus();
  });
  confirmDeleteAccountBtn.addEventListener("click", confirmDeleteAccount);
  modelSelect.addEventListener("change", updateComposerProvider);
  sidebarToggle.addEventListener("click", () => {
    const expanded = chatView.classList.toggle("is-sidebar-open");
    sidebarToggle.setAttribute("aria-expanded", String(expanded));
  });
  newChatBtn.addEventListener("click", newChat);
  exportChatsBtn.addEventListener("click", exportChats);
  importChatsBtn.addEventListener("click", () => importChatsInput.click());
  importChatsInput.addEventListener("change", () => {
    const file = importChatsInput.files && importChatsInput.files[0];
    if (file) {
      importChats(file);
    }
  });
  apiKeyInput.addEventListener("input", clearComposerError);
  apiKeyInput.addEventListener("input", updateComposerProvider);

  composerForm.addEventListener("submit", (event) => {
    event.preventDefault();
    sendMessage();
  });

  messageInput.addEventListener("input", autoResizeTextarea);
  imageUploadBtn.addEventListener("click", () => {
    if (IS_DEMO) {
      showToast("Image upload and vision analysis are available in the full desktop app.");
      return;
    }
    imageInput.click();
  });
  imageInput.addEventListener("change", () => {
    const file = imageInput.files && imageInput.files[0];
    if (file) {
      readImageFile(file);
    }
    imageInput.value = "";
  });
  removeImageBtn.addEventListener("click", () => {
    imageInput.value = "";
    setSelectedImage(null);
    clearComposerError();
  });
  messageInput.addEventListener("input", clearComposerError);

  messageInput.addEventListener("keydown", (event) => {
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      sendMessage();
    }
  });

  clearObsoleteSettings();
  renderAccountTrigger();
  initializeAuth().catch((error) => {
    showToast(error instanceof Error ? `Could not restore your Supabase session: ${error.message}` :
      "Could not restore your Supabase session.");
  });
  restoreApiKey();
  chats = readSavedChats();
  demoNotice.hidden = !IS_DEMO;
  updateComposerControls();
  const mostRecentChat = chats
    .slice()
    .sort((left, right) => Date.parse(right.updatedAt) - Date.parse(left.updatedAt))[0];
  displayChat(mostRecentChat || null);
  autoResizeTextarea();
})();
