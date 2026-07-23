import React from 'react';
import { Bot, QrCode, Settings, Users, Sparkles, PhoneCall, ShieldCheck, RefreshCw } from 'lucide-react';
import { WhatsAppSession, BotSettings } from '../types';

interface HeaderProps {
  session: WhatsAppSession;
  settings: BotSettings;
  leadsCount: number;
  onOpenQRModal: () => void;
  onOpenSettingsModal: () => void;
  activeTab: 'chat' | 'apartments' | 'leads' | 'logs';
  setActiveTab: (tab: 'chat' | 'apartments' | 'leads' | 'logs') => void;
}

export const Header: React.FC<HeaderProps> = ({
  session,
  settings,
  leadsCount,
  onOpenQRModal,
  onOpenSettingsModal,
  activeTab,
  setActiveTab,
}) => {
  const isConnected = session.status === 'connected';

  return (
    <header className="bg-slate-900 border-b border-slate-800 text-white sticky top-0 z-40 shadow-lg">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          
          {/* Logo and Brand */}
          <div className="flex items-center space-x-3 space-x-reverse">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-emerald-600 to-teal-400 flex items-center justify-center text-white shadow-md shadow-emerald-900/40">
              <Bot className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="font-bold text-lg text-slate-100">
                  {settings.companyName || 'الصفوة للعقارات'}
                </h1>
                <span className="bg-emerald-500/10 text-emerald-400 text-xs px-2 py-0.5 rounded-full font-medium border border-emerald-500/20">
                  WhatsApp AI Bot
                </span>
              </div>
              <p className="text-xs text-slate-400">
                مساعد حجز الشقق والرد الآلي الذكي عبر الواتساب
              </p>
            </div>
          </div>

          {/* Navigation Tabs */}
          <div className="hidden md:flex items-center gap-1 bg-slate-800/80 p-1 rounded-xl border border-slate-700/60">
            <button
              onClick={() => setActiveTab('chat')}
              className={`flex items-center gap-2 px-3.5 py-1.5 rounded-lg text-xs sm:text-sm font-medium transition-all ${
                activeTab === 'chat'
                  ? 'bg-emerald-600 text-white shadow-md'
                  : 'text-slate-300 hover:text-white hover:bg-slate-700/50'
              }`}
            >
              <PhoneCall className="w-4 h-4" />
              المحادثة والواتساب
            </button>

            <button
              onClick={() => setActiveTab('apartments')}
              className={`flex items-center gap-2 px-3.5 py-1.5 rounded-lg text-xs sm:text-sm font-medium transition-all ${
                activeTab === 'apartments'
                  ? 'bg-emerald-600 text-white shadow-md'
                  : 'text-slate-300 hover:text-white hover:bg-slate-700/50'
              }`}
            >
              <Bot className="w-4 h-4" />
              كتالوج الشقق
            </button>

            <button
              onClick={() => setActiveTab('leads')}
              className={`flex items-center gap-2 px-3.5 py-1.5 rounded-lg text-xs sm:text-sm font-medium transition-all ${
                activeTab === 'leads'
                  ? 'bg-emerald-600 text-white shadow-md'
                  : 'text-slate-300 hover:text-white hover:bg-slate-700/50'
              }`}
            >
              <Users className="w-4 h-4" />
              طلبات العملاء
              <span className="bg-emerald-500/20 text-emerald-300 text-xs px-2 py-0.5 rounded-full font-bold">
                {leadsCount}
              </span>
            </button>

            <button
              onClick={() => setActiveTab('logs')}
              className={`flex items-center gap-2 px-4 py-1.5 rounded-lg text-sm font-medium transition-all ${
                activeTab === 'logs'
                  ? 'bg-emerald-600 text-white shadow-md'
                  : 'text-slate-300 hover:text-white hover:bg-slate-700/50'
              }`}
            >
              <Sparkles className="w-4 h-4" />
              سجل العمليات الآلية
            </button>
          </div>

          {/* Status Badge & Controls */}
          <div className="flex items-center space-x-3 space-x-reverse">
            
            {/* Connection Status Button */}
            <button
              onClick={onOpenQRModal}
              className={`flex items-center gap-2 px-3 py-1.5 rounded-xl text-xs sm:text-sm font-medium transition-all border ${
                isConnected
                  ? 'bg-emerald-950/60 text-emerald-300 border-emerald-800/60 hover:bg-emerald-900/80'
                  : 'bg-amber-950/60 text-amber-300 border-amber-800/60 hover:bg-amber-900/80 animate-pulse'
              }`}
              title="انقر لربط الواتساب بـ QR"
            >
              <span className={`w-2.5 h-2.5 rounded-full ${isConnected ? 'bg-emerald-400' : 'bg-amber-400'}`} />
              <QrCode className="w-4 h-4" />
              <span className="hidden sm:inline">
                {isConnected ? 'الواتساب متصل' : 'ربط الواتساب (كود/QR)'}
              </span>
            </button>

            {/* AI Provider Indicator */}
            <div className="hidden lg:flex items-center gap-1.5 bg-slate-800 text-xs text-slate-300 px-3 py-1.5 rounded-xl border border-slate-700">
              <Sparkles className="w-3.5 h-3.5 text-amber-400" />
              <span>النموذج:</span>
              <span className="font-bold text-white uppercase">{settings.provider}</span>
            </div>

            {/* Settings Trigger Button */}
            <button
              onClick={onOpenSettingsModal}
              className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white border border-slate-700 transition-all"
              title="إعدادات البوت والنموذج (OpenRouter/Gemini)"
            >
              <Settings className="w-5 h-5" />
            </button>
          </div>

        </div>

        {/* Mobile Sub-Navigation */}
        <div className="flex md:hidden items-center justify-around py-2 border-t border-slate-800 text-xs">
          <button
            onClick={() => setActiveTab('chat')}
            className={`px-3 py-1 rounded-lg ${activeTab === 'chat' ? 'bg-emerald-600 text-white' : 'text-slate-400'}`}
          >
            المحادثة
          </button>
          <button
            onClick={() => setActiveTab('leads')}
            className={`px-3 py-1 rounded-lg ${activeTab === 'leads' ? 'bg-emerald-600 text-white' : 'text-slate-400'}`}
          >
            طلبات العملاء ({leadsCount})
          </button>
          <button
            onClick={() => setActiveTab('logs')}
            className={`px-3 py-1 rounded-lg ${activeTab === 'logs' ? 'bg-emerald-600 text-white' : 'text-slate-400'}`}
          >
            سجل العمليات
          </button>
        </div>

      </div>
    </header>
  );
};
