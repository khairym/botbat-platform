const http = require("http");
const readline = require("readline");

const OLLAMA_HOST = "localhost";
const OLLAMA_PORT = 11434;
const MODEL = "qwen2.5:3b-instruct";

// Simple prompt for intent classification among 5 categories
function buildClassifierPrompt({ userMessage }) {
    return `
You are an intent classifier for a SaaS platform's user support assistant.

Your job is to analyze the USER MESSAGE and output ONLY one of the following words (and nothing else):

KNOWLEDGE_BASE_QUERY
CATALo
PURCHASE
SUPPORT


Choose only the single most likely category for the USER MESSAGE.

USER MESSAGE:
${userMessage}

Only output the word. No formatting, no markdown, no spaces, no explanation, no text before or after.
`.trim();
}

function ollamaGenerate(prompt, { timeoutMs = 120000 } = {}) {
    return new Promise((resolve, reject) => {
        const body = JSON.stringify({
            model: MODEL,
            prompt,
            stream: false,
            options: {
                temperature: 0,
                num_predict: 20,
                stop: ["\n", "\n\n"],
            },
        });

        const req = http.request(
            {
                hostname: OLLAMA_HOST,
                port: OLLAMA_PORT,
                path: "/api/generate",
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    "Content-Length": Buffer.byteLength(body),
                },
                timeout: timeoutMs,
            },
            (res) => {
                let raw = "";
                res.setEncoding("utf8");
                res.on("data", (chunk) => (raw += chunk));
                res.on("end", () => {
                    try {
                        if (res.statusCode && res.statusCode >= 400) {
                            return reject(new Error(`HTTP ${res.statusCode}: ${raw}`));
                        }
                        const parsed = JSON.parse(raw);
                        resolve((parsed.response || "").trim());
                    } catch (e) {
                        reject(new Error(`Failed to parse Ollama response: ${e.message}\nRaw: ${raw}`));
                    }
                });
            }
        );

        req.on("error", (e) => reject(new Error(`Request error: ${e.message}`)));
        req.on("timeout", () => req.destroy(new Error("Request timed out")));
        req.write(body);
        req.end();
    });
}

const VALID_INTENTS = ["KNOWLEDGE_BASE_QUERY", "PURCHASE", "QUIT"];
function extractIntentStrict(text) {
    const t = (text || "").trim().toUpperCase();
    if (!VALID_INTENTS.includes(t)) {
        throw new Error(`Model did not return a valid intent. Got: ${t}`);
    }
    return t;
}

async function classifyWithRetry(userMessage) {
    const prompt1 = buildClassifierPrompt({ userMessage });
    const resp1 = await ollamaGenerate(prompt1);

    try {
        return extractIntentStrict(resp1);
    } catch {
        // Retry with stricter prompt
        const prompt2 = `
Output ONLY one of these words (case-insensitive): KNOWLEDGE_BASE_QUERY, PURCHASE, QUIT. Nothing else.
USER MESSAGE: ${userMessage}
`.trim();

        const resp2 = await new Promise((resolve, reject) => {
            const body = JSON.stringify({
                model: MODEL,
                prompt: prompt2,
                stream: false,
                options: { temperature: 0, num_predict: 20 },
            });

            const req = http.request(
                {
                    hostname: OLLAMA_HOST,
                    port: OLLAMA_PORT,
                    path: "/api/generate",
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json",
                        "Content-Length": Buffer.byteLength(body),
                    },
                    timeout: 120000,
                },
                (res) => {
                    let raw = "";
                    res.setEncoding("utf8");
                    res.on("data", (chunk) => (raw += chunk));
                    res.on("end", () => {
                        try {
                            const parsed = JSON.parse(raw);
                            resolve((parsed.response || "").trim());
                        } catch (e) {
                            reject(e);
                        }
                    });
                }
            );
            req.on("error", reject);
            req.on("timeout", () => req.destroy(new Error("Request timed out")));
            req.write(body);
            req.end();
        });

        return extractIntentStrict(resp2);
    }
}

async function main() {
    const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
    const ask = (q) => new Promise((resolve) => rl.question(q, resolve));

    console.log("Interactive intent classifier (Ollama + Qwen)");
    console.log("Possible outputs: KNOWLEDGE_BASE_QUERY | PURCHASE | QUIT");
    console.log(`Model: ${MODEL}`);
    console.log('Type your message and press Enter. Type "exit" to quit.\n');

    while (true) {
        const userInput = await ask("> ");
        const msg = userInput.trim();
        if (!msg) continue;
        if (["exit", "quit"].includes(msg.toLowerCase())) break;

        try {
            const result = await classifyWithRetry(msg);
            console.log("\nResult:");
            console.log(result);
            console.log("");
        } catch (err) {
            console.error("\nError:", err.message);
            console.error("");
        }
    }

    rl.close();
    console.log("Bye!");
}

main().catch((e) => {
    console.error("Fatal:", e.message);
    process.exit(1);
});
