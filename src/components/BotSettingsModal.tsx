import React from 'react';
import { Settings, Sparkles, Key, Bot, Building, Sliders, ToggleLeft, ToggleRight, Info, ShieldCheck } from 'lucide-react';
import { BotSettings, AIProvider } from '../types';

interface BotSettingsModalProps {
  settings: BotSettings;
  isOpen: boolean;
  onClose: () => void;
  onSave: (newSettings: BotSettings) => void;
}

const OPENROUTER_MODELS = [
  { id: 'openai/gpt-4o-mini', name: 'GPT-4o Mini (سريع وممتاز)' },
  { id: 'deepseek/deepseek-r1', name: 'DeepSeek R1 (تفكير واستنتاج قوي)' },
  { id: 'google/gemini-2.0-flash-001', name: 'Gemini 2.0 Flash (عالي الدقة)' },
  { id: 'meta-llama/llama-3.3-70b-instruct', name: 'Llama 3.3 70B (مفتوح المصدر ممتاز)' },
  { id: 'anthropic/claude-3.5-haiku', name: 'Claude 3.5 Haiku (ردود طبيعية وسريعة)' },
];

export const BotSettingsModal: React.FC<BotSettingsModalProps> = ({
  settings,
  isOpen,
  onClose,
  onSave,
}) => {
  const [formData, setFormData] = React.useState<BotSettings>(settings);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSave(formData);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-slate-900 border border-slate-800 rounded-2xl max-w-2xl w-full p-6 text-white shadow-2xl relative my-8 animate-in fade-in zoom-in-95 duration-200">
        
        {/* Modal Header */}
        <div className="flex items-center justify-between pb-4 border-b border-slate-800">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-500/20 text-amber-400 flex items-center justify-center">
              <Settings className="w-6 h-6" />
            </div>
            <div>
              <h3 className="font-bold text-lg text-slate-100">إعدادات محرك الذكاء الاصطناعي للبوت</h3>
              <p className="text-xs text-slate-400">ربط موديلات OpenRouter أو Gemini وضبط خصائص ردود الواتساب</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-white text-lg font-bold p-1 rounded-lg hover:bg-slate-800"
          >
            ✕
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6 pt-4">
          
          {/* AI Provider Switch */}
          <div className="space-y-2">
            <label className="block text-sm font-semibold text-slate-200 flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-amber-400" />
              مزود خدمات الذكاء الاصطناعي (AI Provider):
            </label>
            <div className="grid grid-cols-2 gap-3">
              
              {/* Gemini Choice */}
              <button
                type="button"
                onClick={() => setFormData({ ...formData, provider: 'gemini' })}
                className={`p-4 rounded-xl border text-right transition-all flex flex-col justify-between ${
                  formData.provider === 'gemini'
                    ? 'bg-emerald-950/50 border-emerald-500 text-white shadow-md'
                    : 'bg-slate-800/60 border-slate-700 text-slate-400 hover:bg-slate-800'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="font-bold text-base text-emerald-400">Google Gemini</span>
                  {formData.provider === 'gemini' && <span className="text-xs bg-emerald-500/20 text-emerald-300 px-2 py-0.5 rounded-full font-bold">مُفعل</span>}
                </div>
                <p className="text-xs text-slate-300 mt-2">
                  يستخدم نموذج Gemini 3.6 Flash المجاني والسريع عبر الخادم تلقائياً.
                </p>
              </button>

              {/* OpenRouter Choice */}
              <button
                type="button"
                onClick={() => setFormData({ ...formData, provider: 'openrouter' })}
                className={`p-4 rounded-xl border text-right transition-all flex flex-col justify-between ${
                  formData.provider === 'openrouter'
                    ? 'bg-amber-950/50 border-amber-500 text-white shadow-md'
                    : 'bg-slate-800/60 border-slate-700 text-slate-400 hover:bg-slate-800'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="font-bold text-base text-amber-400">OpenRouter AI</span>
                  {formData.provider === 'openrouter' && <span className="text-xs bg-amber-500/20 text-amber-300 px-2 py-0.5 rounded-full font-bold">مُفعل</span>}
                </div>
                <p className="text-xs text-slate-300 mt-2">
                  يدعم GPT-4o Mini, DeepSeek R1, Llama 3.3 عبر مفتاح OpenRouter API الخاص بك.
                </p>
              </button>

            </div>
          </div>

          {/* OpenRouter Configuration Panel */}
          {formData.provider === 'openrouter' && (
            <div className="bg-amber-950/20 border border-amber-500/30 p-4 rounded-xl space-y-4">
              <div className="flex items-center gap-2 text-amber-300 font-semibold text-sm">
                <Key className="w-4 h-4" /> إعدادات OpenRouter API Key والنموذج:
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">
                  OpenRouter API Key:
                </label>
                <input
                  type="password"
                  value={formData.openRouterApiKey}
                  onChange={(e) => setFormData({ ...formData, openRouterApiKey: e.target.value })}
                  placeholder="sk-or-v1-xxxxxxxxxxxxxxxx..."
                  className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white font-mono focus:outline-none focus:border-amber-500 dir-ltr"
                />
                <p className="text-[11px] text-slate-400 mt-1 flex items-center gap-1">
                  <Info className="w-3 h-3 text-amber-400" />
                  إذا تُرك فارغاً، سيُستخدم المفتاح المحدد في البيئة الخادمة تلقائياً.
                </p>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">
                  اختر موديل OpenRouter المطلوب:
                </label>
                <select
                  value={formData.openRouterModel}
                  onChange={(e) => setFormData({ ...formData, openRouterModel: e.target.value })}
                  className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-amber-500"
                >
                  {OPENROUTER_MODELS.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.name} ({m.id})
                    </option>
                  ))}
                </select>
              </div>
            </div>
          )}

          {/* Gemini API Status Panel */}
          {formData.provider === 'gemini' && (
            <div className="bg-emerald-950/20 border border-emerald-500/30 p-3 rounded-xl flex items-center gap-3 text-xs text-emerald-300">
              <ShieldCheck className="w-5 h-5 text-emerald-400 flex-shrink-0" />
              <div>
                <b>Gemini AI جاهز للعمل!</b> يتم توجيه طلبات استخراج عدد الأفراد والميزانية والتاريخ عبر خادم Gemini المعزول تلقائياً.
              </div>
            </div>
          )}

          {/* Real Estate Bot Details */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1 flex items-center gap-1">
                <Building className="w-3.5 h-3.5 text-emerald-400" /> اسم المكتب / الشركة العقارية:
              </label>
              <input
                type="text"
                value={formData.companyName}
                onChange={(e) => setFormData({ ...formData, companyName: e.target.value })}
                placeholder="مثلاً: الصفوة للعقارات والشقق الفندقية"
                className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-emerald-500"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1 flex items-center gap-1">
                <Bot className="w-3.5 h-3.5 text-emerald-400" /> اسم المساعد الآلي للواتساب:
              </label>
              <input
                type="text"
                value={formData.agentName}
                onChange={(e) => setFormData({ ...formData, agentName: e.target.value })}
                placeholder="مثلاً: مساعد الحجوزات الذكي"
                className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-emerald-500"
              />
            </div>
          </div>

          {/* Target Required Information Display */}
          <div className="bg-slate-800/60 p-3.5 rounded-xl border border-slate-700/80 text-xs space-y-2">
            <span className="font-semibold text-emerald-400 block">
              🎯 البيانات الأساسية التي يستخرجها البوت تلقائياً من العميل:
            </span>
            <div className="grid grid-cols-3 gap-2 text-slate-300">
              <div className="bg-slate-900 p-2 rounded-lg border border-slate-700/50 text-center">
                <b>1. عدد الأفراد</b> (كم شخص؟)
              </div>
              <div className="bg-slate-900 p-2 rounded-lg border border-slate-700/50 text-center">
                <b>2. الميزانية اليومية</b> (فحدود كام؟)
              </div>
              <div className="bg-slate-900 p-2 rounded-lg border border-slate-700/50 text-center">
                <b>3. التاريخ والمدة</b> (عايزها إمتى؟)
              </div>
            </div>
          </div>

          {/* Toggles */}
          <div className="space-y-3">
            {/* Auto Reply Toggle */}
            <div className="flex items-center justify-between p-3.5 bg-slate-800 rounded-xl border border-slate-700">
              <div>
                <span className="font-semibold text-sm text-slate-200 block">
                  تفعيل الرد التلقائي العام للذكاء الاصطناعي (Auto-Reply)
                </span>
                <span className="text-xs text-slate-400">
                  يقوم البوت بالرد فوراً عند وصول أي رسالة من عميل على الواتساب.
                </span>
              </div>
              <button
                type="button"
                onClick={() => setFormData({ ...formData, autoReply: !formData.autoReply })}
                className="text-emerald-400"
              >
                {formData.autoReply ? (
                  <ToggleRight className="w-8 h-8 text-emerald-400" />
                ) : (
                  <ToggleLeft className="w-8 h-8 text-slate-500" />
                )}
              </button>
            </div>

            {/* Ignore Existing/Old Chats Toggle */}
            <div className="flex items-center justify-between p-3.5 bg-slate-800 rounded-xl border border-slate-700">
              <div>
                <span className="font-semibold text-sm text-amber-300 block">
                  عدم الرد التلقائي على العملاء السابقيين / المحادثات القديمة
                </span>
                <span className="text-xs text-slate-400">
                  عند التفعيل، سيرد البوت على العملاء الجدد فقط، ولن يرد تلقائياً على المحادثات القديمة لترك المتابعة يدويًا للموظف.
                </span>
              </div>
              <button
                type="button"
                onClick={() => setFormData({ ...formData, ignoreExistingChats: !formData.ignoreExistingChats })}
                className="text-emerald-400"
              >
                {formData.ignoreExistingChats ? (
                  <ToggleRight className="w-8 h-8 text-emerald-400" />
                ) : (
                  <ToggleLeft className="w-8 h-8 text-slate-500" />
                )}
              </button>
            </div>
          </div>

          {/* Actions */}
          <div className="flex gap-3 pt-2">
            <button
              type="submit"
              className="flex-1 bg-emerald-600 hover:bg-emerald-500 text-white font-bold py-2.5 px-4 rounded-xl transition-all shadow-md"
            >
              حفظ وتطبيق الإعدادات
            </button>
            <button
              type="button"
              onClick={onClose}
              className="bg-slate-700 hover:bg-slate-600 text-white font-medium py-2.5 px-4 rounded-xl transition-all text-sm"
            >
              إلغاء
            </button>
          </div>

        </form>

      </div>
    </div>
  );
};
