"use client";

import { useState, useRef, useEffect, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Card } from "@/components/ui/card";
import { TabBar } from "@/components/tab-bar";
import { staggerContainer, staggerItem } from "@/lib/motion";
import { getIconComponent, getColorClasses } from "@/components/dashboard/agent-status-card";
import {
  Send,
  Terminal,
  Loader2,
  Users,
  Mic,
  MicOff,
  Volume2,
  VolumeX,
  ChevronDown,
  MessageSquare,
  FileText,
  Globe,
  PenTool,
  RefreshCcw,
  CheckCircle,
} from "lucide-react";

const TABS = [
  { id: "chat", label: "Chat" },
  { id: "command", label: "Command" },
];

const AI_MODES = {
  chat: {
    id: "chat",
    label: "Chat",
    icon: MessageSquare,
    description: "Natural conversation with AI",
    available: true,
  },
  summarize: {
    id: "summarize",
    label: "Summarize",
    icon: FileText,
    description: "Condense long-form content",
    available: typeof window !== "undefined" && "Summarizer" in window,
    options: [
      { id: "short", label: "Short", value: "short" },
      { id: "medium", label: "Medium", value: "medium" },
      { id: "long", label: "Long", value: "long" },
    ],
    formats: [
      { id: "plain", label: "Plain text", value: "plain" },
      { id: "bullets", label: "Bullets", value: "bullets" },
      { id: "keyPoints", label: "Key points", value: "key-points" },
    ],
  },
  translate: {
    id: "translate",
    label: "Translate",
    icon: Globe,
    description: "Translate to other languages",
    available: typeof window !== "undefined" && "Translator" in window,
    languages: [
      { id: "es", label: "Spanish", value: "es" },
      { id: "fr", label: "French", value: "fr" },
      { id: "de", label: "German", value: "de" },
      { id: "ja", label: "Japanese", value: "ja" },
      { id: "ko", label: "Korean", value: "ko" },
      { id: "zh", label: "Chinese", value: "zh" },
      { id: "pt", label: "Portuguese", value: "pt" },
      { id: "it", label: "Italian", value: "it" },
    ],
  },
  write: {
    id: "write",
    label: "Write",
    icon: PenTool,
    description: "Generate new content",
    available: typeof window !== "undefined" && "Writer" in window,
    tones: [
      { id: "formal", label: "Formal", value: "formal" },
      { id: "informal", label: "Informal", value: "informal" },
      { id: "friendly", label: "Friendly", value: "friendly" },
      { id: "professional", label: "Professional", value: "professional" },
      { id: "casual", label: "Casual", value: "casual" },
    ],
    lengths: [
      { id: "short", label: "Short", value: "short" },
      { id: "medium", label: "Medium", value: "medium" },
      { id: "long", label: "Long", value: "long" },
    ],
  },
  rewrite: {
    id: "rewrite",
    label: "Rewrite",
    icon: RefreshCcw,
    description: "Revise existing text",
    available: typeof window !== "undefined" && "Rewriter" in window,
    tones: [
      { id: "formal", label: "Formal", value: "formal" },
      { id: "informal", label: "Informal", value: "informal" },
      { id: "friendly", label: "Friendly", value: "friendly" },
      { id: "professional", label: "Professional", value: "professional" },
    ],
  },
  proofread: {
    id: "proofread",
    label: "Proofread",
    icon: CheckCircle,
    description: "Check grammar and spelling",
    available: typeof window !== "undefined" && "Proofreader" in window,
  },
};

interface AgentInfo {
  id: string;
  name: string;
  icon: string;
  color: string;
  status: string;
}

interface Message {
  role: "user" | "assistant" | "system";
  content: string;
  agent: string;
}

function VoiceWaveform({ isListening }: { isListening: boolean }) {
  return (
    <div className="flex items-center gap-1 h-6">
      {[1, 2, 3, 4, 5].map((i) => (
        <motion.div
          key={i}
          className="w-1 bg-accent-amber rounded-full"
          animate={isListening ? { height: [4, 16, 8, 20, 6] } : { height: 4 }}
          transition={{ duration: 0.5, repeat: isListening ? Infinity : 0, delay: i * 0.1, ease: "easeInOut" }}
        />
      ))}
    </div>
  );
}

function VoiceButton({ isListening, onClick, disabled }: { isListening: boolean; onClick: () => void; disabled: boolean }) {
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      className={`flex items-center gap-2 px-3 py-2.5 rounded-xl transition-all disabled:opacity-30 ${
        isListening
          ? "bg-accent-amber/[0.25] text-accent-amber shadow-[0_0_12px_rgba(251,191,36,0.3)]"
          : "bg-white/[0.04] text-text-muted hover:bg-white/[0.08] hover:text-text"
      }`}
      title={isListening ? "Stop listening" : "Start voice input"}
    >
      {isListening ? (
        <>
          <VoiceWaveform isListening={isListening} />
          <MicOff className="w-4 h-4" />
        </>
      ) : (
        <Mic className="w-4 h-4" />
      )}
    </button>
  );
}

function ChatTab() {
  const [agents, setAgents] = useState<AgentInfo[]>([]);
  const [target, setTarget] = useState<string>("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState<string | null>(null);
  const [chatHistories, setChatHistories] = useState<Record<string, Message[]>>({});
  const scrollRef = useRef<HTMLDivElement>(null);
  const [isListening, setIsListening] = useState(false);
  const recognitionRef = useRef<any>(null);
  const finalTranscriptRef = useRef("");
  const [autoSpeak, setAutoSpeak] = useState(false);
  const [aiMode, setAiMode] = useState<keyof typeof AI_MODES>("chat");
  const [modeOptions, setModeOptions] = useState<Record<string, string>>({});
  const [showModeMenu, setShowModeMenu] = useState(false);
  const [agentStatuses, setAgentStatuses] = useState<Record<string, string>>({});
  const [restarting, setRestarting] = useState(false);
  const [voiceStatus, setVoiceStatus] = useState<"checking" | "unsupported" | "denied" | "prompt" | "granted" | "error">("checking");

  // Fetch agents on mount
  useEffect(() => {
    fetch("/api/agent-status")
      .then((r) => r.json())
      .then((data) => {
        const list = (data.agents || []).map((a: any) => ({
          id: a.id,
          name: a.name,
          icon: a.icon || "bot",
          color: a.color || "green",
          status: a.status,
        }));
        setAgents(list);
        if (list.length > 0 && !target) setTarget(list[0].id);
      })
      .catch(() => {});
  }, []);

  const currentAgent = agents.find((a) => a.id === target);
  const targetOptions = [...agents, { id: "all", name: "All Agents", icon: "users", color: "green" }];

  const getMessages = useCallback(
    (id: string): Message[] => {
      if (!chatHistories[id]) {
        const agent = agents.find((a) => a.id === id);
        const label = agent ? agent.name : id === "all" ? "All agents" : id;
        return [{ role: "system", content: `Chatting with ${label}.`, agent: "system" }];
      }
      return chatHistories[id];
    },
    [chatHistories, agents]
  );

  const setMessages = useCallback(
    (id: string, updater: Message[] | ((prev: Message[]) => Message[])) => {
      setChatHistories((prev) => {
        const current = prev[id] || getMessages(id);
        const next = typeof updater === "function" ? updater(current) : updater;
        return { ...prev, [id]: next };
      });
    },
    [getMessages]
  );

  const messages = getMessages(target);

  // Load from localStorage
  useEffect(() => {
    try {
      const saved = localStorage.getItem("claw_chat_histories");
      if (saved) setChatHistories(JSON.parse(saved));
    } catch {}
  }, []);

  // Save to localStorage
  useEffect(() => {
    if (Object.keys(chatHistories).length > 0) {
      try {
        localStorage.setItem("claw_chat_histories", JSON.stringify(chatHistories));
      } catch {}
    }
  }, [chatHistories]);

  const clearHistory = () => {
    if (confirm("Clear all chat history? This cannot be undone.")) {
      setChatHistories({});
      localStorage.removeItem("claw_chat_histories");
    }
  };

  const checkAgentStatus = useCallback(async () => {
    try {
      const res = await fetch("/api/restart-agents");
      if (res.ok) {
        const data = await res.json();
        const statuses: Record<string, string> = {};
        for (const a of data.agents || []) statuses[a.id] = a.status;
        setAgentStatuses(statuses);
      }
    } catch {}
  }, []);

  const restartAgents = async () => {
    setRestarting(true);
    try {
      const res = await fetch("/api/restart-agents", { method: "POST" });
      if (res.ok) {
        await new Promise((r) => setTimeout(r, 2000));
        await checkAgentStatus();
      }
    } catch {} finally {
      setRestarting(false);
    }
  };

  useEffect(() => {
    checkAgentStatus();
    const interval = setInterval(checkAgentStatus, 30000);
    return () => clearInterval(interval);
  }, [checkAgentStatus]);

  useEffect(() => {
    if (scrollRef.current) scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
  }, [chatHistories, target, loading]);

  const speak = useCallback((text: string) => {
    if (!autoSpeak || !window.speechSynthesis) return;
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.rate = 1;
    utterance.pitch = 1;
    const voices = window.speechSynthesis.getVoices();
    const preferredVoice = voices.find((v) => v.name.includes("Google US English")) || voices.find((v) => v.lang === "en-US") || voices[0];
    if (preferredVoice) utterance.voice = preferredVoice;
    window.speechSynthesis.speak(utterance);
  }, [autoSpeak]);

  const stopSpeaking = useCallback(() => {
    if (window.speechSynthesis) window.speechSynthesis.cancel();
  }, []);

  // Speech recognition
  useEffect(() => {
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRecognition) {
      setVoiceStatus("unsupported");
      return;
    }
    setVoiceStatus("granted");
    try {
      const recognition = new SpeechRecognition();
      recognition.continuous = true;
      recognition.interimResults = true;
      recognition.lang = "en-US";
      recognition.onresult = (event: any) => {
        let final = "";
        for (let i = event.resultIndex; i < event.results.length; i++) {
          if (event.results[i].isFinal) final += event.results[i][0].transcript;
        }
        if (final) {
          finalTranscriptRef.current += final;
          setMessage(finalTranscriptRef.current);
        }
      };
      recognition.onend = () => setIsListening(false);
      recognitionRef.current = recognition;
    } catch {
      setVoiceStatus("unsupported");
    }
  }, []);

  const toggleListening = () => {
    if (!recognitionRef.current) return;
    if (isListening) {
      recognitionRef.current.stop();
      setIsListening(false);
    } else {
      finalTranscriptRef.current = message;
      recognitionRef.current.start();
      setIsListening(true);
    }
  };

  // Keyboard shortcuts
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.code === "Space" && !["INPUT", "TEXTAREA"].includes((e.target as HTMLElement)?.tagName)) {
        e.preventDefault();
        toggleListening();
      }
      if (e.code === "Escape" && isListening) {
        recognitionRef.current?.stop();
        setIsListening(false);
      }
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [isListening]);

  const processWithAIMode = async (input: string) => {
    switch (aiMode) {
      case "summarize": {
        const Summarizer = (window as any).Summarizer;
        if (!Summarizer) throw new Error("Summarizer not available");
        const summarizer = await Summarizer.create({
          type: modeOptions.length || "short",
          format: modeOptions.format || "plain",
        });
        return await summarizer.summarize(input);
      }
      case "translate": {
        const Translator = (window as any).Translator;
        if (!Translator) throw new Error("Translator not available");
        const translator = await Translator.create({ targetLanguage: modeOptions.language || "es" });
        return await translator.translate(input);
      }
      case "write": {
        const Writer = (window as any).Writer;
        if (!Writer) throw new Error("Writer not available");
        const writer = await Writer.create({
          tone: modeOptions.tone || "formal",
          length: modeOptions.length || "medium",
        });
        return await writer.write(input);
      }
      case "rewrite": {
        const Rewriter = (window as any).Rewriter;
        if (!Rewriter) throw new Error("Rewriter not available");
        const rewriter = await Rewriter.create({ tone: modeOptions.tone || "as-is" });
        return await rewriter.rewrite(input);
      }
      case "proofread": {
        const Proofreader = (window as any).Proofreader;
        if (!Proofreader) throw new Error("Proofreader not available");
        const proofreader = await Proofreader.create();
        return await proofreader.proofread(input);
      }
      default:
        return input;
    }
  };

  const sendToAgent = useCallback(async (agentId: string, allMessages: Message[]) => {
    const chatHistory = allMessages
      .filter((m) => m.role !== "system")
      .map((m) => ({ role: m.role, content: m.content, agent: m.agent }));
    const res = await fetch("/api/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ messages: chatHistory, agent: agentId }),
    });
    if (!res.ok) throw new Error("Chat failed");
    const data = await res.json();
    return data;
  }, []);

  const handleSend = async () => {
    if (!message.trim() || loading) return;
    const cleanMessage = message.replace(/\u200B.*$/, "").trim();
    const userMsg: Message = { role: "user", content: cleanMessage, agent: target };
    const updated = [...messages, userMsg];
    setMessages(target, updated);
    setMessage("");

    if (aiMode !== "chat") {
      setLoading("ai-mode");
      try {
        const result = await processWithAIMode(cleanMessage);
        setMessages(target, (prev) => [...prev, { role: "assistant", content: result, agent: agents[0]?.id || "system" }]);
        speak(result);
      } catch (err: any) {
        setMessages(target, (prev) => [...prev, { role: "assistant", content: `Error: ${err.message}`, agent: "system" }]);
      } finally {
        setLoading(null);
      }
      return;
    }

    if (target === "all") {
      setLoading("all");
      try {
        const data = await sendToAgent("all", updated);
        const replies: Message[] = [];
        if (data.agentReplies) {
          for (const [id, reply] of Object.entries(data.agentReplies)) {
            replies.push({ role: "assistant", content: reply as string, agent: id });
          }
        } else if (data.reply) {
          replies.push({ role: "assistant", content: data.reply, agent: agents[0]?.id || "system" });
        }
        setMessages("all", (prev) => [...prev, ...replies]);
        if (replies[0]) speak(replies[0].content);
      } catch {
        setMessages("all", (prev) => [...prev, { role: "assistant", content: "Couldn't connect. Try again?", agent: "system" }]);
      } finally {
        setLoading(null);
      }
    } else {
      setLoading(target);
      try {
        const data = await sendToAgent(target, updated);
        setMessages(target, (prev) => [...prev, { role: "assistant", content: data.reply, agent: target }]);
        speak(data.reply);
      } catch {
        setMessages(target, (prev) => [...prev, { role: "assistant", content: "Couldn't connect. Try again?", agent: target }]);
      } finally {
        setLoading(null);
      }
    }
  };

  const currentMode = AI_MODES[aiMode];
  const anyOffline = Object.values(agentStatuses).some((s) => s === "offline");

  // Render icon for an agent ID
  const renderAgentIcon = (agentId: string, size = "w-4 h-4") => {
    if (agentId === "all") return <Users className={size} />;
    const agent = agents.find((a) => a.id === agentId);
    if (!agent) return <Terminal className={size} />;
    const Icon = getIconComponent(agent.icon);
    const colors = getColorClasses(agent.color);
    return <Icon className={`${size} ${colors.text}`} />;
  };

  const getAgentName = (agentId: string) => {
    if (agentId === "all") return "All Agents";
    if (agentId === "system") return "System";
    return agents.find((a) => a.id === agentId)?.name || agentId;
  };

  const getAgentBgClass = (agentId: string) => {
    if (agentId === "all") return "bg-accent-green/[0.08]";
    const agent = agents.find((a) => a.id === agentId);
    if (!agent) return "bg-white/[0.04]";
    const colors = getColorClasses(agent.color);
    return colors.bg.replace("0.06", "0.08");
  };

  const getAgentBorderClass = (agentId: string) => {
    if (agentId === "all") return "bg-accent-green/[0.08] border-accent-green/20 text-accent-green";
    const agent = agents.find((a) => a.id === agentId);
    if (!agent) return "bg-white/[0.04] border-white/20 text-text";
    const colors = getColorClasses(agent.color);
    return `${colors.bg.replace("0.06", "0.08")} border-${agent.color === "amber" ? "accent-amber" : agent.color === "lavender" ? "accent-lavender" : agent.color === "rose" ? "accent-rose" : agent.color === "blue" ? "accent-blue" : "accent-green"}/20 ${colors.text}`;
  };

  if (agents.length === 0) {
    return <div className="text-text-dim text-sm animate-pulse py-12 text-center">Loading agents...</div>;
  }

  return (
    <div className="flex flex-col h-[calc(100vh-12rem)]">
      <div className="flex items-center gap-2 mb-3">
        <div className="relative flex-1">
          <button
            onClick={() => setShowModeMenu(!showModeMenu)}
            className={`w-full flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-medium border transition-colors ${getAgentBorderClass(target)}`}
          >
            {renderAgentIcon(target)}
            <span className="flex-1 text-left">{getAgentName(target)}</span>
            <ChevronDown className="w-3 h-3 shrink-0" />
          </button>

          {showModeMenu && (
            <div className="absolute top-full left-0 right-0 mt-1 bg-[#141425]/95 border border-white/[0.1] rounded-xl shadow-xl z-50 overflow-hidden">
              {targetOptions.map((opt) => (
                <button
                  key={opt.id}
                  onClick={() => { setTarget(opt.id); setShowModeMenu(false); }}
                  className={`w-full flex items-center gap-2 px-3 py-2 text-xs transition-colors hover:bg-white/[0.06] ${
                    target === opt.id ? "bg-white/[0.04]" : ""
                  }`}
                >
                  {renderAgentIcon(opt.id)}
                  <span className={target === opt.id ? "text-text" : "text-text-muted"}>{opt.name}</span>
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Agent status / restart button */}
        {Object.keys(agentStatuses).length > 0 && (
          <button
            onClick={restartAgents}
            disabled={restarting}
            className={`p-2 rounded-xl transition-colors ${
              restarting ? "animate-spin text-accent-amber" : anyOffline ? "text-accent-rose hover:bg-accent-rose/[0.1]" : "text-accent-green hover:bg-accent-green/[0.1]"
            }`}
            title={anyOffline ? "Some agents offline — click to restart" : "All agents online"}
          >
            <RefreshCcw className="w-4 h-4" />
          </button>
        )}

        <button onClick={clearHistory} className="text-[10px] text-text-dim hover:text-accent-rose transition-colors px-2 py-1 rounded-lg hover:bg-accent-rose/[0.06]">
          Clear
        </button>
      </div>

      {/* AI Mode selector */}
      <div className="flex items-center gap-1.5 mb-3 overflow-x-auto pb-1">
        {Object.values(AI_MODES).map((mode) => {
          const ModeIcon = mode.icon;
          return (
            <button
              key={mode.id}
              onClick={() => setAiMode(mode.id as keyof typeof AI_MODES)}
              disabled={!mode.available}
              className={`flex items-center gap-1 px-2 py-1 rounded-lg text-[10px] whitespace-nowrap transition-colors disabled:opacity-30 ${
                aiMode === mode.id ? "bg-accent-green/[0.12] text-accent-green" : "text-text-dim hover:text-text hover:bg-white/[0.04]"
              }`}
            >
              <ModeIcon className="w-3 h-3" />
              {mode.label}
            </button>
          );
        })}

        {(currentMode as any).options && (
          <select
            value={modeOptions.length || ""}
            onChange={(e) => setModeOptions((prev) => ({ ...prev, length: e.target.value }))}
            className="bg-white/[0.04] border border-white/[0.08] rounded-lg px-2 py-1 text-[10px] text-text focus:outline-none focus:border-accent-green/40"
          >
            {(currentMode as any).options.map((opt: any) => (
              <option key={opt.id} value={opt.value}>{opt.label}</option>
            ))}
          </select>
        )}

        {(currentMode as any).languages && (
          <select
            value={modeOptions.language || ""}
            onChange={(e) => setModeOptions((prev) => ({ ...prev, language: e.target.value }))}
            className="bg-white/[0.04] border border-white/[0.08] rounded-lg px-2 py-1 text-[10px] text-text focus:outline-none focus:border-accent-green/40"
          >
            {(currentMode as any).languages.map((opt: any) => (
              <option key={opt.id} value={opt.value}>{opt.label}</option>
            ))}
          </select>
        )}

        {(currentMode as any).tones && (
          <select
            value={modeOptions.tone || ""}
            onChange={(e) => setModeOptions((prev) => ({ ...prev, tone: e.target.value }))}
            className="bg-white/[0.04] border border-white/[0.08] rounded-lg px-2 py-1 text-[10px] text-text focus:outline-none focus:border-accent-green/40"
          >
            {(currentMode as any).tones.map((opt: any) => (
              <option key={opt.id} value={opt.value}>{opt.label}</option>
            ))}
          </select>
        )}

        {(currentMode as any).lengths && (
          <select
            value={modeOptions.length || ""}
            onChange={(e) => setModeOptions((prev) => ({ ...prev, length: e.target.value }))}
            className="bg-white/[0.04] border border-white/[0.08] rounded-lg px-2 py-1 text-[10px] text-text focus:outline-none focus:border-accent-green/40"
          >
            {(currentMode as any).lengths.map((opt: any) => (
              <option key={opt.id} value={opt.value}>{opt.label}</option>
            ))}
          </select>
        )}

        <button
          onClick={() => { setAutoSpeak(!autoSpeak); if (autoSpeak) stopSpeaking(); }}
          className={`p-1.5 rounded-lg transition-colors ${
            autoSpeak ? "bg-accent-green/[0.15] text-accent-green" : "bg-white/[0.04] text-text-dim hover:text-text"
          }`}
          title={autoSpeak ? "Auto-speak on" : "Auto-speak off"}
        >
          {autoSpeak ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
        </button>
      </div>

      {/* Messages area */}
      <div className="flex-1 overflow-y-auto p-4 space-y-3 rounded-2xl bg-white/[0.04] backdrop-blur-xl border border-white/[0.08]" ref={scrollRef}>
        {messages.map((msg, i) => (
          <motion.div key={`${target}-${i}`} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className={`flex ${msg.role === "user" ? "justify-end" : "justify-start"}`}>
            <div className={`max-w-[80%] rounded-2xl px-3 py-2 text-xs ${
              msg.role === "user"
                ? "bg-accent-green/[0.12] text-text"
                : msg.role === "system"
                ? "bg-white/[0.03] text-text-dim text-center w-full"
                : `${getAgentBgClass(msg.agent)} text-text`
            }`}>
              {msg.role === "assistant" && (
                <div className="flex items-center gap-1 mb-1">
                  {renderAgentIcon(msg.agent, "w-3 h-3")}
                  <span className="text-[10px] text-text-dim">{getAgentName(msg.agent)}</span>
                </div>
              )}
              <span className="whitespace-pre-wrap">{msg.content}</span>
            </div>
          </motion.div>
        ))}
        {loading && (
          <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="flex justify-start">
            <div className={`rounded-2xl px-3 py-2 text-xs flex items-center gap-2 ${
              loading === "ai-mode" ? "bg-accent-blue/[0.08] text-accent-blue" : `${getAgentBgClass(loading)}`
            }`}>
              <Loader2 className="w-3 h-3 animate-spin" />
              <span className="text-text-dim">
                {loading === "ai-mode" ? "Processing with AI..." : `${getAgentName(loading)} is thinking...`}
              </span>
            </div>
          </motion.div>
        )}
      </div>

      {/* Input area */}
      <div className="mt-3 space-y-2">
        <AnimatePresence>
          {isListening && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              exit={{ opacity: 0, height: 0 }}
              className="flex items-center justify-between px-3 py-2 rounded-xl bg-accent-amber/[0.08] border border-accent-amber/20"
            >
              <div className="flex items-center gap-2">
                <VoiceWaveform isListening={isListening} />
                <span className="text-[11px] text-accent-amber">Listening...</span>
              </div>
              <span className="text-[10px] text-text-dim">Press Space to stop</span>
            </motion.div>
          )}
        </AnimatePresence>

        <div className="flex items-center gap-2">
          <input
            type="text"
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && handleSend()}
            placeholder={
              aiMode !== "chat"
                ? `${currentMode.label} mode: ${currentMode.description}...`
                : target === "all"
                ? "Ask all agents..."
                : `Message ${getAgentName(target)}...`
            }
            disabled={!!loading}
            className="flex-1 bg-white/[0.04] border border-white/[0.08] rounded-xl px-4 py-2.5 text-sm text-text placeholder-text-dim focus:outline-none focus:border-accent-green/40 disabled:opacity-50"
          />
          <VoiceButton isListening={isListening} onClick={toggleListening} disabled={!!loading} />
          <button onClick={handleSend} disabled={!!loading} className="p-2.5 rounded-xl bg-accent-green/[0.15] text-accent-green hover:bg-accent-green/[0.25] transition-colors disabled:opacity-50">
            <Send className="w-4 h-4" />
          </button>
        </div>

        <p className="text-[10px] text-text-dim text-center">
          {recognitionRef.current ? (
            <>Press <kbd className="px-1.5 py-0.5 bg-white/[0.08] rounded text-text">Space</kbd> for voice &bull; <kbd className="px-1.5 py-0.5 bg-white/[0.08] rounded text-text">Esc</kbd> to stop</>
          ) : (
            "Voice not supported — use Chrome for full features"
          )}
        </p>
      </div>
    </div>
  );
}

function CommandTab() {
  const [running, setRunning] = useState<string | null>(null);
  const [result, setResult] = useState<string | null>(null);

  const runCommand = async (name: string, prompt: string) => {
    setRunning(name);
    setResult(null);
    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages: [{ role: "user", content: prompt }], agent: "primary" }),
      });
      const data = await res.json();
      setResult(data.reply);
    } catch {
      setResult("Command failed. Try again.");
    } finally {
      setRunning(null);
    }
  };

  const commands = [
    { name: "Check status", desc: "Get system health overview", icon: "\uD83D\uDD0D", prompt: "Give me a quick system status overview. What's running, what needs attention?" },
    { name: "List agents", desc: "Show configured agents", icon: "\uD83E\uDD16", prompt: "List all configured agents and their current status." },
    { name: "Check GitHub", desc: "Fetch latest GitHub activity", icon: "\uD83D\uDC19", prompt: "Summarize my recent GitHub activity. What repos have I been working on?" },
    { name: "List projects", desc: "Show all active projects", icon: "\uD83D\uDCC2", prompt: "List all my active projects and their current status." },
    { name: "List skills", desc: "Show available skills", icon: "\uD83D\uDEE0\uFE0F", prompt: "List all available skills." },
    { name: "Pending tasks", desc: "Check the task queue", icon: "\uD83D\uDCCB", prompt: "How many pending tasks are there? Show me the latest ones." },
  ];

  return (
    <div className="space-y-4">
      <motion.div className="grid grid-cols-1 sm:grid-cols-2 gap-3" variants={staggerContainer} initial="hidden" animate="show">
        {commands.map((cmd) => (
          <motion.div key={cmd.name} variants={staggerItem}>
            <Card
              className={`cursor-pointer transition-colors ${running === cmd.name ? "bg-accent-green/[0.06] border-accent-green/20" : "hover:bg-white/[0.06]"}`}
              onClick={() => !running && runCommand(cmd.name, cmd.prompt)}
            >
              <div className="flex items-center gap-3">
                <span className="text-lg">{cmd.icon}</span>
                <div>
                  <p className="text-xs font-medium text-text">{cmd.name}</p>
                  <p className="text-[10px] text-text-dim">{cmd.desc}</p>
                </div>
                {running === cmd.name ? <Loader2 className="w-3.5 h-3.5 text-accent-green ml-auto animate-spin" /> : <Terminal className="w-3.5 h-3.5 text-text-dim ml-auto" />}
              </div>
            </Card>
          </motion.div>
        ))}
      </motion.div>
      {result && (
        <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}>
          <Card>
            <p className="text-xs text-text-dim mb-1 font-medium">Result</p>
            <p className="text-xs text-text whitespace-pre-wrap">{result}</p>
          </Card>
        </motion.div>
      )}
    </div>
  );
}

export default function ChatPage() {
  const [tab, setTab] = useState("chat");
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-lg font-semibold text-text">Chat</h1>
        <TabBar tabs={TABS} activeTab={tab} onTabChange={setTab} layoutId="chat-tab" />
      </div>
      {tab === "chat" && <ChatTab />}
      {tab === "command" && <CommandTab />}
    </div>
  );
}
