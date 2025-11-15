// server.js

// ---------- File polyfill for Node / undici ----------
if (typeof File === "undefined") {
  global.File = class File {
    constructor(parts = [], name = "file", options = {}) {
      this.parts = parts;
      this.name = String(name);
      this.lastModified =
        typeof options.lastModified === "number"
          ? options.lastModified
          : Date.now();
      this.type = options.type || "";
    }
  };
}
// -----------------------------------------------------

const express = require("express");
const cors = require("cors");
const { Akinator } = require("@aqul/akinator-api");

const app = express();
const PORT = 3001;

app.use(cors());
app.use(express.json());

let aki = null;

const ANSWER_LABELS = [
  "Yes",
  "No",
  "Don't know",
  "Probably",
  "Probably not",
];

app.post("/api/start", async (req, res) => {
  try {
    aki = new Akinator({ region: "en", childMode: true });
    await aki.start();

    console.log("Game started. Step:", aki.step, "Question:", aki.question);

    return res.json({
      question: aki.question,
      step: aki.step,
      progress: aki.progress,
      isWin: aki.isWin,
      answers: ANSWER_LABELS,
    });
  } catch (err) {
    console.error("Error starting Akinator:", err);
    return res.status(500).json({ error: "Failed to start game" });
  }
});

app.post("/api/answer", async (req, res) => {
  try {
    if (!aki) {
      return res.status(400).json({ error: "Game not started" });
    }

    const { answerIndex } = req.body;

    if (
      typeof answerIndex !== "number" ||
      answerIndex < 0 ||
      answerIndex > 4
    ) {
      return res.status(400).json({ error: "Invalid answer index" });
    }

    // 0=Yes, 1=No, 2=Don't know, 3=Probably, 4=Probably not
    await aki.answer(answerIndex);

    console.log(
      "Answered:",
      answerIndex,
      "| step:",
      aki.step,
      "| progress:",
      aki.progress,
      "| isWin:",
      aki.isWin
    );

    if (aki.isWin) {
      return res.json({
        status: "win",
        name: aki.sugestion_name,
        description: aki.sugestion_desc,
        photo: aki.sugestion_photo,
        step: aki.step,
        progress: aki.progress,
      });
    }

    return res.json({
      status: "question",
      question: aki.question,
      step: aki.step,
      progress: aki.progress,
      answers: ANSWER_LABELS,
    });
  } catch (err) {
    console.error("Error answering:", err);
    return res.status(500).json({ error: "Failed to answer question" });
  }
});

app.post("/api/reset", (req, res) => {
  aki = null;
  res.json({ ok: true });
});

app.listen(PORT, () => {
  console.log(`Akinator server running on http://localhost:${PORT}`);
});
