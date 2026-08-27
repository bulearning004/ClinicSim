import React, { useState, useRef, useEffect } from 'react';
import { Send, User, Bot, Loader2, Sparkles, MessageSquare } from 'lucide-react';
import { ConversationMessage } from '../types.js';

interface ChatPanelProps {
  messages: ConversationMessage[];
  isLoading: boolean;
  onSendMessage: (question: string) => void;
  questionCount: number;
  maxQuestions: number;
  onFinishCase: () => void;
}

const QUICK_PROMPT_SUGGESTIONS = [
  'เริ่มมีอาการมาตั้งแต่เมื่อไหร่ ค่อยๆ เป็นหรือเป็นฉับพลัน?',
  'มีไข้หรือหนาวสั่นไหม วัดอุณหภูมิได้เท่าไหร่?',
  'ปวดหรือเจ็บบริเวณไหน มีอาการปวดร้าวไปที่อื่นไหม?',
  'มีอาการไอ เจ็บคอ มีน้ำมูก หรือหอบเหนื่อยไหม?',
  'มีคลื่นไส้ อาเจียน ท้องเสีย หรือเบื่ออาหารไหม?',
  'มีโรคประจำตัว ยาที่ทานประจำ หรือประวัติแพ้ยาไหม?',
];

export const ChatPanel: React.FC<ChatPanelProps> = ({
  messages,
  isLoading,
  onSendMessage,
  questionCount,
  maxQuestions,
  onFinishCase,
}) => {
  const [input, setInput] = useState('');
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const isLimitReached = questionCount >= maxQuestions;

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, isLoading]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || isLoading || isLimitReached) return;
    onSendMessage(input.trim());
    setInput('');
  };

  const handleQuickPromptClick = (prompt: string) => {
    if (isLoading || isLimitReached) return;
    setInput(prompt);
    inputRef.current?.focus();
  };

  return (
    <section className="flex-1 flex flex-col bg-slate-100 p-3 sm:p-6 space-y-3 sm:space-y-4 overflow-hidden min-h-0">
      {/* Main Chat Card */}
      <div className="flex-1 bg-white rounded-2xl shadow-xs border border-slate-200 flex flex-col overflow-hidden">
        {/* Chat Header */}
        <div className="px-4 sm:px-6 py-3.5 border-b border-slate-100 flex justify-between items-center bg-white shrink-0">
          <div className="flex items-center space-x-2">
            <MessageSquare className="w-4 h-4 text-blue-600" />
            <span className="text-sm font-semibold text-slate-800">
              Interview & History Taking
            </span>
          </div>
          <div className="flex items-center space-x-3">
            <span className="text-xs text-slate-400 hidden sm:inline">
              คำถามที่ {questionCount} จาก {maxQuestions}
            </span>
            <span className="bg-emerald-50 text-emerald-700 border border-emerald-200 px-2 py-0.5 rounded-full text-[10px] font-bold tracking-wide flex items-center gap-1">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
              ACTIVE SESSION
            </span>
          </div>
        </div>

        {/* Message Stream */}
        <div className="flex-1 p-4 sm:p-6 space-y-4 sm:space-y-5 overflow-y-auto min-h-0 bg-slate-50/40">
          {messages.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center p-6 text-slate-400 space-y-3">
              <div className="w-12 h-12 rounded-full bg-blue-50 text-blue-600 flex items-center justify-center">
                <Bot className="w-6 h-6" />
              </div>
              <div>
                <p className="text-sm font-medium text-slate-700">
                  ผู้ป่วยจำลองพร้อมรับการซักประวัติ
                </p>
                <p className="text-xs text-slate-500 mt-1 max-w-sm">
                  พิมพ์คำถามเพื่อเริ่มการสัมภาษณ์ ซักประวัติอาการสำคัญ อาการร่วม ประวัติเสี่ยง หรือเลือกคำถามแนะนำด้านล่าง
                </p>
              </div>
            </div>
          ) : (
            messages.map((msg) => (
              <div
                key={msg.id}
                className={`flex items-start space-x-2.5 sm:space-x-3 ${
                  msg.role === 'learner' ? 'flex-row-reverse space-x-reverse' : ''
                }`}
              >
                {/* Avatar Icon */}
                <div
                  className={`w-7 h-7 sm:w-8 sm:h-8 rounded-full flex items-center justify-center shrink-0 text-xs font-semibold ${
                    msg.role === 'learner'
                      ? 'bg-blue-600 text-white'
                      : 'bg-slate-200 text-slate-700'
                  }`}
                >
                  {msg.role === 'learner' ? (
                    <User className="w-4 h-4" />
                  ) : (
                    <Bot className="w-4 h-4" />
                  )}
                </div>

                {/* Message Bubble */}
                <div
                  className={`p-3 sm:p-4 rounded-2xl max-w-[85%] sm:max-w-[78%] text-xs sm:text-sm leading-relaxed ${
                    msg.role === 'learner'
                      ? 'bg-blue-50 rounded-tr-none border border-blue-100 text-slate-800'
                      : 'bg-white rounded-tl-none border border-slate-200/80 shadow-xs text-slate-800'
                  }`}
                >
                  <div className="flex items-center justify-between mb-1 text-[10px] text-slate-400">
                    <span className="font-semibold">
                      {msg.role === 'learner' ? 'คุณ (Learner)' : 'ผู้ป่วย (Patient)'}
                    </span>
                    <span className="font-mono text-[9px] ml-3">{msg.timestamp}</span>
                  </div>
                  <p className={msg.role === 'patient' ? 'text-slate-800' : 'text-slate-900'}>
                    {msg.content}
                  </p>
                </div>
              </div>
            ))
          )}

          {/* Typing Indicator */}
          {isLoading && (
            <div className="flex items-start space-x-3">
              <div className="w-8 h-8 rounded-full bg-slate-200 text-slate-600 flex items-center justify-center shrink-0">
                <Bot className="w-4 h-4" />
              </div>
              <div className="bg-white border border-slate-200 p-3.5 rounded-2xl rounded-tl-none shadow-xs flex items-center space-x-2 text-xs text-slate-500">
                <Loader2 className="w-3.5 h-3.5 animate-spin text-blue-600" />
                <span>ผู้ป่วยกำลังตอบคำถาม...</span>
              </div>
            </div>
          )}

          <div ref={messagesEndRef} />
        </div>

        {/* Quick Question Prompts (Helpful chips) */}
        {!isLimitReached && (
          <div className="px-3 sm:px-5 py-2 bg-slate-50 border-t border-slate-100 flex items-center gap-1.5 overflow-x-auto text-xs shrink-0 no-scrollbar">
            <span className="text-[11px] text-slate-400 font-medium shrink-0 flex items-center gap-1">
              <Sparkles className="w-3 h-3 text-amber-500" />
              แนวทางคำถาม:
            </span>
            {QUICK_PROMPT_SUGGESTIONS.map((suggestion, index) => (
              <button
                key={index}
                type="button"
                onClick={() => handleQuickPromptClick(suggestion)}
                className="shrink-0 bg-white hover:bg-blue-50 border border-slate-200 hover:border-blue-200 text-slate-600 hover:text-blue-700 px-2.5 py-1 rounded-full text-[11px] transition-colors cursor-pointer"
              >
                {suggestion.slice(0, 24)}...
              </button>
            ))}
          </div>
        )}

        {/* Input Bar */}
        <div className="p-3 sm:p-4 border-t border-slate-100 bg-white shrink-0">
          {isLimitReached ? (
            <div className="bg-amber-50 border border-amber-200 rounded-xl p-3 flex flex-col sm:flex-row items-center justify-between gap-2 text-amber-800 text-xs">
              <span>คุณซักถามครบตามจำนวนโควตา 30 คำถามแล้ว กรุณากดสรุปผลการวินิจฉัย</span>
              <button
                type="button"
                onClick={onFinishCase}
                className="bg-amber-600 hover:bg-amber-700 text-white px-4 py-1.5 rounded-lg font-medium text-xs cursor-pointer"
              >
                สรุปผลการวินิจฉัย
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="flex items-center space-x-2">
              <input
                ref={inputRef}
                id="chat-question-input"
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                maxLength={500}
                placeholder="พิมพ์คำถามเพื่อซักประวัติผู้ป่วย (เช่น ลักษณะอาการ, ระยะเวลา, ประวัติเดิม)..."
                className="flex-1 bg-slate-50 border border-slate-200 hover:border-slate-300 focus:border-blue-500 rounded-xl px-4 py-2.5 text-xs sm:text-sm text-slate-800 placeholder-slate-400 focus:ring-2 focus:ring-blue-100 outline-none transition"
                disabled={isLoading}
              />
              <button
                id="chat-send-btn"
                type="submit"
                disabled={!input.trim() || isLoading}
                className="bg-slate-900 hover:bg-blue-600 disabled:bg-slate-300 text-white px-4 py-2.5 rounded-xl text-xs sm:text-sm font-medium transition flex items-center space-x-1.5 shrink-0 cursor-pointer disabled:cursor-not-allowed"
              >
                <span>ถาม</span>
                <Send className="w-3.5 h-3.5" />
              </button>
            </form>
          )}

          <div className="flex justify-between items-center mt-1.5 px-1 text-[10px] text-slate-400">
            <span>กด Enter เพื่อส่งคำถาม (สูงสุด 500 ตัวอักษร)</span>
            <span>{input.length}/500</span>
          </div>
        </div>
      </div>
    </section>
  );
};
