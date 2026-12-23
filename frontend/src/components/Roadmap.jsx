import { useCallback, useEffect, useRef, useState } from "react";
import {
  Bot,
  User,
  Send,
  RotateCcw,
  Sparkles,
  BookOpen,
  Brain,
  Wallet,
  Rocket,
  Lightbulb,
  CheckCircle2,
  Circle,
  LoaderCircle,
} from "lucide-react";
import { sendRoadmapChatMessage } from "../api/client.js";

const INITIAL_QUICK_PROMPTS = [
  "Full Stack Developer roadmap",
  "Data Analyst / AI roadmap",
  "UI/UX Designer roadmap",
  "Cloud / DevOps Engineer roadmap",
];

const SECTION_RULES = [
  { key: "path", pattern: /📚\s*Path:?/i },
  { key: "skills", pattern: /🧠\s*Skills:?/i },
  { key: "salary", pattern: /💰\s*Salary:?/i },
  { key: "steps", pattern: /🚀\s*Steps:?/i },
  { key: "tips", pattern: /📌\s*Tips?:?/i },
];

let uidCounter = 1;
function nextId(prefix) {
  uidCounter += 1;
  return `${prefix}-${Date.now()}-${uidCounter}`;
}

function stripBullets(line) {
  return line
    .replace(/^([-•*]|\d+[.)])\s*/, "")
    .replace(/\*\*/g, "")
    .trim();
}

function cleanInlineMarkdown(text) {
  return (text || "").replace(/\*\*/g, "");
}

function getDefaultTopic(selectedCareer, preferences) {
  return (
    selectedCareer?.title?.trim() ||
    preferences?.preferredCareers?.[0]?.trim() ||
    "Career Mentor"
  );
}

function parseMentorReply(text) {
  if (!text) return { isRoadmap: false, plainText: "" };

  const hasRoadmapMarkers =
    /🎯\s*Career:/i.test(text) ||
    (text.includes("📚") && text.includes("🚀"));

  if (!hasRoadmapMarkers) {
    return { isRoadmap: false, plainText: cleanInlineMarkdown(text.trim()) };
  }

  const sections = {
    career: "",
    path: [],
    skills: [],
    salary: [],
    steps: [],
    tips: [],
  };

  let currentSection = null;

  for (const rawLine of text.split("\n")) {
    const line = rawLine.trim();
    if (!line) continue;

    if (/🎯\s*Career:/i.test(line)) {
      sections.career = cleanInlineMarkdown(
        line.replace(/.*🎯\s*Career:\s*/i, "").trim()
      );
      currentSection = null;
      continue;
    }

    const matchedRule = SECTION_RULES.find((rule) => rule.pattern.test(line));
    if (matchedRule) {
      currentSection = matchedRule.key;
      continue;
    }

    if (currentSection) {
      const cleaned = stripBullets(line);
      if (cleaned) sections[currentSection].push(cleaned);
    }
  }

  const hasParsedContent =
    sections.career ||
    sections.path.length > 0 ||
    sections.skills.length > 0 ||
    sections.steps.length > 0;

  return {
    isRoadmap: hasParsedContent,
    sections,
    plainText: cleanInlineMarkdown(text.trim()),
  };
}

function RoadmapCard({ sections, checkedSteps, onToggleStep, cardKeyPrefix }) {
  return (
    <div className="mt-2 rounded-2xl border border-blue-200 dark:border-slate-700 bg-gradient-to-b from-blue-50/80 to-white dark:from-slate-900 dark:to-slate-950 text-slate-900 dark:text-slate-100 p-5 space-y-5 shadow-sm">
      {sections.career && (
        <div className="flex items-center justify-between gap-3 flex-wrap border-b border-blue-100 dark:border-slate-800 pb-3.5">
          <div>
            <span className="text-xs font-semibold uppercase tracking-wider text-blue-600 dark:text-blue-400">
              Career Roadmap
            </span>
            <h3 className="text-lg md:text-xl font-semibold text-slate-900 dark:text-white mt-0.5">
              🎯 {sections.career}
            </h3>
          </div>
          <span className="text-xs px-3 py-1 rounded-full bg-blue-100 text-blue-800 dark:bg-blue-900/80 dark:text-blue-200 font-medium">
            Step-by-Step Guide
          </span>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {sections.path.length > 0 && (
          <div className="rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 p-4">
            <div className="flex items-center gap-2 font-medium text-sm text-blue-700 dark:text-blue-300 mb-2.5">
              <BookOpen className="w-4 h-4 shrink-0" />
              <span>Learning Path</span>
            </div>
            <ul className="space-y-2 text-sm text-slate-700 dark:text-slate-200">
              {sections.path.map((item, i) => (
                <li key={i} className="flex items-start gap-2">
                  <span className="text-blue-500 dark:text-blue-400 font-semibold mt-0.5">
                    •
                  </span>
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>
        )}

        {sections.skills.length > 0 && (
          <div className="rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 p-4">
            <div className="flex items-center gap-2 font-medium text-sm text-purple-700 dark:text-purple-300 mb-2.5">
              <Brain className="w-4 h-4 shrink-0" />
              <span>Key Skills to Build</span>
            </div>
            <div className="flex flex-wrap gap-2">
              {sections.skills.map((skill, i) => (
                <span
                  key={i}
                  className="text-xs px-3 py-1.5 rounded-lg bg-purple-100 text-purple-800 dark:bg-purple-900/70 dark:text-purple-100 border border-purple-200 dark:border-purple-700 font-medium"
                >
                  {skill}
                </span>
              ))}
            </div>
          </div>
        )}
      </div>

      {sections.salary.length > 0 && (
        <div className="rounded-xl bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800 p-4">
          <div className="flex items-center gap-2 font-medium text-sm text-emerald-800 dark:text-emerald-300 mb-2.5">
            <Wallet className="w-4 h-4 shrink-0" />
            <span>Expected Salary</span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-sm">
            {sections.salary.map((sal, i) => (
              <div
                key={i}
                className="rounded-lg bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-100 px-3.5 py-2.5 border border-emerald-200/80 dark:border-emerald-700/70 font-medium"
              >
                {sal}
              </div>
            ))}
          </div>
        </div>
      )}

      {sections.steps.length > 0 && (
        <div className="rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 p-4">
          <div className="flex items-center gap-2 font-medium text-sm text-blue-700 dark:text-blue-300 mb-3">
            <Rocket className="w-4 h-4 shrink-0" />
            <span>Action Steps (Tap to mark done)</span>
          </div>
          <div className="space-y-2.5">
            {sections.steps.map((step, i) => {
              const stepKey = `${cardKeyPrefix}-step-${i}`;
              const done = Boolean(checkedSteps[stepKey]);
              return (
                <button
                  key={stepKey}
                  type="button"
                  onClick={() => onToggleStep(stepKey)}
                  className={`w-full text-left flex items-start gap-3 p-3 rounded-xl border text-sm transition-colors ${
                    done
                      ? "bg-green-50 dark:bg-green-950/40 border-green-300 dark:border-green-700 text-slate-600 dark:text-slate-400"
                      : "bg-slate-50 dark:bg-slate-900/80 border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-100 hover:border-blue-400"
                  }`}
                >
                  {done ? (
                    <CheckCircle2 className="w-4 h-4 text-green-600 dark:text-green-400 shrink-0 mt-0.5" />
                  ) : (
                    <Circle className="w-4 h-4 text-slate-400 dark:text-slate-500 shrink-0 mt-0.5" />
                  )}
                  <span className={done ? "line-through opacity-75" : ""}>
                    <strong className="mr-1.5 text-slate-900 dark:text-white">
                      {i + 1}.
                    </strong>
                    {step}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {sections.tips.length > 0 && (
        <div className="rounded-xl bg-amber-50 dark:bg-amber-950/45 border border-amber-200 dark:border-amber-800 p-4">
          <div className="flex items-center gap-2 font-medium text-sm text-amber-900 dark:text-amber-300 mb-1.5">
            <Lightbulb className="w-4 h-4 shrink-0" />
            <span>Mentor Tip</span>
          </div>
          <ul className="space-y-1 text-sm text-amber-950 dark:text-amber-100">
            {sections.tips.map((tip, i) => (
              <li key={i}>• {tip}</li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

function createBotMessage(id, text, quickReplies) {
  return {
    id,
    sender: "bot",
    text,
    parsed: parseMentorReply(text),
    ...(quickReplies ? { quickReplies } : {}),
  };
}

function buildGreeting(selectedCareer, preferences) {
  const suggested =
    selectedCareer?.title?.trim() || preferences?.preferredCareers?.[0]?.trim();

  const quickReplies = suggested
    ? [
        `${suggested} roadmap`,
        ...INITIAL_QUICK_PROMPTS.filter(
          (p) => !p.toLowerCase().includes(suggested.toLowerCase())
        ),
      ].slice(0, 4)
    : INITIAL_QUICK_PROMPTS;

  const text = suggested
    ? `Hi! I've pre-filled "${suggested} roadmap" in the input below. Press Send or customize your question anytime.`
    : "Hi! Tell me what you're doing right now or which career path you'd like a roadmap for.";

  return createBotMessage("welcome-0", text, quickReplies);
}

export default function Roadmap({ preferences, selectedCareer }) {
  const initialCareerTitle = selectedCareer?.title?.trim() || "";

  const [messages, setMessages] = useState(() => [
    buildGreeting(selectedCareer, preferences),
  ]);
  const [input, setInput] = useState(() =>
    initialCareerTitle ? `${initialCareerTitle} roadmap` : ""
  );
  const [isSending, setIsSending] = useState(false);
  const [checkedSteps, setCheckedSteps] = useState({});
  const [activeCareer, setActiveCareer] = useState(() =>
    getDefaultTopic(selectedCareer, preferences)
  );

  const messagesRef = useRef(messages);
  const bottomRef = useRef(null);
  const inputRef = useRef(null);
  const abortControllerRef = useRef(null);

  useEffect(() => {
    messagesRef.current = messages;
  }, [messages]);

  useEffect(() => {
    return () => abortControllerRef.current?.abort();
  }, []);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, isSending]);

  // Pre-fill the input box whenever a career path is passed from CareerPaths
  useEffect(() => {
    const nextTitle = selectedCareer?.title?.trim();
    if (!nextTitle) return;

    setActiveCareer(nextTitle);
    setInput(`${nextTitle} roadmap`);
    inputRef.current?.focus();

    setMessages((prev) => {
      if (prev.length === 1 && prev[0].id === "welcome-0") {
        return [buildGreeting(selectedCareer, preferences)];
      }
      return prev;
    });
  }, [selectedCareer, preferences]);

  const sendToChat = useCallback(
    async (rawText) => {
      const trimmed = rawText.trim();
      if (!trimmed || isSending) return;

      abortControllerRef.current?.abort();
      const controller = new AbortController();
      abortControllerRef.current = controller;

      setActiveCareer(trimmed);

      const userMessage = {
        id: nextId("u"),
        sender: "user",
        text: trimmed,
      };
      const nextHistory = [...messagesRef.current, userMessage];

      setInput("");
      setMessages(nextHistory);
      setIsSending(true);

      try {
        const data = await sendRoadmapChatMessage(
          {
            message: trimmed,
            preferences,
            history: nextHistory.map(({ sender, text }) => ({ sender, text })),
          },
          controller.signal
        );

        const replyText =
          data?.reply ||
          data?.message ||
          "Here is some guidance to help you move forward.";

        setMessages((prev) => [
          ...prev,
          createBotMessage(nextId("b"), replyText, INITIAL_QUICK_PROMPTS),
        ]);
      } catch (err) {
        if (err.name !== "CanceledError") {
          setMessages((prev) => [
            ...prev,
            createBotMessage(
              nextId("err"),
              `⚠️ Couldn't reach the chat server (${err.message}). Please try again.`
            ),
          ]);
        }
      } finally {
        setIsSending(false);
      }
    },
    [isSending, preferences]
  );

  const handleReset = useCallback(() => {
    abortControllerRef.current?.abort();
    setInput("");
    setIsSending(false);
    setCheckedSteps({});
    setActiveCareer(getDefaultTopic(selectedCareer, preferences));
    setMessages([buildGreeting(null, preferences)]);
  }, [selectedCareer, preferences]);

  const toggleStep = useCallback((key) => {
    setCheckedSteps((prev) => ({ ...prev, [key]: !prev[key] }));
  }, []);

  return (
    <div className="max-w-4xl mx-auto p-4 md:p-6 lg:p-8 space-y-5">
      <div className="flex items-start justify-between gap-4 flex-wrap">
        <div>
          <h1 className="mb-1">Career Mentor &amp; Roadmap</h1>
          <p className="text-sm text-[var(--muted-foreground)]">
            Ask a question or pick a career path below to generate your roadmap on demand.
          </p>
        </div>

        <button
          type="button"
          onClick={handleReset}
          className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border border-[var(--border)] bg-[var(--card)] hover:bg-[var(--accent)] text-sm transition-colors"
        >
          <RotateCcw className="w-4 h-4" />
          <span>New Chat</span>
        </button>
      </div>

      <div className="bg-[var(--card)] border border-[var(--border)] rounded-2xl overflow-hidden shadow-sm">
        <div className="px-5 py-3.5 border-b border-[var(--border)] flex items-center justify-between bg-[var(--muted)]/50">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-full bg-blue-600 text-white flex items-center justify-center">
              <Bot className="w-4 h-4" />
            </div>
            <div>
              <p className="text-sm font-medium">CareerPath Mentor</p>
              <p className="text-xs text-[var(--muted-foreground)]">
                Topic: {activeCareer}
              </p>
            </div>
          </div>
          <span className="inline-flex items-center gap-1 text-xs px-2.5 py-1 rounded-full bg-blue-100 text-blue-700 dark:bg-blue-900/70 dark:text-blue-200 font-medium">
            <Sparkles className="w-3.5 h-3.5" />
            Gemini Mentor
          </span>
        </div>

        <div className="p-5 space-y-5 max-h-[620px] overflow-y-auto">
          {messages.map((msg, idx) => {
            const isBot = msg.sender === "bot";
            const isLatestBot = isBot && idx === messages.length - 1;
            const parsed = isBot ? msg.parsed || parseMentorReply(msg.text) : null;

            return (
              <div key={msg.id} className="space-y-2.5">
                <div
                  className={`flex items-start gap-3 ${
                    isBot ? "justify-start" : "justify-end"
                  }`}
                >
                  {isBot && (
                    <div className="w-8 h-8 rounded-full bg-blue-100 text-blue-600 dark:bg-blue-950 dark:text-blue-300 flex items-center justify-center shrink-0 mt-0.5">
                      <Bot className="w-4 h-4" />
                    </div>
                  )}

                  {isBot && parsed?.isRoadmap ? (
                    <div className="flex-1 min-w-0">
                      <RoadmapCard
                        sections={parsed.sections}
                        checkedSteps={checkedSteps}
                        onToggleStep={toggleStep}
                        cardKeyPrefix={msg.id}
                      />
                    </div>
                  ) : (
                    <div
                      className={`max-w-[82%] rounded-2xl px-4 py-3 text-sm leading-relaxed whitespace-pre-line ${
                        isBot
                          ? "bg-[var(--muted)] text-[var(--foreground)] rounded-tl-sm"
                          : "bg-blue-600 text-white rounded-tr-sm"
                      }`}
                    >
                      {isBot ? parsed.plainText : msg.text}
                    </div>
                  )}

                  {!isBot && (
                    <div className="w-8 h-8 rounded-full bg-slate-200 text-slate-700 dark:bg-slate-700 dark:text-slate-100 flex items-center justify-center shrink-0 mt-0.5">
                      <User className="w-4 h-4" />
                    </div>
                  )}
                </div>

                {isLatestBot && msg.quickReplies?.length > 0 && !isSending && (
                  <div className="pl-11 flex flex-wrap gap-2">
                    {msg.quickReplies.map((option) => (
                      <button
                        key={option}
                        type="button"
                        onClick={() => sendToChat(option)}
                        className="text-xs px-3 py-1.5 rounded-full border border-blue-200 dark:border-blue-800 bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-200 hover:bg-blue-100 dark:hover:bg-blue-900/70 transition-colors"
                      >
                        {option}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            );
          })}

          {isSending && (
            <div className="flex items-center gap-3 text-sm text-[var(--muted-foreground)]">
              <div className="w-8 h-8 rounded-full bg-blue-100 text-blue-600 dark:bg-blue-950 dark:text-blue-300 flex items-center justify-center">
                <LoaderCircle className="w-4 h-4 animate-spin" />
              </div>
              <span>Generating your career roadmap...</span>
            </div>
          )}

          <div ref={bottomRef} />
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            sendToChat(input);
          }}
          className="p-3.5 border-t border-[var(--border)] flex items-center gap-2 bg-[var(--card)]"
        >
          <input
            ref={inputRef}
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            disabled={isSending}
            placeholder="Ask a question or enter a career path (e.g., 'Frontend developer roadmap')..."
            className="flex-1 px-4 py-2.5 rounded-xl border border-[var(--border)] bg-[var(--background)] text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:opacity-60"
          />
          <button
            type="submit"
            disabled={!input.trim() || isSending}
            className="inline-flex items-center justify-center px-4 py-2.5 rounded-xl bg-blue-600 text-white hover:bg-blue-700 disabled:bg-gray-200 disabled:text-gray-400 transition-colors"
            aria-label="Send message"
          >
            <Send className="w-4 h-4" />
          </button>
        </form>
      </div>
    </div>
  );
}