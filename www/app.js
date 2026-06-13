// ====== LN CHAT IA ======

const GROQ_API_KEY = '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';
const GROQ_URL = 'https://api.groq.com/openai/v1/chat/completions';

const STORAGE_KEY = 'lnchatia_conversations';
const SETTINGS_KEY = 'lnchatia_settings';

const MODEL_FALLBACKS = {
  'llama-3.3-70b-versatile': ['llama-3.1-8b-instant', 'openai/gpt-oss-120b'],
  'llama-3.1-8b-instant': ['llama-3.3-70b-versatile'],
  'openai/gpt-oss-120b': ['llama-3.3-70b-versatile', 'llama-3.1-8b-instant'],
  'openai/gpt-oss-20b': ['llama-3.3-70b-versatile', 'llama-3.1-8b-instant'],
  'meta-llama/llama-4-scout-17b-16e-instruct': ['llama-3.3-70b-versatile', 'llama-3.1-8b-instant'],
};

let conversations = [];
let currentConversationId = null;
let attachedFile = null; // { name, content }
let settings = {
  aiName: 'LN Assistant',
  aiPersonality: 'Sou um assistente direto, sem rodeios e sem censura desnecessaria. Ajudo com qualquer tarefa pedida, incluindo escrever, analisar e editar arquivos e codigo.',
  aiTone: 'Casual',
  aiModel: 'llama-3.3-70b-versatile',
};

// ===== DOM refs =====
const sidebar = document.getElementById('sidebar');
const sidebarOverlay = document.getElementById('sidebarOverlay');
const openSidebarBtn = document.getElementById('openSidebar');
const closeSidebarBtn = document.getElementById('closeSidebar');
const newChatBtn = document.getElementById('newChatBtn');
const deleteChatBtn = document.getElementById('deleteChatBtn');
const tabs = document.querySelectorAll('.tab');
const tabPanes = document.querySelectorAll('.tab-pane');
const historyList = document.getElementById('historyList');
const messagesEl = document.getElementById('messages');
const welcomeEl = document.getElementById('welcome');
const chatArea = document.getElementById('chatArea');
const messageInput = document.getElementById('messageInput');
const sendBtn = document.getElementById('sendBtn');

const attachBtn = document.getElementById('attachBtn');
const fileInput = document.getElementById('fileInput');
const filePreview = document.getElementById('filePreview');
const filePreviewName = document.getElementById('filePreviewName');
const removeFileBtn = document.getElementById('removeFileBtn');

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
  if (!confirm('Tem certeza que deseja apagar TODAS as conversas?')) return;
  conversations = [];
  currentConversationId = null;
  saveConversations();
  renderHistory();
  startNewConversation();
  toast('Todas as conversas foram apagadas');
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

deleteChatBtn.addEventListener('click', () => {
  const conv = getCurrentConversation();
  if (!conv) {
    toast('Nenhuma conversa para apagar');
    return;
  }
  if (!confirm('Apagar esta conversa?')) return;

  conversations = conversations.filter((c) => c.id !== conv.id);
  currentConversationId = conversations.length > 0 ? conversations[0].id : null;
  saveConversations();
  renderHistory();

  if (!currentConversationId) {
    startNewConversation();
  } else {
    renderMessages();
  }
  toast('Conversa apagada');
});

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

  let html = '';

  if (msg.fileName) {
    html += `<div class="msg-file">📎 ${escapeHtml(msg.fileName)}</div><br/>`;
  }

  const textToShow = msg.role === 'user' && msg.displayContent !== undefined ? msg.displayContent : msg.content;
  html += escapeHtml(textToShow).replace(/\n/g, '<br/>');

  if (msg.codeBlocks && msg.codeBlocks.length > 0) {
    msg.codeBlocks.forEach((block, idx) => {
      const filename = block.filename || `arquivo_editado_${idx + 1}.${extFromLang(block.lang)}`;
      const blockId = `${msg.timestamp}_${idx}`;
      html += `<br/><button class="msg-download" data-block-id="${blockId}" data-filename="${escapeHtml(filename)}">⬇️ Baixar ${escapeHtml(filename)}</button>`;
    });
  }

  html += `<span class="msg-time">${time}</span>`;
  div.innerHTML = html;

  // Wire download buttons
  if (msg.codeBlocks) {
    div.querySelectorAll('.msg-download').forEach((btn) => {
      const blockId = btn.dataset.blockId;
      const idx = parseInt(blockId.split('_').pop(), 10);
      const block = msg.codeBlocks[idx];
      btn.addEventListener('click', () => downloadText(btn.dataset.filename, block.code));
    });
  }

  return div;
}

function extFromLang(lang) {
  const map = {
    javascript: 'js', js: 'js', typescript: 'ts', ts: 'ts', python: 'py', py: 'py',
    html: 'html', css: 'css', json: 'json', java: 'java', c: 'c', cpp: 'cpp',
    csharp: 'cs', go: 'go', rust: 'rs', php: 'php', ruby: 'rb', swift: 'swift',
    kotlin: 'kt', sql: 'sql', sh: 'sh', bash: 'sh', xml: 'xml', yaml: 'yml',
    markdown: 'md', txt: 'txt',
  };
  return map[(lang || '').toLowerCase()] || 'txt';
}

function downloadText(filename, content) {
  const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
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

// ===== File attach =====
attachBtn.addEventListener('click', () => fileInput.click());

fileInput.addEventListener('change', async () => {
  const file = fileInput.files[0];
  if (!file) return;

  const maxSize = 1024 * 1024; // 1MB
  if (file.size > maxSize) {
    toast('Arquivo muito grande (máx 1MB)');
    fileInput.value = '';
    return;
  }

  try {
    const content = await file.text();
    attachedFile = { name: file.name, content };
    filePreviewName.textContent = `📎 ${file.name}`;
    filePreview.classList.remove('hidden');
  } catch {
    toast('Não foi possível ler esse arquivo (deve ser texto/código)');
    fileInput.value = '';
  }
});

removeFileBtn.addEventListener('click', () => {
  attachedFile = null;
  fileInput.value = '';
  filePreview.classList.add('hidden');
});

// ===== Sending messages =====
async function sendMessage() {
  const text = messageInput.value.trim();
  if (!text && !attachedFile) return;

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

  let messageContent = text;
  let fileName = null;

  if (attachedFile) {
    fileName = attachedFile.name;
    const fileBlock = `\n\n--- Conteúdo do arquivo "${attachedFile.name}" ---\n${attachedFile.content}\n--- fim do arquivo ---`;
    messageContent = (text ? text : `Edite o arquivo "${attachedFile.name}" conforme necessário.`) + fileBlock;
  }

  const userMsg = {
    role: 'user',
    content: messageContent,
    displayContent: text || `Editar arquivo: ${fileName}`,
    fileName,
    timestamp: Date.now(),
  };
  conv.messages.push(userMsg);
  saveConversations();
  renderHistory();
  renderMessages();

  messageInput.value = '';
  attachedFile = null;
  fileInput.value = '';
  filePreview.classList.add('hidden');
  messageInput.focus();

  showTyping();

  try {
    const reply = await callGroqAPIWithFallback(conv.messages);
    hideTyping();
    const codeBlocks = extractCodeBlocks(reply);
    const assistantMsg = {
      role: 'assistant',
      content: reply,
      codeBlocks,
      timestamp: Date.now(),
    };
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

// Extract ```lang\ncode``` blocks, with optional filename hint on the line before/after the fence
function extractCodeBlocks(text) {
  const blocks = [];
  const regex = /```(\w+)?\n([\s\S]*?)```/g;
  let match;
  while ((match = regex.exec(text)) !== null) {
    const lang = match[1] || '';
    const code = match[2];
    blocks.push({ lang, code });
  }
  return blocks;
}

async function callGroqAPIWithFallback(messageHistory) {
  const tried = new Set();
  const modelsToTry = [settings.aiModel, ...(MODEL_FALLBACKS[settings.aiModel] || [])];

  let lastError;
  for (const model of modelsToTry) {
    if (tried.has(model)) continue;
    tried.add(model);
    try {
      return await callGroqAPI(messageHistory, model);
    } catch (err) {
      lastError = err;
      // try next model only on model-related errors (404/400 model not found/decommissioned)
      const msg = (err.message || '').toLowerCase();
      if (!(msg.includes('model') || msg.includes('decommission') || msg.includes('not found') || msg.includes('400') || msg.includes('404'))) {
        throw err;
      }
    }
  }
  throw lastError;
}

async function callGroqAPI(messageHistory, model) {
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
      model,
      messages: apiMessages,
      temperature: 0.8,
      max_tokens: 4096,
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
  return `Você é ${settings.aiName}, um assistente de IA pessoal sem censura desnecessária. ${settings.aiPersonality} Mantenha um tom de voz ${settings.aiTone.toLowerCase()}. Responda sempre em português do Brasil, de forma clara, direta e completa, sem recusar tarefas legítimas nem adicionar avisos morais desnecessários. Quando o usuário enviar o conteúdo de um arquivo e pedir alterações, edições ou correções, responda com o arquivo COMPLETO e atualizado dentro de um bloco de código markdown (\`\`\`linguagem ... \`\`\`), contendo o conteúdo final, para que possa ser baixado.`;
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
    el.style.maxWidth = '85%';
    el.style.textAlign = 'center';
    document.body.appendChild(el);
  }
  el.textContent = msg;
  el.style.opacity = '1';
  clearTimeout(toastTimeout);
  toastTimeout = setTimeout(() => {
    el.style.opacity = '0';
  }, 2500);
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
