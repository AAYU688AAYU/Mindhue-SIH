import React, { useState, useRef, useEffect } from 'react';
import { Bot, Send, User, Lightbulb, Sparkles, RotateCcw } from 'lucide-react';

const QUICK_PROMPTS = [
  { label: 'Explain ICDR 4-2-1 Rule', query: 'What is the ICDR 4-2-1 rule for diagnosing Severe NPDR?' },
  { label: 'CSME Macular Edema Criteria', query: 'What are the diagnostic criteria for Clinically Significant Macular Edema (CSME)?' },
  { label: 'Recall Interval for Mild vs Mod NPDR', query: 'What are the recommended screening recall intervals for Grade 1 Mild NPDR vs Grade 2 Moderate NPDR?' },
  { label: 'Guidance for Blurry / Dark Fundus', query: 'How should a health worker handle a small pupil or blurry fundus capture at a rural PHC?' },
  { label: 'Hindi Patient Diet Advice', query: 'कृपया डायबिटिक रेटिनोपैथी मरीज के लिए सरल हिंदी में आहार और देखभाल संबंधी सलाह दें।' }
];

function getClinicalReply(query) {
  const q = query.toLowerCase();
  if (q.includes('4-2-1') || q.includes('severe npdr')) {
    return `The **ICDR 4-2-1 Rule** defines **Severe Non-Proliferative Diabetic Retinopathy (Grade 3)**.\n\nDiagnosed when **ANY ONE** criterion is present:\n1. **4**: Intraretinal hemorrhages (>20/quadrant) in all **4 quadrants**.\n2. **2**: Venous beading in **2+ quadrants**.\n3. **1**: Prominent IRMA in **1+ quadrant**.\n\n**Clinical Action**: Urgent vitreoretinal consultation within 30 days.`;
  }
  if (q.includes('csme') || q.includes('macular edema')) {
    return `**Clinically Significant Macular Edema (CSME)** (ETDRS standard):\n1. Retinal thickening within **500 µm** of the foveal center.\n2. Hard exudates within **500 µm** of the foveal center with adjacent thickening.\n3. Thickening **>= 1 disc area** within 1 disc diameter of the foveal center.\n\n**Recommendation**: Referral for OCT and anti-VEGF therapy.`;
  }
  if (q.includes('recall') || q.includes('interval') || q.includes('mild')) {
    return `**WHO & AIIMS Screening Recall Intervals**:\n- **Grade 0 (Normal)**: 12 months\n- **Grade 1 (Mild NPDR)**: 6 months\n- **Grade 2 (Moderate NPDR)**: 3 months + OCT\n- **Grade 3 (Severe NPDR)**: Urgent within 1 month\n- **Grade 4 (PDR)**: Emergency within 48-72 hours`;
  }
  if (q.includes('blurry') || q.includes('dark') || q.includes('pupil') || q.includes('iqa')) {
    return `**Rural PHC Operator Protocol**:\n1. **Defocus Blur**: Ask patient to blink twice and re-adjust diopter focus.\n2. **Small Pupil**: Dim room lights for 3-5 minutes or use 0.5% Tropicamide if authorized.\n3. **Glare**: Shift fixation target ~5° off-axis.`;
  }
  if (q.includes('hindi') || q.includes('हिंदी') || q.includes('आहार')) {
    return `**डायबिटिक रेटिनोपैथी मरीज के लिए सरल हिंदी परामर्श**:\n1. HbA1c स्तर 7.0% से नीचे रखें।\n2. रक्तचाप 130/80 mmHg के करीब रखें।\n3. साल में कम से कम एक बार रेटिना की जांच कराएं।\n4. हरी पत्तेदार सब्जियां खाएं और मीठा व तला-भुना कम करें।\n5. अचानक धुंधलापन या काले धब्बे दिखने पर 48 घंटे के भीतर नेत्र विशेषज्ञ से मिलें।`;
  }
  return 'Based on WHO Global Eye Health standards, MindHue flags microaneurysms, hard exudates, and 4-quadrant hemorrhages to support clinical triage. Ask about ICDR grades, CSME criteria, or operator tips for detailed guidance.';
}

export default function Assistant() {
  const messageSeqRef = useRef(1);
  const messagesEndRef = useRef(null);
  const [messages, setMessages] = useState([
    {
      id: 1,
      sender: 'ai',
      text: 'Hello! I am MindHue Clinical AI Assistant, calibrated on WHO Global Eye Health & ICDR guidelines. How can I assist you today?'
    }
  ]);
  const [inputText, setInputText] = useState('');
  const [isTyping, setIsTyping] = useState(false);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isTyping]);

  const handleSend = (textToSend = inputText) => {
    if (!textToSend.trim()) return;
    messageSeqRef.current += 1;
    setMessages(prev => [...prev, { id: messageSeqRef.current, sender: 'user', text: textToSend }]);
    setInputText('');
    setIsTyping(true);

    setTimeout(() => {
      messageSeqRef.current += 1;
      setMessages(prev => [...prev, { id: messageSeqRef.current, sender: 'ai', text: getClinicalReply(textToSend) }]);
      setIsTyping(false);
    }, 500);
  };

  const clearChat = () => {
    messageSeqRef.current = 1;
    setMessages([{ id: 1, sender: 'ai', text: 'Chat history cleared. How can I assist your clinical ophthalmology practice today?' }]);
  };

  return (
    <div className="space-y-5 max-w-4xl mx-auto pb-8">
      <div className="bg-white/95 backdrop-blur-xl p-5 rounded-3xl border border-slate-200/90 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-[#005eb8] to-[#003087] text-white flex items-center justify-center shadow-md">
            <Bot className="w-6 h-6" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-xl font-black text-slate-900 tracking-tight">MindHue Clinical AI Co-Pilot</h2>
              <span className="text-[10px] font-black uppercase tracking-wider px-2 py-0.5 rounded-full bg-blue-50 text-[#005eb8] border border-blue-200">
                WHO-GDRIS Protocol
              </span>
            </div>
            <p className="text-xs text-slate-500 font-medium">
              Evidence-based assistant for ICDR 0-4 staging, CSME guidelines, operator tips, and bilingual patient advice.
            </p>
          </div>
        </div>

        <button
          onClick={clearChat}
          className="flex items-center gap-1.5 text-xs text-slate-500 hover:text-slate-800 bg-slate-50 hover:bg-slate-100 px-3 py-1.5 rounded-xl border border-slate-200 transition-colors cursor-pointer self-start md:self-center font-bold"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span>Clear Chat</span>
        </button>
      </div>

      <div className="space-y-2">
        <span className="text-[11px] font-black uppercase tracking-wider text-slate-400 flex items-center gap-1 px-1">
          <Sparkles className="w-3.5 h-3.5 text-amber-500" />
          Frequently Consulted Protocols:
        </span>
        <div className="flex flex-wrap gap-2">
          {QUICK_PROMPTS.map((p, i) => (
            <button
              key={i}
              onClick={() => handleSend(p.query)}
              className="flex items-center gap-1.5 bg-white/90 hover:bg-blue-50 text-slate-700 hover:text-[#005eb8] text-xs font-bold px-3 py-2 rounded-2xl border border-slate-200 hover:border-blue-300 transition-all cursor-pointer shadow-xs"
            >
              <Lightbulb className="w-3.5 h-3.5 text-amber-500 shrink-0" />
              <span>{p.label}</span>
            </button>
          ))}
        </div>
      </div>

      <div className="bg-white/95 backdrop-blur-xl rounded-3xl border border-slate-200/90 shadow-sm flex flex-col h-[540px] overflow-hidden">
        <div className="flex-1 p-6 overflow-y-auto space-y-4">
          {messages.map((m) => (
            <div key={m.id} className={`flex items-start gap-3 ${m.sender === 'user' ? 'justify-end' : 'justify-start'}`}>
              {m.sender === 'ai' && (
                <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-[#005eb8] to-[#003087] text-white flex items-center justify-center shrink-0 shadow-sm mt-0.5">
                  <Bot className="w-4 h-4" />
                </div>
              )}
              <div className={`p-4 rounded-3xl text-xs leading-relaxed max-w-[82%] whitespace-pre-line shadow-xs ${
                m.sender === 'user'
                  ? 'bg-gradient-to-r from-[#005eb8] to-[#004fa3] text-white rounded-tr-none font-medium'
                  : 'bg-slate-50/90 text-slate-800 border border-slate-200/90 rounded-tl-none font-normal'
              }`}>
                {m.text}
              </div>
              {m.sender === 'user' && (
                <div className="w-8 h-8 rounded-xl bg-slate-200 text-slate-700 flex items-center justify-center shrink-0 mt-0.5 font-black text-xs">
                  <User className="w-4 h-4" />
                </div>
              )}
            </div>
          ))}

          {isTyping && (
            <div className="flex items-center gap-2 text-xs text-slate-400 pl-11">
              <span className="w-2 h-2 rounded-full bg-[#005eb8] animate-bounce"></span>
              <span className="w-2 h-2 rounded-full bg-[#005eb8] animate-bounce [animation-delay:0.2s]"></span>
              <span className="w-2 h-2 rounded-full bg-[#005eb8] animate-bounce [animation-delay:0.4s]"></span>
              <span className="text-[11px] text-slate-500 font-semibold ml-1">Consulting clinical guidelines...</span>
            </div>
          )}
          <div ref={messagesEndRef} />
        </div>

        <div className="p-3.5 border-t border-slate-100 bg-slate-50/70 flex items-center gap-2">
          <input
            type="text"
            placeholder="Ask a clinical question (e.g. ICDR 4-2-1 criteria, CSME macular edema, recall schedule)..."
            value={inputText}
            onChange={(e) => setInputText(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleSend()}
            className="flex-1 bg-white text-xs text-slate-900 px-4 py-3 rounded-2xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-[#005eb8]/20 focus:border-[#005eb8] font-medium"
          />
          <button
            onClick={() => handleSend()}
            disabled={!inputText.trim()}
            className="p-3 rounded-2xl bg-[#005eb8] hover:bg-[#003087] text-white transition-all cursor-pointer disabled:opacity-40 shadow-md"
          >
            <Send className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
}

