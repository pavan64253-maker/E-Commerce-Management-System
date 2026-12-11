import React, { useEffect, useRef, useState } from "react";
import {
  Bot,
  Send,
  X,
  Sparkles,
  ChevronDown,
  ChevronUp,
  Settings,
  Database,
} from "lucide-react";
import { api } from "../api";

const QUICK_PROMPTS = [
  "Sales & revenue summary?",
  "Which products are low stock?",
  "Show recent orders and status",
  "How does order cancellation work?",
];

export function RagChatbot({ open: controlledOpen, onOpenChange }) {
  const [internalOpen, setInternalOpen] = useState(false);
  const open = controlledOpen !== undefined ? controlledOpen : internalOpen;
  const setOpen = (val) => {
    setInternalOpen(val);
    onOpenChange?.(val);
  };
  const [showSettings, setShowSettings] = useState(false);
  const [apiKey, setApiKey] = useState(() => localStorage.getItem("gemini_rag_key") || "");
  const [indexStatus, setIndexStatus] = useState(null);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [expandedSources, setExpandedSources] = useState({});
  const [messages, setMessages] = useState([
    {
      id: "welcome",
      role: "assistant",
      text: "Hi! I am CommerceFlow AI Assistant. Ask me anything about your live customers, products, low-stock inventory, orders, or store revenue.",
      sources: [],
    },
  ]);

  const bottomRef = useRef(null);

  useEffect(() => {
    if (open) {
      api
        .getChatbotStatus()
        .then(setIndexStatus)
        .catch(() => {});
    }
  }, [open]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, open]);

  const saveApiKey = (val) => {
    setApiKey(val);
    if (val.trim()) {
      localStorage.setItem("gemini_rag_key", val.trim());
    } else {
      localStorage.removeItem("gemini_rag_key");
    }
  };

  const sendQuery = async (text) => {
    const query = (text ?? input).trim();
    if (!query || loading) return;

    const userMsg = { id: `u-${Date.now()}`, role: "user", text: query };
    setMessages((prev) => [...prev, userMsg]);
    if (text === undefined) setInput("");
    setLoading(true);

    try {
      const res = await api.askChatbot({
        query,
        api_key: apiKey.trim() || undefined,
        top_k: 4,
      });
      setMessages((prev) => [
        ...prev,
        {
          id: `a-${Date.now()}`,
          role: "assistant",
          text: res.answer,
          mode: res.mode,
          model: res.model,
          totalChunks: res.total_indexed_chunks,
          sources: res.sources || [],
        },
      ]);
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        {
          id: `err-${Date.now()}`,
          role: "assistant",
          text: `Error: ${err.message}`,
          mode: "error",
          sources: [],
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  const toggleSource = (msgId) => {
    setExpandedSources((prev) => ({ ...prev, [msgId]: !prev[msgId] }));
  };

  return (
    <div className="rag-widget">
      {!open ? (
        <button className="rag-fab" onClick={() => setOpen(true)}>
          <Sparkles size={18} />
          <span>AI Assistant</span>
        </button>
      ) : (
        <div className="rag-panel">
          <div className="rag-header">
            <div style={{ display: "flex", alignItems: "center", gap: 9 }}>
              <div className="rag-avatar">
                <Bot size={18} />
              </div>
              <div>
                <div style={{ fontWeight: 700, fontSize: 14 }}>CommerceFlow AI</div>
                <div style={{ fontSize: 11, color: "#cbd5e1", display: "flex", alignItems: "center", gap: 5 }}>
                  <Database size={11} />
                  {indexStatus
                    ? `${indexStatus.total_indexed_chunks} live store records synced`
                    : "Live store insights ready"}
                </div>
              </div>
            </div>
            <div style={{ display: "flex", gap: 6 }}>
              <button
                className="rag-icon-btn"
                title="Optional AI Key"
                onClick={() => setShowSettings((s) => !s)}
              >
                <Settings size={15} />
              </button>
              <button
                className="rag-icon-btn"
                title="Minimize"
                onClick={() => setOpen(false)}
              >
                <X size={16} />
              </button>
            </div>
          </div>

          {showSettings && (
            <div className="rag-settings">
              <label style={{ fontSize: 11.5, fontWeight: 600 }}>
                Optional AI API Key (leave blank for built-in store assistant):
              </label>
              <input
                className="input"
                type="password"
                placeholder="Paste API key (optional)"
                value={apiKey}
                onChange={(e) => saveApiKey(e.target.value)}
                style={{ fontSize: 12, padding: "6px 10px" }}
              />
            </div>
          )}

          <div className="rag-messages">
            {messages.map((m) => (
              <div key={m.id} className={`rag-msg ${m.role}`}>
                <div className="rag-bubble">
                  <div style={{ whiteSpace: "pre-line" }}>{m.text}</div>

                  {m.role === "assistant" && m.sources?.length > 0 && (
                    <div className="rag-sources-wrap">
                      <button
                        type="button"
                        className="rag-sources-toggle"
                        onClick={() => toggleSource(m.id)}
                      >
                        <span>
                          Matched Records ({m.sources.length})
                        </span>
                        {expandedSources[m.id] ? (
                          <ChevronUp size={13} />
                        ) : (
                          <ChevronDown size={13} />
                        )}
                      </button>
                      {expandedSources[m.id] && (
                        <div className="rag-sources-list">
                          {m.sources.map((src) => (
                            <div key={src.id} className="rag-source-item">
                              <div className="rag-source-head">
                                <span>{src.title}</span>
                                <span className="rag-score">score: {src.score}</span>
                              </div>
                              <div className="rag-source-body">{src.content}</div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </div>
            ))}
            {loading && (
              <div className="rag-msg assistant">
                <div className="rag-bubble">Retrieving database context & generating answer...</div>
              </div>
            )}
            <div ref={bottomRef} />
          </div>

          <div className="rag-prompts">
            {QUICK_PROMPTS.map((q) => (
              <button
                key={q}
                type="button"
                className="rag-chip"
                onClick={() => sendQuery(q)}
              >
                {q}
              </button>
            ))}
          </div>

          <form
            className="rag-input-row"
            onSubmit={(e) => {
              e.preventDefault();
              sendQuery();
            }}
          >
            <input
              className="input"
              style={{ flex: 1 }}
              placeholder="Ask about orders, stock, customers..."
              value={input}
              onChange={(e) => setInput(e.target.value)}
            />
            <button
              className="btn btn-primary btn-sm"
              type="submit"
              disabled={loading || !input.trim()}
            >
              <Send size={15} />
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
