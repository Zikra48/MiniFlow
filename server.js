
require("dotenv").config();

const express = require("express");
const cors = require("cors");
const fs = require("fs/promises");
const path = require("path");

const app = express();
const PORT = process.env.PORT || 3000;
const IS_VERCEL = process.env.VERCEL === "1";

const DATA_FILE = path.join(__dirname, "data", "feedback.json");

app.use(cors());
app.use(express.json());

// Serve frontend files locally.
// Vercel serves files inside public/ automatically.
if (!IS_VERCEL) {
    app.use(express.static(path.join(__dirname, "public")));
}

// Save feedback locally
async function saveFeedback(feedback) {
    await fs.mkdir(path.dirname(DATA_FILE), { recursive: true });

    let submissions = [];

    try {
        const data = await fs.readFile(DATA_FILE, "utf8");
        submissions = JSON.parse(data);
    } catch (error) {
        if (error.code !== "ENOENT") throw error;
    }

    submissions.push(feedback);

    await fs.writeFile(
        DATA_FILE,
        JSON.stringify(submissions, null, 2)
    );
}

// Health check
app.get("/api/health", (req, res) => {
    res.json({
        success: true,
        message: "MiniFlow backend is running"
    });
});

// Receive form submission
app.post("/api/feedback", async (req, res) => {
    try {
        const { name, email, message } = req.body;

        if (
            typeof name !== "string" ||
            typeof email !== "string" ||
            typeof message !== "string" ||
            !name.trim() ||
            !email.trim() ||
            !message.trim()
        ) {
            return res.status(400).json({
                success: false,
                error: "Please fill in all fields."
            });
        }

        if (
            !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()) ||
            name.length > 100 ||
            email.length > 254 ||
            message.length > 5000
        ) {
            return res.status(400).json({
                success: false,
                error: "Please provide valid information."
            });
        }

        const feedback = {
            id: Date.now().toString(),
            name: name.trim(),
            email: email.trim(),
            message: message.trim(),
            submittedAt: new Date().toISOString()
        };

        // Save to JSON only during local development.
        // Production submissions are forwarded to n8n.
        if (!IS_VERCEL) {
            await saveFeedback(feedback);
        }

        // Forward submission to n8n
        const webhookUrl = process.env.N8N_WEBHOOK_URL;

        if (webhookUrl) {
            const webhookResponse = await fetch(webhookUrl, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify(feedback)
            });

            if (!webhookResponse.ok) {
                console.error(
                    "n8n webhook failed:",
                    webhookResponse.status
                );
            }
        } else {
            console.error("N8N_WEBHOOK_URL is not configured.");
        }

        res.status(201).json({
            success: true,
            message: "Your message was submitted successfully!"
        });

    } catch (error) {
        console.error("Submission error:", error);

        res.status(500).json({
            success: false,
            error: "Something went wrong. Please try again."
        });
    }
});

// Start local server only.
// Vercel manages the production server.
if (!IS_VERCEL) {
    app.listen(PORT, () => {
        console.log(`MiniFlow running at http://localhost:${PORT}`);
    });
}

module.exports = app;
