import { motion } from "framer-motion";
import { Message } from "../types";
import { useI18n } from "../i18n/I18nContext";
import { formatTime } from "../lib/format";

// WhatsApp-inspired bubble; new messages spring up from the bottom (spec: #7).
export default function ChatBubble({ message, mine }: { message: Message; mine: boolean }) {
  const { lang } = useI18n();
  return (
    <motion.div
      initial={{ opacity: 0, y: 18, scale: 0.96 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ type: "spring", stiffness: 420, damping: 26 }}
      className={`flex ${mine ? "justify-end" : "justify-start"}`}
    >
      <div
        className={`max-w-[78%] px-3.5 py-2 text-sm shadow-sm relative ${
          mine
            ? "bg-cedar text-limestone rounded-2xl rounded-br-md"
            : "bg-white text-charcoal rounded-2xl rounded-bl-md"
        }`}
      >
        <p className="whitespace-pre-wrap break-words">{message.content}</p>
        <span
          className={`flex items-center gap-1 justify-end text-[10px] mt-0.5 ${
            mine ? "text-limestone/60" : "text-charcoal/40"
          }`}
        >
          {formatTime(message.created_at, lang)}
          {mine && (
            // Read receipt: double check turns saffron when read
            <svg viewBox="0 0 18 12" className={`w-3.5 h-3.5 ${message.read_at ? "text-saffron" : ""}`} fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
              <path d="m1 6.5 3 3L9.5 4" />
              <path d="m7.5 6.5 3 3L16 4" />
            </svg>
          )}
        </span>
      </div>
    </motion.div>
  );
}
