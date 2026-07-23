import React, { useState, useRef, useEffect } from 'react';
import { Send, Bot, BotOff, User, Check, CheckCheck, Sparkles, Phone, Video, MoreVertical, RefreshCw, Users, DollarSign, Calendar, MapPin, CheckCircle2, AlertCircle, ArrowRight, Image as ImageIcon } from 'lucide-react';
import { ChatMessage, ExtractedLeadDetails, BotSettings, WhatsAppSession, Lead } from '../types';

interface WhatsAppSimulatorProps {
  settings: BotSettings;
  session: WhatsAppSession;
  onSendMessage: (
    userText: string,
    history: ChatMessage[],
    customerName: string,
    phoneNumber: string
  ) => Promise<{ replyText: string; extracted: ExtractedLeadDetails; lead?: Lead; aiDisabled?: boolean; notice?: string }>;
  activeLead?: Lead;
  onToggleLeadAI?: (id: string) => void;
}

const PRESET_PROMPTS = [
  'السلام عليكم، في شقة بكرة؟',
  '📷 [صورة مرفقة] بكام دي؟',
  'الشقة دي بكام لليوم؟',
  'عايز شقة في خالد بن الوليد لـ 3 أفراد في حدود 1800 جنيه',
  'ممكن أشوف صور الشقق المتاحة عندكوا في العصافرة والمندرة؟',
  'فين مكانكم وما هي المناطق المتاحة والأسعار؟',
];

export const WhatsAppSimulator: React.FC<WhatsAppSimulatorProps> = ({
  settings,
  session,
  onSendMessage,
  activeLead,
  onToggleLeadAI,
}) => {
  const [customerName, setCustomerName] = useState('أحمد العبد (عميل واتساب)');
  const [phoneNumber, setPhoneNumber] = useState('+20 122 456 7890');
  const [inputText, setInputText] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isCurrentChatAiDisabled, setIsCurrentChatAiDisabled] = useState(false);

  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'm1',
      sender: 'bot',
      text: `أهلاً بحضرتك، نورت ${settings.companyName || 'البلجيكي'} لتأجير الشقق المفروشة 🏠\nيشرفنا نخدم حضرتك.\nممكن أعرف:\n- تاريخ الدخول والخروج؟\n- كام فرد؟\n- وأنهي منطقة تفضل؟ (المندرة - العصافرة - خالد بن الوليد - المنتزه)`,
      timestamp: new Date(Date.now() - 300000).toLocaleTimeString('ar-EG', { hour: '2-digit', minute: '2-digit' }),
    },
  ]);

  const [extractedDetails, setExtractedDetails] = useState<ExtractedLeadDetails>({
    numberOfGuests: null,
    budget: null,
    startDate: null,
    duration: null,
    preferredArea: null,
    summary: null,
  });

  const chatContainerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (chatContainerRef.current) {
      chatContainerRef.current.scrollTop = chatContainerRef.current.scrollHeight;
    }
  }, [messages, isLoading]);

  const handleSend = async (textToSend?: string, imageToSend?: string) => {
    const text = textToSend || inputText;
    if ((!text.trim() && !imageToSend) || isLoading) return;

    const userMsg: ChatMessage = {
      id: 'msg_' + Date.now(),
      sender: 'customer',
      text: text || 'بكام دي؟',
      imageUrl: imageToSend,
      timestamp: new Date().toLocaleTimeString('ar-EG', { hour: '2-digit', minute: '2-digit' }),
    };

    const newMessages = [...messages, userMsg];
    setMessages(newMessages);
    if (!textToSend) setInputText('');
    setIsLoading(true);

    try {
      const response = await onSendMessage(text, messages, customerName, phoneNumber);

      if (response.aiDisabled || !response.replyText) {
        // AI is paused for this lead/chat
        const systemNoticeMsg: ChatMessage = {
          id: 'msg_notice_' + Date.now(),
          sender: 'bot',
          text: `⚠️ ${response.notice || 'الذكاء الاصطناعي موقف لهذه المحادثة. يمكنك المتابعة والرد يدوياً كموظف.'}`,
          timestamp: new Date().toLocaleTimeString('ar-EG', { hour: '2-digit', minute: '2-digit' }),
        };
        setMessages((prev) => [...prev, systemNoticeMsg]);
      } else {
        const imgsToAttach = Array.isArray(response.imagesToAttach) && response.imagesToAttach.length > 0
          ? response.imagesToAttach
          : (response.imageUrlToAttach ? [response.imageUrlToAttach] : []);

        const botReplyMsg: ChatMessage = {
          id: 'msg_bot_' + Date.now(),
          sender: 'bot',
          text: response.replyText,
          imageUrl: response.imageUrlToAttach || imgsToAttach[0],
          imagesToAttach: imgsToAttach,
          timestamp: new Date().toLocaleTimeString('ar-EG', { hour: '2-digit', minute: '2-digit' }),
          extractedInfo: response.extracted,
        };

        setMessages((prev) => [...prev, botReplyMsg]);
      }

      // Update extracted lead detail panel
      if (response.extracted) {
        setExtractedDetails((prev) => ({
          numberOfGuests: response.extracted.numberOfGuests || prev.numberOfGuests,
          budget: response.extracted.budget || prev.budget,
          startDate: response.extracted.startDate || prev.startDate,
          duration: response.extracted.duration || prev.duration,
          preferredArea: response.extracted.preferredArea || prev.preferredArea,
          summary: response.extracted.summary || prev.summary,
        }));
      }
    } catch (err) {
      console.error(err);
      setMessages((prev) => [
        ...prev,
        {
          id: 'err_' + Date.now(),
          sender: 'bot',
          text: 'عفواً، حدث خطأ مؤقت في خادم الذكاء الاصطناعي. جاري المتابعة والتأكد من البيانات.',
          timestamp: new Date().toLocaleTimeString('ar-EG', { hour: '2-digit', minute: '2-digit' }),
        },
      ]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleClearChat = () => {
    setMessages([
      {
        id: 'm1',
        sender: 'bot',
        text: `أهلاً بك مع ${settings.companyName} 🏡! تفضل بإخبارنا بالطلب (عدد الأفراد، الميزانية لليوم، والتاريخ المطلوب).`,
        timestamp: new Date().toLocaleTimeString('ar-EG', { hour: '2-digit', minute: '2-digit' }),
      },
    ]);
    setExtractedDetails({});
  };

  // Completion calculation for target real estate criteria
  const isGuestsFilled = !!extractedDetails.numberOfGuests;
  const isBudgetFilled = !!extractedDetails.budget;
  const isDateFilled = !!extractedDetails.startDate;

  const completedCount = [isGuestsFilled, isBudgetFilled, isDateFilled].filter(Boolean).length;
  const completionPercentage = Math.round((completedCount / 3) * 100);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start max-w-7xl mx-auto px-4 py-6">
      
      {/* Left Column: Phone Simulator UI (7 Cols) */}
      <div className="lg:col-span-7 flex flex-col items-center">
        
        {/* Phone Outer Frame */}
        <div className="w-full max-w-md bg-slate-900 border-4 border-slate-700/80 rounded-[32px] overflow-hidden shadow-2xl flex flex-col h-[650px] relative">
          
          {/* Phone Top Speaker/Notch */}
          <div className="bg-slate-900 py-1 flex justify-center items-center">
            <div className="w-20 h-4 bg-slate-800 rounded-full flex items-center justify-center gap-2">
              <div className="w-2 h-2 rounded-full bg-slate-700" />
              <div className="w-8 h-1.5 rounded-full bg-slate-700" />
            </div>
          </div>

          {/* WhatsApp Header */}
          <div className="bg-[#075E54] text-white p-3 flex items-center justify-between shadow">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-full bg-emerald-700 text-white flex items-center justify-center font-bold text-sm border border-emerald-400">
                <User className="w-5 h-5" />
              </div>
              <div>
                <h4 className="font-bold text-sm leading-tight flex items-center gap-1">
                  {customerName}
                </h4>
                <p className="text-[11px] text-emerald-200 dir-ltr font-mono">
                  {phoneNumber}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 text-emerald-100">
              {/* Toggle AI for this chat button */}
              <button
                onClick={() => {
                  if (activeLead && onToggleLeadAI) {
                    onToggleLeadAI(activeLead.id);
                  } else {
                    setIsCurrentChatAiDisabled(!isCurrentChatAiDisabled);
                  }
                }}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border transition-all flex items-center gap-1.5 shadow-sm ${
                  (activeLead?.aiDisabled || isCurrentChatAiDisabled)
                    ? 'bg-rose-950/90 text-rose-300 border-rose-600/70 hover:bg-rose-900'
                    : 'bg-emerald-950/90 text-emerald-300 border-emerald-600/70 hover:bg-emerald-900'
                }`}
                title="تفعيل أو إيقاف رد البوت بالذكاء الاصطناعي لهذه المحادثة"
              >
                {(activeLead?.aiDisabled || isCurrentChatAiDisabled) ? (
                  <>
                    <BotOff className="w-3.5 h-3.5 text-rose-400" />
                    <span>البوت: موقف</span>
                  </>
                ) : (
                  <>
                    <Bot className="w-3.5 h-3.5 text-emerald-400" />
                    <span>البوت: شغال</span>
                  </>
                )}
              </button>

              <button
                onClick={async () => {
                  if (session.status !== 'connected') {
                    alert('الواتساب غير متصل حالياً! انقر على زر "ربط الواتساب عبر QR" أعلا الشاشة لمسح الـ QR بهاتفك.');
                    return;
                  }
                  const text = prompt(`أدخل الرسالة المباشرة لإرسالها فوراً لرقم العميل الواتساب الحقيقي (${phoneNumber}):`);
                  if (text) {
                    const res = await fetch('/api/whatsapp/send-message', {
                      method: 'POST',
                      headers: { 'Content-Type': 'application/json' },
                      body: JSON.stringify({ phoneNumber, message: text }),
                    });
                    const data = await res.json();
                    alert(data.message || 'تم إرسال الرسالة بنجاح للواتساب!');
                  }
                }}
                className="bg-emerald-700/80 hover:bg-emerald-600 text-white text-[11px] px-2.5 py-1 rounded-lg border border-emerald-400/40 flex items-center gap-1 transition-all"
                title="إرسال رسالة واتساب حقيقية لهاتف العميل"
              >
                <Send className="w-3 h-3" /> إرسال حقيقي
              </button>
              <button onClick={handleClearChat} title="إعادة محاكاة المحادثة">
                <RefreshCw className="w-4 h-4 cursor-pointer hover:text-white" />
              </button>
            </div>
          </div>

          {/* WhatsApp Chat Body Background */}
          <div
            ref={chatContainerRef}
            className="flex-1 bg-[#0b141a] p-3 overflow-y-auto space-y-3 font-sans relative"
            style={{
              backgroundImage: 'radial-gradient(#1f2c34 1px, transparent 1px)',
              backgroundSize: '16px 16px',
            }}
          >
            
            {/* AI Disabled Alert Banner */}
            {(activeLead?.aiDisabled || isCurrentChatAiDisabled) && (
              <div className="bg-rose-950/70 border border-rose-500/50 text-rose-200 text-[11px] p-2.5 rounded-xl flex items-center gap-2 mb-2 shadow-md">
                <AlertCircle className="w-4 h-4 text-rose-400 flex-shrink-0" />
                <span>
                  <b>الذكاء الاصطناعي موقوف لهذه المحادثة:</b> لن يقدم البوت أي رد تلقائي. تستطيع كتابة ردودك يدويًا كموظف بالشركة.
                </span>
              </div>
            )}

            {/* Encryption notice banner */}
            <div className="bg-[#182229] border border-[#222d34] text-[#8696a0] text-[10px] p-2 rounded-lg text-center mx-auto max-w-xs shadow-sm">
              🔒 الرسائل مشفرة بين العميل ومساعد الذكاء الاصطناعي الخاص بالشركة.
            </div>

            {/* Messages Loop */}
            {messages.map((msg) => {
              const isUser = msg.sender === 'customer';
              return (
                <div
                  key={msg.id}
                  className={`flex ${isUser ? 'justify-end' : 'justify-start'} animate-in fade-in duration-150`}
                >
                  <div
                    className={`max-w-[82%] p-2.5 rounded-2xl text-xs sm:text-sm leading-relaxed shadow ${
                      isUser
                        ? 'bg-[#005c4b] text-white rounded-tr-none'
                        : 'bg-[#202c33] text-slate-100 rounded-tl-none border border-[#2a3942]'
                    }`}
                  >
                    {!isUser && (
                      <div className="text-[10px] font-semibold text-emerald-400 mb-1 flex items-center gap-1">
                        <Bot className="w-3 h-3" />
                        {settings.agentName} ({settings.provider === 'openrouter' ? settings.openRouterModel : 'Gemini AI'})
                      </div>
                    )}

                    {msg.imagesToAttach && msg.imagesToAttach.length > 0 ? (
                      <div className={`mb-2 grid ${msg.imagesToAttach.length > 1 ? 'grid-cols-2' : 'grid-cols-1'} gap-1.5 rounded-xl overflow-hidden border border-slate-700/60 bg-slate-900 p-1`}>
                        {msg.imagesToAttach.map((img, i) => (
                          <img
                            key={i}
                            src={img}
                            alt={`صورة الشقة ${i + 1}`}
                            className="w-full h-32 object-cover rounded-lg hover:scale-105 transition-transform duration-300 cursor-pointer"
                            onClick={() => window.open(img, '_blank')}
                          />
                        ))}
                      </div>
                    ) : msg.imageUrl ? (
                      <div className="mb-2 rounded-xl overflow-hidden border border-slate-700/60 max-h-48 w-full bg-slate-900">
                        <img
                          src={msg.imageUrl}
                          alt="صورة الشقة المرفقة"
                          className="w-full h-40 object-cover hover:scale-105 transition-transform duration-300"
                        />
                      </div>
                    ) : null}

                    <p className="whitespace-pre-wrap">{msg.text}</p>

                    <div className={`flex items-center justify-end gap-1 mt-1 text-[9px] ${isUser ? 'text-emerald-200' : 'text-slate-400'}`}>
                      <span>{msg.timestamp}</span>
                      {isUser && <CheckCheck className="w-3 h-3 text-emerald-300" />}
                    </div>
                  </div>
                </div>
              );
            })}

            {/* AI Typing State Indicator */}
            {isLoading && (
              <div className="flex justify-start">
                <div className="bg-[#202c33] text-emerald-400 p-2.5 rounded-2xl rounded-tl-none text-xs flex items-center gap-2 border border-[#2a3942]">
                  <Sparkles className="w-4 h-4 animate-spin text-amber-400" />
                  <span>يقوم الذكاء الاصطناعي بصياغة الرد واستخراج التفاصيل...</span>
                </div>
              </div>
            )}

          </div>

          {/* Phone Input Footer */}
          <div className="bg-[#202c33] p-2 flex items-center gap-2 border-t border-[#2a3942]">
            <button
              type="button"
              onClick={() => {
                const sampleImg = 'https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?auto=format&fit=crop&w=600&q=80';
                handleSend('بكام دي؟', sampleImg);
              }}
              disabled={isLoading}
              className="px-2.5 py-2 rounded-xl bg-[#2a3942] hover:bg-[#34444e] text-emerald-400 text-xs font-semibold flex items-center gap-1 transition-all flex-shrink-0"
              title="إرسال صورة شقة مع السؤال بكام دي؟"
            >
              <ImageIcon className="w-4 h-4 text-emerald-400" />
              <span className="hidden sm:inline">إرسال صورة</span>
            </button>

            <input
              type="text"
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleSend()}
              placeholder="اكتب رسالة العميل للواتساب..."
              className="flex-1 bg-[#2a3942] text-white text-xs sm:text-sm px-3 py-2.5 rounded-xl focus:outline-none focus:ring-1 focus:ring-emerald-500 placeholder-slate-400"
            />
            <button
              onClick={() => handleSend()}
              disabled={isLoading || !inputText.trim()}
              className="w-10 h-10 rounded-xl bg-[#00a884] hover:bg-[#008f70] text-white flex items-center justify-center transition-all disabled:opacity-50"
            >
              <Send className="w-4 h-4" />
            </button>
          </div>

        </div>

        {/* Quick Test Presets */}
        <div className="w-full max-w-md mt-4 space-y-2">
          <span className="text-xs text-slate-400 font-semibold block text-right">
            ⚡ تجربة رسائل سريعة كأنك عميل على الواتساب:
          </span>
          <div className="flex flex-wrap gap-2 dir-rtl">
            {PRESET_PROMPTS.map((promptText, idx) => (
              <button
                key={idx}
                onClick={() => handleSend(promptText)}
                className="bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700 text-[11px] px-2.5 py-1.5 rounded-lg text-right transition-all"
              >
                "{promptText}"
              </button>
            ))}
          </div>
        </div>

      </div>

      {/* Right Column: Real-time Extracted Lead Attributes Card (5 Cols) */}
      <div className="lg:col-span-5 space-y-4">
        
        {/* Customer Information Panel */}
        <div className="bg-slate-900 border border-slate-800 p-4 rounded-2xl text-white space-y-3">
          <div className="flex items-center justify-between pb-2 border-b border-slate-800">
            <h3 className="font-bold text-sm text-slate-100 flex items-center gap-2">
              <User className="w-4 h-4 text-emerald-400" /> هُوية العميل المقترن
            </h3>
            <span className="bg-emerald-500/10 text-emerald-400 text-[11px] px-2 py-0.5 rounded-full border border-emerald-500/20">
              جلسة نشطة
            </span>
          </div>

          <div className="grid grid-cols-2 gap-3 text-xs">
            <div>
              <label className="text-slate-400 block mb-1">اسم العميل:</label>
              <input
                type="text"
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                className="w-full bg-slate-800 border border-slate-700 rounded-lg p-2 text-white text-xs"
              />
            </div>
            <div>
              <label className="text-slate-400 block mb-1">رقم الواتساب:</label>
              <input
                type="text"
                value={phoneNumber}
                onChange={(e) => setPhoneNumber(e.target.value)}
                className="w-full bg-slate-800 border border-slate-700 rounded-lg p-2 text-white text-xs dir-ltr font-mono"
              />
            </div>
          </div>
        </div>

        {/* Live Attribute Extraction Engine */}
        <div className="bg-slate-900 border border-slate-800 p-5 rounded-2xl text-white space-y-4 shadow-xl">
          
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-amber-400" />
              <h3 className="font-bold text-base text-slate-100">
                محرك استخراج طلب الشقة الآلي
              </h3>
            </div>
            <span className="text-xs font-bold text-emerald-400 bg-emerald-950/80 px-2.5 py-1 rounded-full border border-emerald-800/60">
              اكتمال: {completionPercentage}%
            </span>
          </div>

          <p className="text-xs text-slate-400">
            يقوم البوت تلقائياً بتحليل كلام العميل واستخراج الشروط الثلاثة لحجز الشقة:
          </p>

          {/* Extracted Card Items */}
          <div className="space-y-3">
            
            {/* 1. Guests Count */}
            <div className={`p-3 rounded-xl border transition-all ${
              extractedDetails.numberOfGuests
                ? 'bg-emerald-950/40 border-emerald-500/60 text-white'
                : 'bg-slate-800/50 border-slate-700 text-slate-400'
            }`}>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 font-semibold text-xs sm:text-sm">
                  <Users className={`w-4 h-4 ${extractedDetails.numberOfGuests ? 'text-emerald-400' : 'text-slate-500'}`} />
                  <span>1. عدد الأفراد (كم شخص؟)</span>
                </div>
                {extractedDetails.numberOfGuests ? (
                  <span className="bg-emerald-500/20 text-emerald-300 text-xs px-2.5 py-0.5 rounded-full font-bold">
                    {extractedDetails.numberOfGuests}
                  </span>
                ) : (
                  <span className="text-[11px] text-amber-400 bg-amber-500/10 px-2 py-0.5 rounded">
                    بانتظار العميل...
                  </span>
                )}
              </div>
            </div>

            {/* 2. Budget */}
            <div className={`p-3 rounded-xl border transition-all ${
              extractedDetails.budget
                ? 'bg-emerald-950/40 border-emerald-500/60 text-white'
                : 'bg-slate-800/50 border-slate-700 text-slate-400'
            }`}>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 font-semibold text-xs sm:text-sm">
                  <DollarSign className={`w-4 h-4 ${extractedDetails.budget ? 'text-emerald-400' : 'text-slate-500'}`} />
                  <span>2. الميزانية اليومية (في حدود كام؟)</span>
                </div>
                {extractedDetails.budget ? (
                  <span className="bg-emerald-500/20 text-emerald-300 text-xs px-2.5 py-0.5 rounded-full font-bold">
                    {extractedDetails.budget}
                  </span>
                ) : (
                  <span className="text-[11px] text-amber-400 bg-amber-500/10 px-2 py-0.5 rounded">
                    بانتظار العميل...
                  </span>
                )}
              </div>
            </div>

            {/* 3. Date / Duration */}
            <div className={`p-3 rounded-xl border transition-all ${
              extractedDetails.startDate
                ? 'bg-emerald-950/40 border-emerald-500/60 text-white'
                : 'bg-slate-800/50 border-slate-700 text-slate-400'
            }`}>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 font-semibold text-xs sm:text-sm">
                  <Calendar className={`w-4 h-4 ${extractedDetails.startDate ? 'text-emerald-400' : 'text-slate-500'}`} />
                  <span>3. التاريخ المطلوب (عايزها إمتى؟)</span>
                </div>
                {extractedDetails.startDate ? (
                  <span className="bg-emerald-500/20 text-emerald-300 text-xs px-2.5 py-0.5 rounded-full font-bold">
                    {extractedDetails.startDate}
                  </span>
                ) : (
                  <span className="text-[11px] text-amber-400 bg-amber-500/10 px-2 py-0.5 rounded">
                    بانتظار العميل...
                  </span>
                )}
              </div>
            </div>

            {/* Optional Area */}
            {extractedDetails.preferredArea && (
              <div className="p-3 bg-slate-800/80 rounded-xl border border-slate-700 text-xs flex justify-between items-center text-slate-300">
                <span className="flex items-center gap-1.5 font-medium">
                  <MapPin className="w-3.5 h-3.5 text-amber-400" /> المنطقة المفضلة:
                </span>
                <span className="font-bold text-white">{extractedDetails.preferredArea}</span>
              </div>
            )}

          </div>

          {/* Qualification Banner */}
          {completionPercentage === 100 ? (
            <div className="bg-emerald-600/20 border border-emerald-500/40 p-3 rounded-xl text-xs text-emerald-300 flex items-center gap-2">
              <CheckCircle2 className="w-5 h-5 text-emerald-400 flex-shrink-0" />
              <div>
                <b>اكتملت شروط الطلب بنجاح!</b> تم تسجيل ليد العميل في قاعدة البيانات وجاهز لتحويله لمسؤول المبيعات لإرسال صور الشقق 🏡.
              </div>
            </div>
          ) : (
            <div className="bg-slate-800/60 border border-slate-700/60 p-3 rounded-xl text-xs text-slate-400 flex items-center gap-2">
              <AlertCircle className="w-4 h-4 text-amber-400 flex-shrink-0" />
              <span>
                سيسأل البوت العميل تلقائياً في الرسالة القادمة عن البيانات المتبقية لحين الاكتفاء.
              </span>
            </div>
          )}

        </div>

      </div>

    </div>
  );
};
