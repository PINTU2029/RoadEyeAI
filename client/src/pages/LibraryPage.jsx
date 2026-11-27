import { useMemo, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Shield, AlertTriangle, Car, Zap, CheckCircle2, Info, Search } from "lucide-react";

const rules = [
  {
    id: 1,
    title: "Motor Vehicles Act, 1988",
    icon: <Shield size={20} />,
    desc: "The primary act regulating all aspects of road transport vehicles.",
    color: "#3b82f6",
  },
  {
    id: 2,
    title: "Mandatory Helmet Rule",
    icon: <Zap size={20} />,
    desc: "Wearing a protective headgear is mandatory for riders and pillion passengers.",
    color: "#f59e0b",
  },
  {
    id: 3,
    title: "Drunk Driving Violation",
    icon: <AlertTriangle size={20} />,
    desc: "Driving under the influence of alcohol carries heavy fines and imprisonment.",
    color: "#ef4444",
  },
  {
    id: 4,
    title: "Seatbelt Mandate",
    icon: <Car size={20} />,
    desc: "Seatbelts are compulsory for front and rear passengers.",
    color: "#22d3ee",
  },
  {
    id: 5,
    title: "Emergency Vehicle Yield",
    icon: <Info size={20} />,
    desc: "Provide right of passage to emergency vehicles or face penalties.",
    color: "#a855f7",
  },
  {
    id: 6,
    title: "Over-speeding Fines",
    icon: <CheckCircle2 size={20} />,
    desc: "Penalties for over-speeding vary by vehicle size.",
    color: "#22c55e",
  },
];

const quizQuestions = [
  {
    id: 1,
    question: "Which act is the primary law governing road transport vehicles?",
    options: ["Motor Vehicles Act, 1988", "Traffic Control Act, 2001", "Urban Safety Act, 1996", "National Transit Act, 2010"],
    correctIndex: 0,
  },
  {
    id: 2,
    question: "Who must wear helmets under the mandatory helmet rule?",
    options: ["Only riders", "Only pillion passengers", "Riders and pillion passengers", "Only delivery drivers"],
    correctIndex: 2,
  },
  {
    id: 3,
    question: "Drunk driving penalties can include:",
    options: ["Warning only", "Community service only", "Fines and imprisonment", "License discount"],
    correctIndex: 2,
  },
  {
    id: 4,
    question: "Seatbelts are compulsory for:",
    options: ["Front passengers only", "Rear passengers only", "Front and rear passengers", "Only the driver"],
    correctIndex: 2,
  },
  {
    id: 5,
    question: "When an emergency vehicle approaches, you should:",
    options: ["Maintain speed", "Yield right of passage", "Stop in the middle lane", "Ignore unless siren is loud"],
    correctIndex: 1,
  },
];

export function LibraryPage() {
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedRule, setSelectedRule] = useState(null);
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [selectedOption, setSelectedOption] = useState(null);
  const [score, setScore] = useState(0);
  const [answerFeedback, setAnswerFeedback] = useState(null);

  const currentQuestion = quizQuestions[currentQuestionIndex];
  const isLastQuestion = currentQuestionIndex === quizQuestions.length - 1;
  const scoreTone = score >= 0 ? "var(--success)" : "var(--danger)";

  const filteredRules = useMemo(() => {
    const normalized = searchTerm.toLowerCase();
    return rules.filter((rule) =>
      rule.title.toLowerCase().includes(normalized) ||
      rule.desc.toLowerCase().includes(normalized)
    );
  }, [searchTerm]);

  const handleSubmitAnswer = (optionIndex) => {
    if (selectedOption !== null) {
      return;
    }

    setSelectedOption(optionIndex);

    if (optionIndex === currentQuestion.correctIndex) {
      setScore((prev) => prev + 20);
      setAnswerFeedback("Correct! +20 points");
    } else {
      setScore((prev) => prev - 5);
      setAnswerFeedback("Incorrect. -5 points");
    }
  };

  const handleNextQuestion = () => {
    if (!isLastQuestion) {
      setCurrentQuestionIndex((prev) => prev + 1);
      setSelectedOption(null);
      setAnswerFeedback(null);
    }
  };

  const handleRestartQuiz = () => {
    setCurrentQuestionIndex(0);
    setSelectedOption(null);
    setAnswerFeedback(null);
    setScore(0);
  };

  return (
    <div style={{ padding: "2rem", maxWidth: 1200, margin: "0 auto", position: "relative" }}>
      <div style={{ textAlign: "center", marginBottom: "2rem" }}>
        <h1 className="display-font" style={{ fontSize: "2.4rem", marginBottom: "0.5rem" }}>
          Regulations <span style={{ color: "var(--primary)" }}>Database</span>
        </h1>
        <p style={{ color: "var(--text-muted)" }}>
          Official smart city protocols and traffic mandates enforced by the RoadEye AI grid.
        </p>
      </div>

      <div style={{ maxWidth: 520, margin: "0 auto 2rem", position: "relative" }}>
        <Search size={18} style={{ position: "absolute", left: 16, top: 16, color: "var(--text-muted)" }} />
        <input
          style={{ paddingLeft: 44 }}
          placeholder="Search regulations..."
          value={searchTerm}
          onChange={(event) => setSearchTerm(event.target.value)}
        />
      </div>

      <div className="grid" style={{ gridTemplateColumns: "repeat(3, 1fr)" }}>
        <AnimatePresence>
          {filteredRules.map((rule, idx) => (
            <motion.div
              key={rule.id}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95 }}
              transition={{ delay: idx * 0.05 }}
              className="card"
              style={{ cursor: "pointer", borderColor: selectedRule === rule.id ? rule.color : "rgba(148,163,184,0.2)" }}
              onClick={() => setSelectedRule(selectedRule === rule.id ? null : rule.id)}
            >
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "1rem" }}>
                <div style={{ width: 40, height: 40, borderRadius: 12, background: "rgba(148,163,184,0.15)", display: "grid", placeItems: "center", color: rule.color }}>
                  {rule.icon}
                </div>
                <span style={{ fontSize: "0.6rem", color: "var(--text-muted)", textTransform: "uppercase" }}>Rule #{String(rule.id).padStart(3, "0")}</span>
              </div>
              <h3 className="display-font" style={{ fontSize: "1.05rem", marginBottom: "0.5rem" }}>{rule.title}</h3>
              <p style={{ color: "var(--text-muted)", fontSize: "0.85rem" }}>
                {rule.desc}
              </p>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>

      <div className="card" style={{ marginTop: "2rem", padding: "1.75rem" }}>
        <div style={{ display: "flex", flexWrap: "wrap", gap: "1rem", justifyContent: "space-between", alignItems: "center", marginBottom: "1.5rem" }}>
          <div>
            <h2 className="display-font" style={{ fontSize: "1.5rem", marginBottom: "0.35rem" }}>Rule Knowledge Quiz</h2>
            <p style={{ color: "var(--text-muted)", fontSize: "0.9rem" }}>
              5 questions · +20 points for correct answers · -5 points for wrong answers
            </p>
          </div>
          <div style={{ minWidth: 140, textAlign: "right" }}>
            <p style={{ fontSize: "0.7rem", letterSpacing: "0.1em", textTransform: "uppercase", color: "var(--text-muted)", marginBottom: "0.25rem" }}>
              Total Score
            </p>
            <p className="display-font" style={{ fontSize: "1.6rem", color: scoreTone, margin: 0 }}>{score}</p>
          </div>
        </div>

        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "1rem" }}>
          <span style={{ fontSize: "0.7rem", textTransform: "uppercase", letterSpacing: "0.12em", color: "var(--text-muted)" }}>
            Question {currentQuestionIndex + 1} of {quizQuestions.length}
          </span>
          <span style={{ fontSize: "0.7rem", textTransform: "uppercase", letterSpacing: "0.12em", color: "var(--text-muted)" }}>
            {selectedOption === null ? "Select one answer" : "Locked in"}
          </span>
        </div>

        <h3 className="display-font" style={{ fontSize: "1.2rem", marginBottom: "1rem" }}>
          {currentQuestion.question}
        </h3>

        <div style={{ display: "grid", gridTemplateColumns: "repeat(2, minmax(0, 1fr))", gap: "0.75rem", marginBottom: "1.25rem" }}>
          {currentQuestion.options.map((option, optionIndex) => {
            const isSelected = selectedOption === optionIndex;
            const isCorrect = optionIndex === currentQuestion.correctIndex;
            const showResult = selectedOption !== null;
            const borderColor = showResult
              ? isCorrect
                ? "var(--success)"
                : isSelected
                  ? "var(--danger)"
                  : "rgba(148,163,184,0.2)"
              : "rgba(148,163,184,0.2)";

            return (
              <button
                key={option}
                type="button"
                className="card"
                onClick={() => handleSubmitAnswer(optionIndex)}
                style={{
                  textAlign: "left",
                  borderColor,
                  padding: "0.9rem 1rem",
                  cursor: selectedOption === null ? "pointer" : "default",
                  opacity: showResult && !isSelected && !isCorrect ? 0.7 : 1,
                }}
              >
                <div style={{ display: "flex", justifyContent: "space-between", gap: "0.75rem", alignItems: "center" }}>
                  <span style={{ fontSize: "0.95rem" }}>{option}</span>
                  {showResult && isCorrect && <CheckCircle2 size={18} style={{ color: "var(--success)" }} />}
                  {showResult && isSelected && !isCorrect && <AlertTriangle size={18} style={{ color: "var(--danger)" }} />}
                </div>
              </button>
            );
          })}
        </div>

        <div style={{ display: "flex", flexWrap: "wrap", gap: "1rem", justifyContent: "space-between", alignItems: "center" }}>
          <p style={{ color: "var(--text-muted)", margin: 0, minHeight: "1.2rem" }}>
            {answerFeedback || "Choose an option to reveal the result."}
          </p>
          <div style={{ display: "flex", gap: "0.75rem" }}>
            <button
              type="button"
              onClick={handleRestartQuiz}
              style={{ padding: "0.6rem 1rem" }}
            >
              Restart
            </button>
            <button
              type="button"
              onClick={isLastQuestion ? handleRestartQuiz : handleNextQuestion}
              disabled={selectedOption === null}
              style={{ padding: "0.6rem 1rem" }}
            >
              {isLastQuestion ? "Finish" : "Next Question"}
            </button>
          </div>
        </div>

        {isLastQuestion && selectedOption !== null && (
          <div
            className="card"
            style={{
              marginTop: "1.5rem",
              padding: "1.25rem",
              borderColor: scoreTone,
              background: "rgba(15,23,42,0.35)",
            }}
          >
            <div style={{ display: "flex", flexWrap: "wrap", gap: "1rem", alignItems: "center", justifyContent: "space-between" }}>
              <div>
                <p style={{ fontSize: "0.7rem", textTransform: "uppercase", letterSpacing: "0.12em", color: "var(--text-muted)", marginBottom: "0.4rem" }}>
                  Final Results
                </p>
                <h4 className="display-font" style={{ fontSize: "1.25rem", margin: 0 }}>
                  {score >= 60 ? "Outstanding run." : score >= 20 ? "Solid knowledge." : "Keep practicing."}
                </h4>
              </div>
              <div style={{ textAlign: "right" }}>
                <p style={{ color: "var(--text-muted)", margin: 0, fontSize: "0.85rem" }}>Total Score</p>
                <p className="display-font" style={{ fontSize: "2rem", color: scoreTone, margin: 0 }}>{score}</p>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
