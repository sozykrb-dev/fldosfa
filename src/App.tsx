import React, { useState, useEffect } from 'react';
import { Header } from './components/Header';
import { WhatsAppPairingCard } from './components/WhatsAppPairingCard';
import { BotSettingsModal } from './components/BotSettingsModal';
import { WhatsAppSimulator } from './components/WhatsAppSimulator';
import { ApartmentsCatalogTab } from './components/ApartmentsCatalogTab';
import { LeadsTable } from './components/LeadsTable';
import { ActivityLogsTab } from './components/ActivityLogsTab';
import { WhatsAppSession, BotSettings, Lead, ActivityLog, LeadStatus, ChatMessage, ExtractedLeadDetails, Apartment } from './types';

export default function App() {
  const [activeTab, setActiveTab] = useState<'chat' | 'apartments' | 'leads' | 'logs'>('chat');
  const [isQRModalOpen, setIsQRModalOpen] = useState(false);
  const [isSettingsModalOpen, setIsSettingsModalOpen] = useState(false);

  // WhatsApp Session State
  const [session, setSession] = useState<WhatsAppSession>({
    status: 'qr_ready',
    phoneNumber: '',
    sessionName: 'البلجيكي لتأجير الشقق المفروشة - الإسكندرية',
    qrCodeData: '',
    pairedAt: '',
    batteryLevel: 98,
  });

  // Bot Settings State
  const [settings, setSettings] = useState<BotSettings>(() => {
    const saved = localStorage.getItem('wa_bot_settings');
    if (saved) {
      try { return JSON.parse(saved); } catch (e) {}
    }
    return {
      provider: 'openrouter',
      openRouterApiKey: '',
      openRouterModel: 'openai/gpt-4o-mini',
      agentName: 'سيرة المبيعات (البلجيكي)',
      companyName: 'البلجيكي',
      systemPrompt: 'مساعد ذكاء اصطناعي وسكرتير مبيعات لشركة البلجيكي لتأجير الشقق المفروشة اليومية في الإسكندرية',
      autoReply: true,
      welcomeMessage: 'أهلاً بحضرتك، نورت البلجيكي لتأجير الشقق المفروشة 🏠',
      humanTakeover: false,
      minBudget: 500,
    };
  });

  // Apartments Catalog State
  const [apartments, setApartments] = useState<Apartment[]>([]);

  // Leads Database State
  const [leads, setLeads] = useState<Lead[]>([]);

  // Activity Logs State
  const [logs, setLogs] = useState<ActivityLog[]>([]);

  // Save settings to LocalStorage
  useEffect(() => {
    localStorage.setItem('wa_bot_settings', JSON.stringify(settings));
  }, [settings]);

  // Initial Data Fetching from Server
  const fetchSessionStatus = async () => {
    try {
      const res = await fetch('/api/whatsapp/status');
      if (res.ok) {
        const data = await res.json();
        setSession(data);
      }
    } catch (e) {
      console.error('Session fetch error:', e);
    }
  };

  const fetchApartments = async () => {
    try {
      const res = await fetch('/api/apartments');
      if (res.ok) {
        const data = await res.json();
        setApartments(data);
      }
    } catch (e) {
      console.error('Apartments fetch error:', e);
    }
  };

  const fetchLeads = async () => {
    try {
      const res = await fetch('/api/leads');
      if (res.ok) {
        const data = await res.json();
        setLeads(data);
      }
    } catch (e) {
      console.error('Leads fetch error:', e);
    }
  };

  const fetchLogs = async () => {
    try {
      const res = await fetch('/api/logs');
      if (res.ok) {
        const data = await res.json();
        setLogs(data);
      }
    } catch (e) {
      console.error('Logs fetch error:', e);
    }
  };

  useEffect(() => {
    fetchSessionStatus();
    fetchApartments();
    fetchLeads();
    fetchLogs();
  }, []);

  useEffect(() => {
    // Poll status and logs faster (every 2s) when QR pairing modal is open or when connecting
    const intervalMs = isQRModalOpen || session.status !== 'connected' ? 2000 : 4000;
    const interval = setInterval(() => {
      fetchSessionStatus();
      fetchLogs();
    }, intervalMs);

    return () => clearInterval(interval);
  }, [isQRModalOpen, session.status]);

  // API Call: Send Chat Message & Extract Lead Info
  const handleSendMessage = async (
    userText: string,
    history: ChatMessage[],
    customerName: string,
    phoneNumber: string
  ): Promise<{ replyText: string; imageUrlToAttach?: string; extracted: ExtractedLeadDetails; lead?: Lead }> => {
    const res = await fetch('/api/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        message: userText,
        history,
        provider: settings.provider,
        openRouterApiKey: settings.openRouterApiKey,
        openRouterModel: settings.openRouterModel,
        companyName: settings.companyName,
        agentName: settings.agentName,
        customerName,
        phoneNumber,
      }),
    });

    if (!res.ok) {
      throw new Error('فشل الاتصال بالخادم');
    }

    const data = await res.json();
    fetchLeads();
    fetchLogs();
    return data;
  };

  // Add new apartment to catalog
  const handleAddApartment = async (aptData: Partial<Apartment>) => {
    const res = await fetch('/api/apartments', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(aptData),
    });
    if (res.ok) {
      fetchApartments();
    }
  };

  // Update / Edit apartment in catalog
  const handleUpdateApartment = async (id: string, aptData: Partial<Apartment>) => {
    const res = await fetch(`/api/apartments/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(aptData),
    });
    if (res.ok) {
      fetchApartments();
    }
  };

  // Delete apartment from catalog
  const handleDeleteApartment = async (id: string) => {
    const res = await fetch(`/api/apartments/${id}`, { method: 'DELETE' });
    if (res.ok) {
      fetchApartments();
    }
  };

  // Send specific apartment details & photo to customer on WhatsApp
  const handleSendApartmentToCustomer = async (apt: Apartment) => {
    const phone = prompt('أدخل رقم واتساب العميل المراد إرسال الشقة له:', '+20 122 456 7890');
    if (!phone) return;

    const message = `🏡 *تفاصيل الشقة المتاحة لدى ${settings.companyName}:*\n\n📍 *${apt.title}*\n• المنطقة: ${apt.area}\n• عدد الأفراد: حتى ${apt.maxGuests} أفراد\n• عدد الغرف: ${apt.bedrooms} غرف نوم\n• المزايا: ${apt.hasAC ? 'مكيفة بالكامل' : ''} - ${apt.hasElevator ? 'مصعد ممتاز' : ''}\n💰 *السعر:* ${apt.dailyPrice} جنيه / ليلة\n\n✨ *الوصف:* ${apt.description}\n\nتفضل بالرد بتاريخ الحجز والمدة لتأكيد المعاينة فوراً!`;

    const res = await fetch('/api/whatsapp/send-message', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ phoneNumber: phone, message, imageUrl: apt.imageUrl }),
    });

    if (res.ok) {
      const data = await res.json();
      alert(data.message || 'تم إرسال تفاصيل وصورة الشقة بنجاح للواتساب!');
      fetchLogs();
    }
  };

  // Connect/Disconnect WhatsApp Session Handlers
  const handleSimulateConnect = async (phoneNum?: string) => {
    const res = await fetch('/api/whatsapp/connect', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ phoneNumber: phoneNum }),
    });
    if (res.ok) {
      const data = await res.json();
      setSession(data.session || data);
      fetchLogs();
    }
  };

  const handleDisconnect = async () => {
    const res = await fetch('/api/whatsapp/disconnect', { method: 'POST' });
    if (res.ok) {
      const data = await res.json();
      setSession(data.session || data);
      fetchLogs();
    }
  };

  const handleGenerateNewQR = async () => {
    const res = await fetch('/api/whatsapp/qr/generate', { method: 'POST' });
    if (res.ok) {
      const data = await res.json();
      setSession(data.session || data);
      fetchLogs();
    }
  };

  // Lead Table Actions
  const handleToggleLeadAI = async (id: string) => {
    setLeads((prev) =>
      prev.map((l) => (l.id === id ? { ...l, aiDisabled: !l.aiDisabled } : l))
    );
    try {
      const res = await fetch(`/api/leads/${id}/toggle-ai`, { method: 'PUT' });
      if (res.ok) {
        fetchLeads();
        fetchLogs();
      }
    } catch (e) {
      console.error("Toggle lead AI error:", e);
    }
  };

  const handleSaveSettings = async (newSettings: BotSettings) => {
    setSettings(newSettings);
    try {
      await fetch('/api/bot-settings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newSettings),
      });
      fetchLogs();
    } catch (e) {
      console.error("Save bot settings error:", e);
    }
  };

  const handleUpdateLeadStatus = async (id: string, newStatus: LeadStatus) => {
    setLeads((prev) =>
      prev.map((l) => (l.id === id ? { ...l, status: newStatus } : l))
    );
    await fetch(`/api/leads/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status: newStatus }),
    });
  };

  const handleDeleteLead = async (id: string) => {
    setLeads((prev) => prev.filter((l) => l.id !== id));
    await fetch(`/api/leads/${id}`, { method: 'DELETE' });
  };

  const handleUpdateNotes = async (id: string, notes: string) => {
    setLeads((prev) =>
      prev.map((l) => (l.id === id ? { ...l, notes } : l))
    );
    await fetch(`/api/leads/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ notes }),
    });
  };

  return (
    <div className="min-[#100vh] bg-slate-950 text-slate-100 flex flex-col font-sans selection:bg-emerald-500 selection:text-white">
      
      {/* App Header */}
      <Header
        session={session}
        settings={settings}
        leadsCount={leads.length}
        onOpenQRModal={() => setIsQRModalOpen(true)}
        onOpenSettingsModal={() => setIsSettingsModalOpen(true)}
        activeTab={activeTab}
        setActiveTab={setActiveTab}
      />

      {/* Main Content Area */}
      <main className="flex-1 pb-12">
        {activeTab === 'chat' && (
          <WhatsAppSimulator
            settings={settings}
            session={session}
            onSendMessage={handleSendMessage}
            activeLead={leads[0]}
            onToggleLeadAI={handleToggleLeadAI}
          />
        )}

        {activeTab === 'apartments' && (
          <ApartmentsCatalogTab
            apartments={apartments}
            onAddApartment={handleAddApartment}
            onUpdateApartment={handleUpdateApartment}
            onDeleteApartment={handleDeleteApartment}
            onSendToCustomer={handleSendApartmentToCustomer}
          />
        )}

        {activeTab === 'leads' && (
          <LeadsTable
            leads={leads}
            onUpdateLeadStatus={handleUpdateLeadStatus}
            onDeleteLead={handleDeleteLead}
            onUpdateNotes={handleUpdateNotes}
            onToggleLeadAI={handleToggleLeadAI}
          />
        )}

        {activeTab === 'logs' && (
          <ActivityLogsTab logs={logs} />
        )}
      </main>

      {/* Modals */}
      <WhatsAppPairingCard
        session={session}
        isOpen={isQRModalOpen}
        onClose={() => setIsQRModalOpen(false)}
        onSimulateConnect={handleSimulateConnect}
        onDisconnect={handleDisconnect}
        onGenerateNewQR={handleGenerateNewQR}
      />

      <BotSettingsModal
        settings={settings}
        isOpen={isSettingsModalOpen}
        onClose={() => setIsSettingsModalOpen(false)}
        onSave={handleSaveSettings}
      />

      {/* Footer */}
      <footer className="bg-slate-900 border-t border-slate-800 text-slate-400 py-4 text-center text-xs">
        <div className="max-w-7xl mx-auto px-4 flex flex-col sm:flex-row items-center justify-between gap-2">
          <span>
            © 2026 {settings.companyName || 'الصفوة للعقارات'} - نظام البوت الذكي للواتساب
          </span>
          <div className="flex items-center gap-3">
            <span className="text-emerald-400">OpenRouter & Gemini 3.6 Powered</span>
            <span>|</span>
            <span>QR Pairing Protocol v2.4</span>
          </div>
        </div>
      </footer>

    </div>
  );
}
