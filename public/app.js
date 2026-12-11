
const $ = (id) => document.getElementById(id);
const chatList = $("chatList"), welcome = $("welcome"), input = $("messageInput");

let history = [];
let currentMode = "assistant";
let busy = false;
let recognition = null;

const modeNames = {
  assistant: "AMANDA Assistant",
  business: "AMANDA Business Studio",
  learning: "AMANDA Learning",
  prayer: "AMANDA Prayer Room",
  creative: "AMANDA Creative Studio"
};

const modePrompts = {
  assistant: "You are helping with a general request.",
  business: "Focus on practical business advice, especially useful Zimbabwean context when relevant.",
  learning: "Act as a patient tutor. Teach step by step and help the user practise.",
  prayer: "You are in prayer mode. Offer respectful Christian prayer and spiritual reflection when requested.",
  creative: "Help the user brainstorm and create original content."
};

function addMessage(role, text, isError = false) {
  welcome.hidden = true;

  const row = document.createElement("div");
  row.className = `message ${role}`;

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

function setMode(mode) {
  currentMode = mode;
  $("modeTitle").textContent = modeNames[mode] || modeNames.assistant;

  document.querySelectorAll(".nav-item").forEach(button => {
    button.classList.toggle("active", button.dataset.mode === mode);
  });

  $("sidebar").classList.remove("open");

  input.placeholder = mode === "prayer"
    ? "Share what you'd like to pray about..."
    : "Message AMANDA...";

  input.focus();
}

async function sendMessage(text) {
  const message = (text || input.value).trim();

  if (!message || busy) return;

  input.value = "";
  input.style.height = "auto";

  history.push({ role: "user", content: message });
  addMessage("user", message);

  const placeholder = addMessage("assistant", "AMANDA is thinking…");
  placeholder.classList.add("typing");

  busy = true;
  $("sendButton").disabled = true;

  try {
    const response = await fetch("/api/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        messages: history.slice(-20),
        language: $("language").value,
        mode: `${currentMode}. ${modePrompts[currentMode]}`,
        personality: $("personality").value
      })
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.error || "Something went wrong.");
    }

    placeholder.classList.remove("typing");
    placeholder.textContent = data.reply;

    history.push({ role: "assistant", content: data.reply });

    if ($("speakReplies").checked) {
      speak(data.reply);
    }

  } catch (err) {
    placeholder.classList.remove("typing");
    placeholder.classList.add("error");
    placeholder.textContent = err.message;
    history.pop();

  } finally {
    busy = false;
    $("sendButton").disabled = false;
    input.focus();
    chatList.scrollTop = chatList.scrollHeight;
  }
}

$("sendButton").addEventListener("click", () => sendMessage());

input.addEventListener("keydown", event => {
  if (event.key === "Enter" && !event.shiftKey) {
    event.preventDefault();
    sendMessage();
  }
});

input.addEventListener("input", () => {
  input.style.height = "auto";
  input.style.height = Math.min(input.scrollHeight, 160) + "px";
});

$("newChat").addEventListener("click", () => {
  history = [];
  chatList.replaceChildren();
  welcome.hidden = false;
  setMode("assistant");
});

document.querySelectorAll(".nav-item").forEach(button => {
  button.addEventListener("click", () => setMode(button.dataset.mode));
});

document.querySelectorAll(".suggestion").forEach(button => {
  button.addEventListener("click", () => sendMessage(button.dataset.prompt));
});

$("settingsToggle").addEventListener("click", () => {
  $("settingsPanel").classList.add("open");
});

$("closeSettings").addEventListener("click", () => {
  $("settingsPanel").classList.remove("open");
});

$("menuToggle").addEventListener("click", () => {
  $("sidebar").classList.toggle("open");
});

function speak(text) {
  if (!("speechSynthesis" in window)) return;

  window.speechSynthesis.cancel();

  const utterance = new SpeechSynthesisUtterance(text);
  const lang = $("language").value;

  const map = {
    English: "en",
    Shona: "sn",
    Ndebele: "nd",
    French: "fr",
    Spanish: "es",
    Portuguese: "pt",
    Swahili: "sw",
    Arabic: "ar",
    Chinese: "zh",
    Japanese: "ja",
    Hindi: "hi"
  };

  if (map[lang]) {
    utterance.lang = map[lang];
  }

  const voices = window.speechSynthesis.getVoices();
  const selected = $("voiceSelect").value;

  if (selected !== "default") {
    const voice = voices.find(v => v.name === selected);
    if (voice) utterance.voice = voice;
  }

  utterance.rate = 0.96;
  utterance.pitch = 1.08;

  window.speechSynthesis.speak(utterance);
}

function loadVoices() {
  if (!("speechSynthesis" in window)) return;

  const select = $("voiceSelect");
  const previous = select.value;

  select.innerHTML = '<option value="default">Device default voice</option>';

  window.speechSynthesis.getVoices().forEach(voice => {
    const option = document.createElement("option");
    option.value = voice.name;
    option.textContent = `${voice.name} (${voice.lang})`;
    select.append(option);
  });

  if ([...select.options].some(option => option.value === previous)) {
    select.value = previous;
  }
}

if ("speechSynthesis" in window) {
  loadVoices();
  window.speechSynthesis.onvoiceschanged = loadVoices;
}

$("voiceButton").addEventListener("click", () => {
  const button = $("voiceButton");
  const SpeechRecognition =
    window.SpeechRecognition || window.webkitSpeechRecognition;

  if (!SpeechRecognition) {
    addMessage(
      "assistant",
      "Voice input is not supported in this browser. Try a recent version of Chrome, or type your message."
    );
    return;
  }

  if (recognition) {
    recognition.stop();
    return;
  }

  recognition = new SpeechRecognition();
  recognition.interimResults = false;
  recognition.maxAlternatives = 1;

  const langMap = {
    English: "en-US",
    Shona: "sn-ZW",
    Ndebele: "nd-ZW",
    French: "fr-FR",
    Spanish: "es-ES",
    Portuguese: "pt-PT",
    Swahili: "sw-KE",
    Arabic: "ar",
    Chinese: "zh-CN",
    Japanese: "ja-JP",
    Hindi: "hi-IN"
  };

  recognition.lang =
    langMap[$("language").value] || navigator.language || "en-US";

  button.classList.add("listening");
  button.innerHTML = "● <span>Listening…</span>";

  recognition.onresult = event => {
    input.value = event.results[0][0].transcript;
    sendMessage();
  };

  recognition.onerror = () => {
    addMessage(
      "assistant",
      "I couldn't hear that clearly. Please try again or type your message."
    );
  };

  recognition.onend = () => {
    recognition = null;
    button.classList.remove("listening");
    button.innerHTML = "🎙 <span>Voice</span>";
  };

  recognition.start();
});

if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("/sw.js").catch(() => {});
  });
}
