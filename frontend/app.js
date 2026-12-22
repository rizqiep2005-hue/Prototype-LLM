const conversationId = crypto.randomUUID();

const messages = document.getElementById("messages");
const chatForm = document.getElementById("chat-form");
const chatInput = document.getElementById("chat-input");
const budgetForm = document.getElementById("budget-form");
const budgetInput = document.getElementById("budget");
const budgetStatus = document.getElementById("budget-status");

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

chatForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  const text = chatInput.value.trim();
  if (!text) return;

  chatInput.value = "";
  addMessage(text, "user");
  const loading = addMessage("Mengetik...", "bot");

  try {
    const data = await postJson("/chat", { conversationId, message: text });
    loading.textContent = data.reply;
  } catch (err) {
    loading.className = "msg error";
    loading.textContent = err.message;
  }
});

budgetForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  try {
    const data = await postJson("/session", { conversationId, budget: budgetInput.value });
    budgetStatus.textContent = "Tersimpan: Rp" + data.budget.toLocaleString("id-ID");
  } catch (err) {
    budgetStatus.textContent = err.message;
  }
});