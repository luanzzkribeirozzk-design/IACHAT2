// ====== LN CHAT IA ======

const GROQ_API_KEY = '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';
const GROQ_URL = 'https://api.groq.com/openai/v1/chat/completions';

const STORAGE_KEY = 'lnchatia_conversations';
const SETTINGS_KEY = 'lnchatia_settings';

let conversations = [];
let currentConversationId = null;
let settings = {
  aiName: 'LN Assistant',
  aiPersonality: 'Sou um assistente amigável, inteligente e sempre pronto para ajudar.',
  aiTone: 'Profissional',
  aiModel: 'llama-3.3-70b-versatile',
};

// ===== DOM refs =====
const sidebar = document.getElementById('sidebar');
const sidebarOverlay = document.getElementById('sidebarOverlay');
const openSidebarBtn = document.getElementById('openSidebar');
const closeSidebarBtn = document.getElementById('closeSidebar');
const newChatBtn = document.getElementById('newChatBtn');
const tabs = document.querySelectorAll('.tab');
const tabPanes = document.querySelectorAll('.tab-pane');
const historyList = document.getElementById('historyList');
const messagesEl = document.getElementById('messages');
const welcomeEl = document.getElementById('welcome');
const chatArea = document.getElementById('chatArea');
const messageInput = document.getElementById('messageInput');
const sendBtn = document.getElementById('sendBtn');

const aiNameInput = document.getElementById('aiName');
const aiPersonalityInput = document.getElementById('aiPersonality');
const aiToneInput = document.getElementById('aiTone');
const aiModelInput = document.getElementById('aiModel');
const saveSettingsBtn = document.getElementById('saveSettingsBtn');
const clearHistoryBtn = document.getElementById('clearHistoryBtn');

// ===== Storage =====
function loadData() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    conversations = raw ? JSON.parse(raw) : [];
  } catch {
    conversations = [];
  }
  try {
    const rawSettings = localStorage.getItem(SETTINGS_KEY);
    if (rawSettings) settings = { ...settings, ...JSON.parse(rawSettings) };
  } catch {
    /* ignore */
  }
}

function saveConversations() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(conversations));
}

function saveSettings() {
  localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
}

// ===== Sidebar =====
function openSidebar() {
  sidebar.classList.add('open');
  sidebarOverlay.classList.add('visible');
}

function closeSidebarFn() {
  sidebar.classList.remove('open');
  sidebarOverlay.classList.remove('visible');
}

openSidebarBtn.addEventListener('click', openSidebar);
closeSidebarBtn.addEventListener('click', closeSidebarFn);
sidebarOverlay.addEventListener('click', closeSidebarFn);

// ===== Tabs =====
tabs.forEach((tab) => {
  tab.addEventListener('click', () => {
    tabs.forEach((t) => t.classList.remove('active'));
    tabPanes.forEach((p) => p.classList.remove('active'));
    tab.classList.add('active');
    document.getElementById(`tab-${tab.dataset.tab}`).classList.add('active');
  });
});

// ===== Settings =====
function populateSettingsForm() {
  aiNameInput.value = settings.aiName;
  aiPersonalityInput.value = settings.aiPersonality;
  aiToneInput.value = settings.aiTone;
  aiModelInput.value = settings.aiModel;
}

saveSettingsBtn.addEventListener('click', () => {
  settings.aiName = aiNameInput.value.trim() || 'LN Assistant';
  settings.aiPersonality = aiPersonalityInput.value.trim();
  settings.aiTone = aiToneInput.value;
  settings.aiModel = aiModelInput.value;
  saveSettings();
  toast('Configurações salvas!');
});

clearHistoryBtn.addEventListener('click', () => {
  if (!confirm('Tem certeza que deseja apagar todas as conversas?')) return;
  conversations = [];
  currentConversationId = null;
  saveConversations();
  renderHistory();
  startNewConversation();
});

// ===== Conversations =====
function startNewConversation() {
  const conv = {
    id: 'c_' + Date.now(),
    title: 'Nova conversa',
    createdAt: Date.now(),
    messages: [],
  };
  conversations.unshift(conv);
  currentConversationId = conv.id;
  saveConversations();
  renderHistory();
  renderMessages();
  closeSidebarFn();
}

newChatBtn.addEventListener('click', startNewConversation);

function getCurrentConversation() {
  return conversations.find((c) => c.id === currentConversationId);
}

function renderHistory() {
  historyList.innerHTML = '';
  if (conversations.length === 0) {
    historyList.innerHTML = '<p class="empty-hint">Nenhuma conversa ainda</p>';
    return;
  }
  conversations.forEach((conv) => {
    const item = document.createElement('div');
    item.className = 'history-item' + (conv.id === currentConversationId ? ' active' : '');
    const title = conv.messages.length > 0
      ? conv.messages[0].content.slice(0, 40)
      : conv.title;
    const date = new Date(conv.createdAt);
    item.innerHTML = `<p>${escapeHtml(title)}</p><span>${date.toLocaleDateString('pt-BR')} ${date.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}</span>`;
    item.addEventListener('click', () => {
      currentConversationId = conv.id;
      renderHistory();
      renderMessages();
      closeSidebarFn();
    });
    historyList.appendChild(item);
  });
}

function renderMessages() {
  const conv = getCurrentConversation();
  messagesEl.innerHTML = '';

  if (!conv || conv.messages.length === 0) {
    welcomeEl.classList.remove('hidden');
    return;
  }

  welcomeEl.classList.add('hidden');

  conv.messages.forEach((msg) => {
    messagesEl.appendChild(buildMessageEl(msg));
  });

  scrollToBottom();
}

function buildMessageEl(msg) {
  const div = document.createElement('div');
  div.className = `msg ${msg.role === 'user' ? 'user' : (msg.error ? 'error' : 'assistant')}`;
  const time = new Date(msg.timestamp).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
  div.innerHTML = `${escapeHtml(msg.content)}<span class="msg-time">${time}</span>`;
  return div;
}

function escapeHtml(str) {
  const div = document.createElement('div');
  div.textContent = str;
  return div.innerHTML;
}

function scrollToBottom() {
  requestAnimationFrame(() => {
    chatArea.scrollTop = chatArea.scrollHeight;
  });
}

// ===== Sending messages =====
async function sendMessage() {
  const text = messageInput.value.trim();
  if (!text) return;

  let conv = getCurrentConversation();
  if (!conv) {
    conv = {
      id: 'c_' + Date.now(),
      title: 'Nova conversa',
      createdAt: Date.now(),
      messages: [],
    };
    conversations.unshift(conv);
    currentConversationId = conv.id;
  }

  const userMsg = { role: 'user', content: text, timestamp: Date.now() };
  conv.messages.push(userMsg);
  saveConversations();
  renderHistory();
  renderMessages();

  messageInput.value = '';
  messageInput.focus();

  showTyping();

  try {
    const reply = await callGroqAPI(conv.messages);
    hideTyping();
    const assistantMsg = { role: 'assistant', content: reply, timestamp: Date.now() };
    conv.messages.push(assistantMsg);
    saveConversations();
    renderHistory();
    renderMessages();
  } catch (err) {
    hideTyping();
    const errorMsg = {
      role: 'assistant',
      content: 'Erro ao conectar com a IA: ' + (err.message || 'tente novamente.'),
      timestamp: Date.now(),
      error: true,
    };
    conv.messages.push(errorMsg);
    saveConversations();
    renderMessages();
  }
}

function showTyping() {
  const typing = document.createElement('div');
  typing.className = 'typing';
  typing.id = 'typingIndicator';
  typing.innerHTML = '<span></span><span></span><span></span>';
  messagesEl.appendChild(typing);
  scrollToBottom();
}

function hideTyping() {
  const el = document.getElementById('typingIndicator');
  if (el) el.remove();
}

async function callGroqAPI(messageHistory) {
  const systemPrompt = buildSystemPrompt();

  const apiMessages = [
    { role: 'system', content: systemPrompt },
    ...messageHistory.slice(-20).map((m) => ({ role: m.role, content: m.content })),
  ];

  const response = await fetch(GROQ_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${GROQ_API_KEY}`,
    },
    body: JSON.stringify({
      model: settings.aiModel,
      messages: apiMessages,
      temperature: 0.7,
      max_tokens: 2048,
    }),
  });

  if (!response.ok) {
    const errData = await response.json().catch(() => ({}));
    throw new Error(errData?.error?.message || `Erro ${response.status}`);
  }

  const data = await response.json();
  return data.choices?.[0]?.message?.content?.trim() || '(sem resposta)';
}

function buildSystemPrompt() {
  return `Você é ${settings.aiName}, um assistente de IA. ${settings.aiPersonality} Mantenha um tom de voz ${settings.aiTone.toLowerCase()}. Responda sempre em português do Brasil, de forma clara e útil.`;
}

sendBtn.addEventListener('click', sendMessage);
messageInput.addEventListener('keydown', (e) => {
  if (e.key === 'Enter') {
    e.preventDefault();
    sendMessage();
  }
});

// ===== Toast =====
let toastTimeout;
function toast(msg) {
  let el = document.getElementById('toast');
  if (!el) {
    el = document.createElement('div');
    el.id = 'toast';
    el.style.position = 'fixed';
    el.style.bottom = '90px';
    el.style.left = '50%';
    el.style.transform = 'translateX(-50%)';
    el.style.background = '#160f2b';
    el.style.border = '1px solid #2d1f4a';
    el.style.color = '#ece9f5';
    el.style.padding = '10px 20px';
    el.style.borderRadius = '10px';
    el.style.fontSize = '13px';
    el.style.zIndex = '100';
    el.style.boxShadow = '0 0 16px rgba(139,92,246,0.45)';
    el.style.transition = 'opacity 0.3s ease';
    document.body.appendChild(el);
  }
  el.textContent = msg;
  el.style.opacity = '1';
  clearTimeout(toastTimeout);
  toastTimeout = setTimeout(() => {
    el.style.opacity = '0';
  }, 2000);
}

// ===== Init =====
function init() {
  loadData();
  populateSettingsForm();

  if (conversations.length > 0) {
    currentConversationId = conversations[0].id;
  }

  renderHistory();
  renderMessages();
}

init();
