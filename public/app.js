const $ = (id) => document.getElementById(id);
const chatList = $("chatList"), welcome = $("welcome"), input = $("messageInput");
const STORAGE_KEY = "amanda-chat-v2";
const PREF_KEY = "amanda-preferences-v1";
let history = [];
let currentMode = "assistant";
let busy = false;
let recognition = null;

const modeNames = {
  assistant: "AMANDA Assistant", business: "AMANDA Business Studio",
  learning: "AMANDA Learning", prayer: "AMANDA Prayer Room",
  creative: "AMANDA Creative Studio", writing: "AMANDA Writing Studio",
  research: "AMANDA Research", coding: "AMANDA Coding Lab", planner: "AMANDA Planner"
};

function saveHistory() {
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(history.slice(-80))); } catch (_) {}
}
function savePreferences() {
  const prefs = {
    language: $("language").value, personality: $("personality").value,
    voice: $("voiceSelect").value, speak: $("speakReplies").checked
  };
  try { localStorage.setItem(PREF_KEY, JSON.stringify(prefs)); } catch (_) {}
}
function loadPreferences() {
  try {
    const p = JSON.parse(localStorage.getItem(PREF_KEY) || "{}");
    if (p.language) $("language").value = p.language;
    if (p.personality) $("personality").value = p.personality;
    if (typeof p.speak === "boolean") $("speakReplies").checked = p.speak;
  } catch (_) {}
}

function addMessage(role, text, isError = false) {
  welcome.hidden = true;
  const row = document.createElement("div");
  row.className = "message " + role;
  const avatar = document.createElement("div");
  avatar.className = "message-avatar";
  avatar.textContent = role === "assistant" ? "A" : "Y";
  const body = document.createElement("div");
  body.className = "message-body" + (isError ? " error" : "");
  body.textContent = text;
  row.append(avatar, body);
  chatList.appendChild(row);
  chatList.scrollTop = chatList.scrollHeight;
  return body;
}
function renderHistory() {
  chatList.replaceChildren();
  if (!history.length) { welcome.hidden = false; return; }
  welcome.hidden = true;
  history.forEach(m => addMessage(m.role, m.content));
}
function setMode(mode) {
  currentMode = modeNames[mode] ? mode : "assistant";
  $("modeTitle").textContent = modeNames[currentMode];
  document.querySelectorAll(".nav-item").forEach(b => b.classList.toggle("active", b.dataset.mode === currentMode));
  $("sidebar").classList.remove("open");
  input.placeholder = currentMode === "prayer" ? "Share what you'd like to pray about..." : "Message AMANDA...";
}
async function sendMessage(text) {
  const message = (text || input.value).trim();
  if (!message || busy) return;
  input.value = ""; input.style.height = "auto";
  history.push({ role: "user", content: message });
  addMessage("user", message);
  const placeholder = addMessage("assistant", "AMANDA is thinking…");
  placeholder.classList.add("typing");
  busy = true; $("sendButton").disabled = true;
  try {
    const response = await fetch("/api/chat", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        messages: history.slice(-20), language: $("language").value,
        mode: currentMode, personality: $("personality").value
      })
    });
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || "Something went wrong.");
    placeholder.classList.remove("typing");
    placeholder.textContent = data.reply;
    history.push({ role: "assistant", content: data.reply });
    saveHistory();
    if ($("speakReplies").checked) speak(data.reply);
  } catch (err) {
    placeholder.classList.remove("typing");
    placeholder.classList.add("error");
    placeholder.textContent = err.message;
    history.pop();
    saveHistory();
  } finally {
    busy = false; $("sendButton").disabled = false; input.focus();
    chatList.scrollTop = chatList.scrollHeight;
  }
}
$("sendButton").addEventListener("click", () => sendMessage());
input.addEventListener("keydown", e => {
  if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); sendMessage(); }
});
input.addEventListener("input", () => { input.style.height = "auto"; input.style.height = Math.min(input.scrollHeight, 160) + "px"; });
$("newChat").addEventListener("click", () => {
  history = []; saveHistory(); chatList.replaceChildren(); welcome.hidden = false; setMode("assistant");
});
document.querySelectorAll(".nav-item").forEach(b => b.addEventListener("click", () => setMode(b.dataset.mode)));
document.querySelectorAll(".suggestion").forEach(b => b.addEventListener("click", () => sendMessage(b.dataset.prompt)));
$("settingsToggle").addEventListener("click", () => $("settingsPanel").classList.add("open"));
$("closeSettings").addEventListener("click", () => $("settingsPanel").classList.remove("open"));
$("menuToggle").addEventListener("click", () => $("sidebar").classList.toggle("open"));
["language", "personality", "voiceSelect", "speakReplies"].forEach(id => $(id).addEventListener("change", savePreferences));

$("exportChat").addEventListener("click", () => {
  if (!history.length) { alert("There is no conversation to export yet."); return; }
  const content = history.map(m => (m.role === "user" ? "YOU" : "AMANDA") + "\n" + m.content).join("\n\n");
  const blob = new Blob([content], { type: "text/plain;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a"); a.href = url; a.download = "amanda-conversation.txt"; a.click();
  URL.revokeObjectURL(url);
});
$("clearHistory").addEventListener("click", () => {
  if (!confirm("Delete the saved conversation from this browser?")) return;
  history = []; saveHistory(); renderHistory();
});

function speak(text) {
  if (!("speechSynthesis" in window)) return;
  window.speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(text);
  const lang = $("language").value;
  const map = { English:"en", Shona:"sn", Ndebele:"nd", French:"fr", Spanish:"es", Portuguese:"pt", Swahili:"sw", Arabic:"ar", Chinese:"zh", Japanese:"ja", Hindi:"hi" };
  if (map[lang]) u.lang = map[lang];
  const selected = $("voiceSelect").value;
  if (selected !== "default") {
    const v = speechSynthesis.getVoices().find(x => x.name === selected);
    if (v) u.voice = v;
  }
  u.rate = 0.96; u.pitch = 1.08; speechSynthesis.speak(u);
}
function loadVoices() {
  if (!("speechSynthesis" in window)) return;
  const select = $("voiceSelect"), previous = select.value;
  select.innerHTML = '<option value="default">Device default voice</option>';
  speechSynthesis.getVoices().forEach(v => {
    const o = document.createElement("option"); o.value = v.name; o.textContent = v.name + " (" + v.lang + ")"; select.append(o);
  });
  if ([...select.options].some(o => o.value === previous)) select.value = previous;
}
if ("speechSynthesis" in window) { loadVoices(); speechSynthesis.onvoiceschanged = loadVoices; }

$("voiceButton").addEventListener("click", () => {
  const button = $("voiceButton");
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!SR) { addMessage("assistant", "Voice input is not supported in this browser. Try a recent version of Chrome, or type your message."); return; }
  if (recognition) { recognition.stop(); return; }
  recognition = new SR(); recognition.interimResults = false; recognition.maxAlternatives = 1;
  const map = { English:"en-US", Shona:"sn-ZW", Ndebele:"nd-ZW", French:"fr-FR", Spanish:"es-ES", Portuguese:"pt-PT", Swahili:"sw-KE", Arabic:"ar", Chinese:"zh-CN", Japanese:"ja-JP", Hindi:"hi-IN" };
  recognition.lang = map[$("language").value] || navigator.language || "en-US";
  button.classList.add("listening"); button.innerHTML = "● <span>Listening…</span>";
  recognition.onresult = e => { input.value = e.results[0][0].transcript; sendMessage(); };
  recognition.onerror = () => addMessage("assistant", "I couldn't hear that clearly. Please try again or type your message.");
  recognition.onend = () => { recognition = null; button.classList.remove("listening"); button.innerHTML = "🎙 <span>Voice</span>"; };
  recognition.start();
});
loadPreferences();
try {
  const stored = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
  if (Array.isArray(stored)) history = stored.filter(m => m && ["user", "assistant"].includes(m.role) && typeof m.content === "string").slice(-80);
} catch (_) { history = []; }
renderHistory();
if ("serviceWorker" in navigator) window.addEventListener("load", () => navigator.serviceWorker.register("/sw.js").catch(() => {}));
