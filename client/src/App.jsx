// client/src/App.jsx
import React, { useState } from "react";
import "./App.css";

const MAX_QUESTIONS = 21;

// These indices must match the backend (0–4)
const ANSWERS = [
  { label: "Yes", value: 0 },
  { label: "No", value: 1 },
  { label: "I don't know", value: 2 },
  { label: "Probably", value: 3 },
  { label: "Probably not", value: 4 },
];

function App() {
  const [status, setStatus] = useState("intro"); // intro | asking | guessed | failed | error
  const [question, setQuestion] = useState("");
  const [step, setStep] = useState(0); // Akinator's internal step
  const [progress, setProgress] = useState(0);
  const [guess, setGuess] = useState(null);
  const [error, setError] = useState("");

  async function startGame() {
    try {
      setError("");
      setGuess(null);

      const res = await fetch("http://localhost:3001/api/start", {
        method: "POST",
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to start game");

      setQuestion(data.question);
      setStep(data.step ?? 0);
      setProgress(data.progress ?? 0);
      setStatus("asking");
    } catch (err) {
      console.error(err);
      setError(err.message);
      setStatus("error");
    }
  }

  async function handleAnswer(answerIndex) {
    try {
      setError("");

      const res = await fetch("http://localhost:3001/api/answer", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ answerIndex }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to answer");

      if (data.status === "win") {
        setGuess({
          name: data.name,
          description: data.description,
          photo: data.photo,
          step: data.step,
          progress: data.progress,
        });
        setStatus("guessed");
        return;
      }

      if (data.status === "question") {
        // Enforce 21-question limit on our side
        const nextStep = data.step ?? step + 1;
        if (nextStep + 1 > MAX_QUESTIONS) {
          setStatus("failed");
          return;
        }

        setQuestion(data.question);
        setStep(nextStep);
        setProgress(data.progress ?? progress);
        setStatus("asking");
        return;
      }

      // Anything else = fail
      setStatus("failed");
    } catch (err) {
      console.error(err);
      setError(err.message);
      setStatus("error");
    }
  }

  function restart() {
    setStatus("intro");
    setQuestion("");
    setStep(0);
    setProgress(0);
    setGuess(null);
    setError("");
  }

  return (
    <div className="app">
      <h1>21 Questions – Guess the Character (Beta version)</h1>

      {status === "intro" && (
        <div className="card">
          <p>
            You can think of a famous real or fictional character. I&apos;ll try to guess
            who it is in 21 questions or less.
          </p>
          <button onClick={startGame}>Start Game</button>
        </div>
      )}

      {status === "asking" && (
        <div className="card">
          <p className="meta">
            Question <strong>{step + 1}</strong> of{" "}
            <strong>{MAX_QUESTIONS}</strong>
          </p>

          <h2 className="question">{question}</h2>

          <div className="buttons">
            {ANSWERS.map((a) => (
              <button key={a.value} onClick={() => handleAnswer(a.value)}>
                {a.label}
              </button>
            ))}
          </div>

          <div className="progress-bar-wrapper">
            <div className="progress-label">
              Akinator confidence: {progress?.toFixed?.(1) ?? 0}%
            </div>
            <div className="progress-track">
              <div
                className="progress-fill"
                style={{ width: `${Math.min(progress || 0, 100)}%` }}
              />
            </div>
          </div>
        </div>
      )}

      {status === "guessed" && guess && (
        <div className="card">
          <h2>I think you&apos;re thinking of...</h2>
          <h3 className="guess-name">{guess.name}</h3>

          {guess.photo && (
            <img
              src={guess.photo}
              alt={guess.name}
              className="guess-photo"
            />
          )}

          {guess.description && <p>{guess.description}</p>}

          <p className="meta">
            I reached this guess in <strong>{guess.step}</strong> questions.
          </p>

          <button onClick={restart}>Play Again</button>
        </div>
      )}

      {status === "failed" && (
        <div className="card">
          <h2>I couldn&apos;t guess within 21 questions 😅</h2>
          <p>
            Try again with another character.
          </p>
          <button onClick={restart}>Try Again</button>
        </div>
      )}

      {status === "error" && (
        <div className="card">
          <h2>Something went wrong</h2>
          <p>{error}</p>
          <button onClick={restart}>Restart</button>
        </div>
      )}
    </div>
  );
}

export default App;
