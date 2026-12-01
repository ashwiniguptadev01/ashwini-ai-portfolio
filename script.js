// Create a temporary chat session ID
const sessionId = crypto.randomUUID();

async function sendMessage() {

    const input = document.getElementById("user-input");
    const messages = document.getElementById("chat-messages");

    const question = input.value.trim();

    if (question === "") return;

    // User Message
    const userMessage = document.createElement("p");
    userMessage.className = "user-message";
    userMessage.textContent = question;

    messages.appendChild(userMessage);

    input.value = "";

    // AI Reply Placeholder
    const botMessage = document.createElement("p");
    botMessage.className = "bot-message typing";
    botMessage.innerHTML = 'Ashwini AI is thinking<span class="typing-dots"></span>';
    messages.appendChild(botMessage);

    messages.scrollTop = messages.scrollHeight;

    try {

        const response = await fetch("http://127.0.0.1:3000/api/chat", {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                message: question,
                sessionId: sessionId
            })
        });

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.reply || "Server error");
        }

        botMessage.textContent = data.reply;

    } catch (error) {

        console.error("Chat Error:", error);

        botMessage.textContent =
            "Sorry, AI is unavailable. Please make sure the server is running.";
    }

    messages.scrollTop = messages.scrollHeight;
}

    async function resetChat() {

    const messages = document.getElementById("chat-messages");
    const input = document.getElementById("user-input");

    try {
        await fetch("http://127.0.0.1:3000/api/chat/reset", {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                sessionId: sessionId
            })
        });

    } catch (error) {
        console.error("Reset Error:", error);
    }

    // Clear old messages
    messages.innerHTML = "";

    // Show fresh welcome message
    const welcomeMessage = document.createElement("p");
    welcomeMessage.className = "bot-message";
    welcomeMessage.textContent =
        "Hello! Welcome to Ashwini's Portfolio. How can I help you?";

    messages.appendChild(welcomeMessage);

    // Clear input
    input.value = "";

    // Create a fresh session
    window.location.reload();
}