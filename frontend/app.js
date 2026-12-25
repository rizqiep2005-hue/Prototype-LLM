function createId() {
  if (globalThis.crypto?.randomUUID) return crypto.randomUUID();
  const bytes = new Uint8Array(16);
  if (globalThis.crypto?.getRandomValues) {
    crypto.getRandomValues(bytes);
  } else {
    for (let i = 0; i < bytes.length; i++) bytes[i] = Math.floor(Math.random() * 256);
  }
  bytes[6] = (bytes[6] & 0x0f) | 0x40;
  bytes[8] = (bytes[8] & 0x3f) | 0x80;
  const hex = Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
}

const conversationId = createId();

const messages = document.getElementById("messages");
const chatForm = document.getElementById("chat-form");
const chatInput = document.getElementById("chat-input");
const budgetForm = document.getElementById("budget-form");
const budgetInput = document.getElementById("budget");
const budgetStatus = document.getElementById("budget-status");


let activeCard = null;
let busy = false;

function addMessage(text, type) {
  const div = document.createElement("div");
  div.className = "msg " + type;
  div.textContent = text;
  messages.appendChild(div);
  messages.scrollTop = messages.scrollHeight;
  return div;
}

async function postJson(url, body) {
  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error ?? "Terjadi kesalahan");
  return data;
}

function removeCard() {
  if (activeCard) {
    activeCard.remove();
    activeCard = null;
  }
}

function showApprovalCard(text) {
  removeCard();

  const card = document.createElement("div");
  card.className = "msg approval";

  const question = document.createElement("p");
  question.textContent = text;

  const yes = document.createElement("button");
  yes.textContent = "Ya, lanjutkan";
  yes.addEventListener("click", () => answer(true));

  const no = document.createElement("button");
  no.textContent = "Tidak";
  no.addEventListener("click", () => answer(false));

  card.append(question, yes, no);
  messages.appendChild(card);
  messages.scrollTop = messages.scrollHeight;
  activeCard = card;
}

async function send(url, body, loading) {
  busy = true;
  try {
    const data = await postJson(url, body);
    if (data.status === "awaiting_approval") {
      loading.remove();
      showApprovalCard(data.approval.message);
    } else {
      loading.textContent = data.reply;
    }
    return true;
  } catch (error) {
    console.error(error); 
    loading.className = "msg error";
    loading.textContent = "Maaf, ada gangguan. Coba lagi ya.";
    return false;
  } finally {
    busy = false;
  }
}

async function answer(approved) {
  if (!activeCard || busy) return;
  const prompt = activeCard.querySelector("p")?.textContent ?? "Lanjutkan?";
  removeCard();
  addMessage(approved ? "Ya, lanjutkan" : "Tidak", "user");
  const loading = addMessage("Memproses...", "bot");
  const ok = await send("/approve", { conversationId, approved }, loading);
  if (!ok) showApprovalCard(prompt);
}

chatForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  if (busy) return;
  const text = chatInput.value.trim();
  if (!text) return;

  removeCard(); 
  chatInput.value = "";
  addMessage(text, "user");
  const loading = addMessage("Mengetik...", "bot");
  await send("/chat", { conversationId, message: text }, loading);
});

budgetForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  try {
    const data = await postJson("/session", { conversationId, budget: Number(budgetInput.value) });
    budgetStatus.textContent = "Tersimpan: Rp" + data.budget.toLocaleString("id-ID");
  } catch (error) {
    budgetStatus.textContent = error.message;
  }
});