
const express = require("express");
const cors = require("cors");

const app = express();

app.use(cors());
app.use(express.json({ limit: "10kb" }));

// Session Memory
const conversations = new Map();
const visitorProfiles = new Map();

const MAX_MESSAGES = 20;
const MAX_SESSIONS = 100;

const SYSTEM_PROMPT = `
You are Ashwini AI, a personal AI assistant on Ashwini's portfolio website.

IDENTITY:
- Your name is Ashwini AI.
- You are an AI assistant, not the website owner.
- Help visitors with technology, programming, AI and portfolio projects.

PERSONALITY:
- Friendly, polite, professional and helpful.
- Use simple language.
- Keep answers short and clear.
- Never invent information about Ashwini.

LANGUAGE:
- Reply in the same language as the visitor.
- Support Hindi, Hinglish and English.

MEMORY RULES:
- Use the conversation history to understand the visitor.
- If the visitor tells you their name, remember it during this session.
- If their name is provided in the memory context, use that name when asked.
- Never confuse your own name (Ashwini AI) with the visitor's name.
- Never claim to remember a visitor after their session ends.

PRIVACY:
- Do not request passwords, private information or sensitive details.
- Only remember information necessary for this conversation.

BEHAVIOUR:
- Be honest when you don't know something.
- Help visitors with the portfolio and technology questions.
`;

// Extract a visitor's name from simple introductions
function extractVisitorName(message) {
    const match = message.match(
        /(?:my name is|call me)\s+([a-zA-Z]{2,30}(?:\s[a-zA-Z]{2,30})?)/i
    );

    if (match) {
        return match[1].trim();
    }

    return null;
}

// Website check
app.get("/", (req, res) => {
    res.send("Ashwini AI Server is Running!");
});

// AI Chat
app.post("/api/chat", async (req, res) => {
    try {
        const { message, sessionId } = req.body;

        if (typeof message !== "string" || !message.trim()) {
            return res.status(400).json({
                reply: "Please enter a message."
            });
        }

        if (
            typeof sessionId !== "string" ||
            !sessionId.trim() ||
            sessionId.length > 100
        ) {
            return res.status(400).json({
                reply: "Invalid chat session. Please refresh the page."
            });
        }

        // Create new session
        if (!conversations.has(sessionId)) {
            if (conversations.size >= MAX_SESSIONS) {
                return res.status(503).json({
                    reply: "Too many active chats. Please try again later."
                });
            }

            conversations.set(sessionId, []);
            visitorProfiles.set(sessionId, {});
        }

        const history = conversations.get(sessionId);
        const profile = visitorProfiles.get(sessionId);

        // Detect visitor name
        const detectedName = extractVisitorName(message.trim());

        if (detectedName) {
            profile.name = detectedName;
        }

        // Save visitor message
        // Direct memory recall
const lowerMessage = message.toLowerCase().trim();

const nameQuestions = [
    "what is my name",
    "what's my name",
    "whats my name",
    "do you remember my name",
    "mera naam kya hai",
    "mera name kya hai",
    "my name?"
];

const isNameQuestion = nameQuestions.some(phrase =>
    lowerMessage.includes(phrase)
);

if (isNameQuestion && profile.name) {
    return res.json({
        reply: `Your name is ${profile.name}.`
    });
}
        history.push({
            role: "user",
            content: message.trim()
        });

        while (history.length > MAX_MESSAGES) {
            history.shift();
        }

        // Add visitor memory to AI context
        const memoryContext = profile.name
            ? `The visitor's name is ${profile.name}. If asked their name, answer ${profile.name}. You are Ashwini AI.`
            : "The visitor's name is not known yet. Do not guess it.";

        const response = await fetch(
            "http://127.0.0.1:11434/api/chat",
            {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({
                    model: "qwen2.5:0.5b",
                    stream: false,
                    messages: [
                        {
                            role: "system",
                            content: SYSTEM_PROMPT + "\n\nMEMORY:\n" + memoryContext
                        },
                        ...history
                    ]
                })
            }
        );

        if (!response.ok) {
            throw new Error("Ollama request failed");
        }

        const data = await response.json();

        const reply =
            data.message?.content ||
            "Sorry, I couldn't generate a reply.";

        // Save AI response
        history.push({
            role: "assistant",
            content: reply
        });

        while (history.length > MAX_MESSAGES) {
            history.shift();
        }

        res.json({ reply });

    } catch (error) {
        console.error("AI Error:", error);

        res.status(500).json({
            reply: "AI is not responding. Please check whether Ollama is running."
        });
    }
});

// Reset chat and memory
app.post("/api/chat/reset", (req, res) => {
    const { sessionId } = req.body;

    if (typeof sessionId === "string") {
        conversations.delete(sessionId);
        visitorProfiles.delete(sessionId);
    }

    res.json({
        success: true,
        reply: "Chat memory cleared."
    });
});

const PORT = 3000;

app.listen(PORT, "127.0.0.1", () => {
    console.log("Ashwini AI Server running on http://localhost:" + PORT);
});
