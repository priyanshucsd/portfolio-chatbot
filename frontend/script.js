const API_BASE = "https://portfolio-chatbot-api-j1gs.onrender.com";

const chatScroll = document.getElementById("chat-scroll");
const welcomeScreen = document.getElementById("welcome-screen");
const input = document.getElementById("prompt-input");
const sendBtn = document.getElementById("send-btn");

async function loadProfile() {
  try {
    const res = await fetch(`${API_BASE}/resume`);
    if (!res.ok) throw new Error("HTTP " + res.status);
    const data = await res.json();

    document.getElementById("status-dot").classList.remove("offline");
    document.getElementById("status-text").textContent = "Connected to FastAPI";
    document.getElementById("sb-name").textContent = data.name || "Candidate";
    document.getElementById("welcome-title").textContent = `Ask anything about ${data.name || "the candidate"}`;
    document.getElementById("sb-contact").textContent = [data.email, data.phone].filter(Boolean).join(" • ");

    const skillsWrap = document.getElementById("sb-skills");
    skillsWrap.innerHTML = "";
    (data.skills || []).slice(0, 12).forEach(skill => {
      const span = document.createElement("span");
      span.className = "skill-tag";
      span.textContent = skill;
      skillsWrap.appendChild(span);
    });
  } catch (err) {
    document.getElementById("status-dot").classList.add("offline");
    document.getElementById("status-text").textContent = "Backend offline";
    document.getElementById("sb-name").textContent = "Server not connected";
    document.getElementById("sb-contact").textContent = "Start uvicorn fast:app --reload";
  }
}

function addMessage(text, isUser) {
  welcomeScreen.style.display = "none";
  const row = document.createElement("div");
  row.className = isUser ? "msg-row user" : "msg-row";

  if (isUser) {
    const bubble = document.createElement("div");
    bubble.className = "msg-bubble";
    bubble.textContent = text;
    row.appendChild(bubble);
  } else {
    const icon = document.createElement("div");
    icon.className = "bot-icon";
    icon.textContent = "AI";

    const content = document.createElement("div");
    content.className = "bot-content";
    content.textContent = text;

    const copyBtn = document.createElement("button");
    copyBtn.className = "copy-btn";
    copyBtn.textContent = "Copy";
    copyBtn.onclick = () => {
      navigator.clipboard.writeText(text);
      copyBtn.textContent = "Copied!";
      setTimeout(() => (copyBtn.textContent = "Copy"), 1500);
    };

    content.appendChild(document.createElement("br"));
    content.appendChild(copyBtn);
    row.appendChild(icon);
    row.appendChild(content);
  }

  chatScroll.appendChild(row);
  chatScroll.scrollTop = chatScroll.scrollHeight;
  return row;
}

async function sendMessage() {
  const question = input.value.trim();
  if (!question) return;

  addMessage(question, true);
  input.value = "";
  input.disabled = true;
  sendBtn.disabled = true;

  const loader = addMessage("Thinking...", false);

  try {
    const res = await fetch(`${API_BASE}/chat`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ question })
    });
    const data = await res.json();
    loader.remove();
    addMessage(res.ok ? data.answer : `Error: ${data.detail}`, false);
  } catch (err) {
    loader.remove();
    addMessage("Could not connect to FastAPI on port 8000.", false);
  } finally {
    input.disabled = false;
    sendBtn.disabled = false;
    input.focus();
  }
}

sendBtn.addEventListener("click", sendMessage);
input.addEventListener("keydown", (e) => {
  if (e.key === "Enter" && !e.shiftKey) {
    e.preventDefault();
    sendMessage();
  }
});

document.querySelectorAll(".starter-card").forEach(card => {
  card.addEventListener("click", () => {
    input.value = card.getAttribute("data-q");
    sendMessage();
  });
});

document.getElementById("new-chat-btn").addEventListener("click", async () => {
  try { await fetch(`${API_BASE}/reset`, { method: "POST" }); } catch {}
  document.querySelectorAll(".msg-row").forEach(el => el.remove());
  welcomeScreen.style.display = "block";
});

loadProfile();
