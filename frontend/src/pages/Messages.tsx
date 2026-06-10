import { useEffect, useRef, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { useI18n } from "../i18n/I18nContext";
import { useAuth } from "../hooks/useAuth";
import { api } from "../lib/api";
import { Conversation, Message } from "../types";
import ChatBubble from "../components/ChatBubble";
import { timeAgo, formatDate } from "../lib/format";

export default function Messages() {
  const { conversationId } = useParams();
  const { t, lang } = useI18n();
  const { user, loading } = useAuth();
  const navigate = useNavigate();
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [messages, setMessages] = useState<Message[]>([]);
  const [draft, setDraft] = useState("");
  const bottomRef = useRef<HTMLDivElement>(null);
  const active = conversations.find((c) => c.id === Number(conversationId));

  useEffect(() => {
    if (!loading && !user) navigate("/login");
  }, [loading, user, navigate]);

  useEffect(() => {
    if (!user) return;
    api.get<Conversation[]>("/conversations").then(setConversations).catch(() => {});
  }, [user]);

  // Load + poll the open thread (lightweight stand-in for websockets)
  useEffect(() => {
    if (!conversationId || !user) return;
    let alive = true;
    const load = () =>
      api
        .get<Message[]>(`/messages/${conversationId}`)
        .then((m) => alive && setMessages(m))
        .catch(() => {});
    load();
    const iv = setInterval(load, 4000);
    return () => {
      alive = false;
      clearInterval(iv);
    };
  }, [conversationId, user]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages.length]);

  const send = async (content: string) => {
    if (!content.trim() || !conversationId) return;
    const msg = await api.post<Message>("/messages", {
      conversation_id: Number(conversationId),
      content: content.trim(),
    });
    setMessages((m) => [...m, msg]);
    setDraft("");
  };

  if (!user) return null;

  return (
    <div className="max-w-5xl mx-auto md:px-6 md:py-6 h-[calc(100vh-8.5rem)] md:h-[calc(100vh-9rem)]">
      <div className="grid md:grid-cols-[320px_1fr] h-full bg-white md:rounded-2xl md:shadow-card overflow-hidden">
        {/* Conversation list */}
        <aside
          className={`border-e border-charcoal/8 overflow-y-auto ${
            conversationId ? "hidden md:block" : ""
          }`}
        >
          <div className="p-4 border-b border-charcoal/8">
            <h1 className="font-display font-bold text-xl text-cedar">{t("messages_title")}</h1>
          </div>
          {conversations.length === 0 ? (
            <p className="p-6 text-sm text-charcoal/55 text-center">{t("no_conversations")}</p>
          ) : (
            conversations.map((c) => (
              <button
                key={c.id}
                onClick={() => navigate(`/messages/${c.id}`)}
                className={`w-full text-start p-4 flex gap-3 hover:bg-mist/60 transition-colors border-b border-charcoal/5 ${
                  c.id === Number(conversationId) ? "bg-mist/80" : ""
                }`}
              >
                <img src={c.other_user.profile_pic} alt="" className="w-11 h-11 rounded-full" />
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-sm truncate">{c.other_user.name}</span>
                    {c.last_message && (
                      <span className="text-[10px] text-charcoal/40 shrink-0">
                        {timeAgo(c.last_message.created_at, lang)}
                      </span>
                    )}
                  </div>
                  <div className="text-[11px] text-cedar/80 truncate">
                    🛣 {c.ride_summary.from_location} → {c.ride_summary.to_location} ·{" "}
                    {formatDate(c.ride_summary.departure_time, lang)}
                  </div>
                  {c.last_message && (
                    <div className="text-xs text-charcoal/55 truncate mt-0.5">
                      {c.last_message.sender_id === user.id ? "You: " : ""}
                      {c.last_message.content}
                    </div>
                  )}
                </div>
                {c.unread_count > 0 && (
                  <span className="self-center bg-saffron text-charcoal text-[10px] font-bold rounded-full min-w-5 h-5 px-1 flex items-center justify-center">
                    {c.unread_count}
                  </span>
                )}
              </button>
            ))
          )}
        </aside>

        {/* Thread */}
        <section className={`flex flex-col ${conversationId ? "" : "hidden md:flex"}`}>
          {active ? (
            <>
              <header className="flex items-center gap-3 p-3.5 border-b border-charcoal/8 bg-white">
                <button
                  onClick={() => navigate("/messages")}
                  className="md:hidden text-charcoal/60 px-1"
                >
                  ←
                </button>
                <img src={active.other_user.profile_pic} alt="" className="w-10 h-10 rounded-full" />
                <div>
                  <div className="font-semibold text-sm">{active.other_user.name}</div>
                  <div className="text-[11px] text-cedar">
                    {active.ride_summary.from_location} → {active.ride_summary.to_location}
                  </div>
                </div>
              </header>

              {/* WhatsApp-style backdrop */}
              <div
                className="flex-1 overflow-y-auto p-4 space-y-2"
                style={{
                  background:
                    "linear-gradient(rgba(245,240,232,0.93), rgba(245,240,232,0.93)), radial-gradient(circle at 20% 30%, #1A4731 1.5px, transparent 1.5px), radial-gradient(circle at 70% 60%, #F0A500 1.5px, transparent 1.5px)",
                  backgroundSize: "auto, 46px 46px, 38px 38px",
                }}
              >
                {messages.map((m) => (
                  <ChatBubble key={m.id} message={m} mine={m.sender_id === user.id} />
                ))}
                <div ref={bottomRef} />
              </div>

              {/* Quick templates */}
              <div className="flex gap-2 px-3 pt-2 overflow-x-auto no-scrollbar">
                {[t("quick_on_way"), t("quick_late"), t("quick_at_pickup")].map((q) => (
                  <button
                    key={q}
                    onClick={() => send(q)}
                    className="shrink-0 text-xs bg-mist hover:bg-cedar/10 rounded-full px-3 py-1.5 transition-colors"
                  >
                    {q}
                  </button>
                ))}
              </div>

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  send(draft);
                }}
                className="flex gap-2 p-3"
              >
                <input
                  value={draft}
                  onChange={(e) => setDraft(e.target.value)}
                  placeholder={t("type_message")}
                  className="flex-1 bg-mist rounded-full px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-cedar/30"
                />
                <button
                  disabled={!draft.trim()}
                  className="bg-cedar text-limestone rounded-full w-11 h-11 flex items-center justify-center disabled:opacity-40"
                  aria-label="Send"
                >
                  <svg viewBox="0 0 24 24" className="w-5 h-5 rtl:-scale-x-100" fill="currentColor">
                    <path d="M3 11.5 21 3l-7 18-2.8-7.2L3 11.5Z" />
                  </svg>
                </button>
              </form>
            </>
          ) : (
            <div className="flex-1 flex items-center justify-center text-charcoal/40 text-sm flex-col gap-2">
              <span className="text-4xl">💬</span>
              {t("no_conversations")}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
