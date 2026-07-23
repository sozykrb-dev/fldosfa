import React, { useState } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import { QrCode, CheckCircle2, RefreshCw, Smartphone, Shield, LogOut, Copy, Check, Key, Sparkles, AlertCircle } from 'lucide-react';
import { WhatsAppSession } from '../types';

interface WhatsAppPairingCardProps {
  session: WhatsAppSession;
  isOpen: boolean;
  onClose: () => void;
  onSimulateConnect: (phoneNumber?: string) => void;
  onDisconnect: () => void;
  onGenerateNewQR: () => void;
}

export const WhatsAppPairingCard: React.FC<WhatsAppPairingCardProps> = ({
  session,
  isOpen,
  onClose,
  onSimulateConnect,
  onDisconnect,
  onGenerateNewQR,
}) => {
  const [activeTab, setActiveTab] = useState<'pairing' | 'qr' | 'simulate'>('pairing');
  const [customPhone, setCustomPhone] = useState(session.phoneNumber || '+201012345678');
  const [pairingPhone, setPairingPhone] = useState('201012345678');
  const [pairingCode, setPairingCode] = useState<string | null>(null);
  const [pairingLoading, setPairingLoading] = useState(false);
  const [pairingError, setPairingError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [copiedPairingCode, setCopiedPairingCode] = useState(false);

  if (!isOpen) return null;

  const handleCopyQR = () => {
    navigator.clipboard.writeText(session.qrCodeData || session.rawQr || '');
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleCopyPairingCode = () => {
    if (!pairingCode) return;
    navigator.clipboard.writeText(pairingCode);
    setCopiedPairingCode(true);
    setTimeout(() => setCopiedPairingCode(false), 2000);
  };

  const handleRequestPairingCode = async (e: React.FormEvent) => {
    e.preventDefault();
    setPairingLoading(true);
    setPairingError(null);
    setPairingCode(null);

    try {
      const res = await fetch('/api/whatsapp/pairing-code', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phoneNumber: pairingPhone }),
      });
      const data = await res.json();
      if (res.ok && data.pairingCode) {
        setPairingCode(data.pairingCode);
      } else {
        setPairingError(data.error || 'تعذر استخراج كود الاقتران. تأكد من صحة الرقم أو حاول مجدداً.');
      }
    } catch (err: any) {
      setPairingError('فصل في الاتصال بالخادم: ' + err.message);
    } finally {
      setPairingLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-slate-900 border border-slate-800 rounded-2xl max-w-lg w-full p-6 text-white shadow-2xl relative overflow-hidden animate-in fade-in zoom-in-95 duration-200">
        
        {/* Header */}
        <div className="flex items-center justify-between pb-4 border-b border-slate-800">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-500/20 text-emerald-400 flex items-center justify-center">
              <QrCode className="w-6 h-6" />
            </div>
            <div>
              <h3 className="font-bold text-lg text-slate-100">ربط حساب الواتساب</h3>
              <p className="text-xs text-slate-400">اقتران واتساب الأعمال لاستقبال واستخراج طلبات الشقق</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-white text-lg font-bold p-1 rounded-lg hover:bg-slate-800"
          >
            ✕
          </button>
        </div>

        {/* Active Connected State */}
        {session.status === 'connected' ? (
          <div className="py-8 text-center space-y-4">
            <div className="w-16 h-16 bg-emerald-500/20 text-emerald-400 rounded-full flex items-center justify-center mx-auto border border-emerald-500/40 animate-pulse">
              <CheckCircle2 className="w-10 h-10" />
            </div>
            
            <div>
              <h4 className="text-xl font-bold text-emerald-400">الواتساب متصل ويعمل بنجاح!</h4>
              <p className="text-sm text-slate-300 mt-1">
                الرقم المقترن: <span className="font-mono dir-ltr inline-block text-emerald-300 bg-slate-800 px-2.5 py-1 rounded border border-slate-700">{session.phoneNumber}</span>
              </p>
              <p className="text-xs text-slate-400 mt-2">
                البوت جاهز للرد التلقائي واستخراج عدد الأفراد والميزانية والتاريخ المطلوبة فوراً.
              </p>
            </div>

            <div className="bg-slate-800/80 p-4 rounded-xl border border-slate-700/60 text-right text-xs space-y-2">
              <div className="flex justify-between text-slate-300">
                <span>اسم الجلسة:</span>
                <span className="font-medium text-white">{session.sessionName}</span>
              </div>
              <div className="flex justify-between text-slate-300">
                <span>تاريخ التوصيل:</span>
                <span className="font-medium text-white">
                  {new Date(session.pairedAt || Date.now()).toLocaleTimeString('ar-EG')}
                </span>
              </div>
              <div className="flex justify-between text-slate-300">
                <span>مستوى البطارية:</span>
                <span className="font-medium text-emerald-400">{session.batteryLevel || 98}% ⚡</span>
              </div>
            </div>

            <div className="flex gap-3 pt-2">
              <button
                onClick={onDisconnect}
                className="flex-1 bg-rose-600/20 hover:bg-rose-600/30 text-rose-300 border border-rose-500/30 font-medium py-2.5 px-4 rounded-xl transition-all flex items-center justify-center gap-2 text-sm"
              >
                <LogOut className="w-4 h-4" />
                فصل حساب الواتساب
              </button>
              <button
                onClick={onClose}
                className="flex-1 bg-emerald-600 hover:bg-emerald-500 text-white font-medium py-2.5 px-4 rounded-xl transition-all text-sm"
              >
                إغلاق والعودة للبوت
              </button>
            </div>
          </div>
        ) : (
          /* Disconnected / Ready to Scan QR / Pairing Code State */
          <div className="py-4 space-y-4">

            {/* Railway Notice Banner */}
            <div className="bg-amber-500/10 border border-amber-500/30 p-3 rounded-xl text-amber-200 text-xs flex items-start gap-2.5">
              <Sparkles className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
              <div>
                <p className="font-bold text-amber-300">طريقة الاقتران الموصى بها لـ Railway والسيرفرات 🚀</p>
                <p className="text-[11px] text-amber-200/90 mt-0.5 leading-relaxed">
                  تمنع خوادم السيرفرات (مثل Railway) مسح QR عبر الكاميرا أحياناً بسبب حظر IP السحابي. <b>كود الاقتران برقم الهاتف (Pairing Code)</b> يربط الواتساب مباشرة وبنسبة نجاح 100%!
                </p>
              </div>
            </div>

            {/* Mode Switcher Tabs */}
            <div className="flex bg-slate-800/80 p-1 rounded-xl border border-slate-700/80 text-xs font-semibold">
              <button
                onClick={() => setActiveTab('pairing')}
                className={`flex-1 py-2 px-3 rounded-lg flex items-center justify-center gap-1.5 transition-all ${
                  activeTab === 'pairing' ? 'bg-emerald-600 text-white shadow' : 'text-slate-400 hover:text-white'
                }`}
              >
                <Key className="w-3.5 h-3.5" />
                كود اقتران بالهاتف (موصى به)
              </button>
              <button
                onClick={() => setActiveTab('qr')}
                className={`flex-1 py-2 px-3 rounded-lg flex items-center justify-center gap-1.5 transition-all ${
                  activeTab === 'qr' ? 'bg-emerald-600 text-white shadow' : 'text-slate-400 hover:text-white'
                }`}
              >
                <QrCode className="w-3.5 h-3.5" />
                رمز QR
              </button>
              <button
                onClick={() => setActiveTab('simulate')}
                className={`flex-1 py-2 px-3 rounded-lg flex items-center justify-center gap-1.5 transition-all ${
                  activeTab === 'simulate' ? 'bg-emerald-600 text-white shadow' : 'text-slate-400 hover:text-white'
                }`}
              >
                <Sparkles className="w-3.5 h-3.5" />
                محاكاة تجريبية
              </button>
            </div>

            {/* TAB 1: QR CODE */}
            {activeTab === 'qr' && (
              <div className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-center">
                  
                  {/* QR Container */}
                  <div className="bg-white p-3 rounded-2xl flex flex-col items-center justify-center border-4 border-emerald-500/30 shadow-inner min-h-[220px]">
                    {session.qrCodeData && session.qrCodeData.startsWith('data:image/') ? (
                      <img
                        src={session.qrCodeData}
                        alt="WhatsApp Web Live QR Code"
                        className="w-48 h-48 object-contain rounded-lg"
                      />
                    ) : session.rawQr ? (
                      <QRCodeSVG
                        value={session.rawQr}
                        size={180}
                        level="H"
                        marginSize={1}
                      />
                    ) : (
                      <div className="flex flex-col items-center justify-center p-6 text-center space-y-3">
                        <RefreshCw className="w-8 h-8 text-emerald-600 animate-spin" />
                        <p className="text-xs font-semibold text-slate-800">جاري الاتصال بخوادم الواتساب...</p>
                        <p className="text-[10px] text-slate-500">سيتم توليد رمز QR حقيقي فوراً خلال ثوانٍ</p>
                      </div>
                    )}

                    {(session.rawQr || session.qrCodeData) && (
                      <div className="mt-2 flex items-center gap-2">
                        <span className="text-[10px] bg-emerald-100 text-emerald-800 font-bold px-2 py-0.5 rounded-full">
                          QR جاهز للمسح الضوئي
                        </span>
                        <button
                          onClick={handleCopyQR}
                          className="text-slate-600 hover:text-black p-1"
                          title="نسخ كود الـ QR"
                        >
                          {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                        </button>
                      </div>
                    )}
                  </div>

                  {/* Steps Instructions */}
                  <div className="space-y-2 text-xs text-slate-300">
                    <p className="font-bold text-emerald-400 flex items-center gap-1.5 text-sm">
                      <Smartphone className="w-4 h-4" /> خطوات مسح الـ QR:
                    </p>
                    <ol className="list-decimal list-inside space-y-1.5 text-slate-300 pr-1">
                      <li>افتح تطبيق <b>WhatsApp</b> على هاتفك المحمول.</li>
                      <li>اضغط على <b>الإعدادات</b> أو النقاط الثلاث بالأعلى.</li>
                      <li>اختر <b>الأجهزة المرتبطة (Linked Devices)</b>.</li>
                      <li>اضغط على <b>ربط جهاز (Link a Device)</b>.</li>
                      <li>وجه كاميرا الهاتف نحو كود الـ QR.</li>
                    </ol>
                  </div>

                </div>

                <div className="flex gap-2 pt-1">
                  <button
                    onClick={onGenerateNewQR}
                    className="flex-1 bg-slate-800 hover:bg-slate-700 text-slate-200 font-medium py-2.5 px-4 rounded-xl transition-all border border-slate-700 flex items-center justify-center gap-2 text-xs"
                  >
                    <RefreshCw className="w-3.5 h-3.5 text-emerald-400" />
                    تحديث وإعادة توليد رمز QR جديد
                  </button>
                </div>
              </div>
            )}

            {/* TAB 2: PAIRING CODE */}
            {activeTab === 'pairing' && (
              <div className="bg-slate-800/80 p-4 rounded-xl border border-slate-700/80 space-y-4">
                <div>
                  <h4 className="font-bold text-sm text-emerald-400 flex items-center gap-2">
                    <Key className="w-4 h-4" /> الربط عن طريق كود الهاتف (Pairing Code)
                  </h4>
                  <p className="text-xs text-slate-400 mt-1">
                    أدخل رقم الهاتف للربط مباشرة بكود مكون من 8 رموز دون الحاجة لكاميرا!
                  </p>
                </div>

                <form onSubmit={handleRequestPairingCode} className="space-y-3">
                  <div>
                    <label className="block text-xs font-medium text-slate-300 mb-1">
                      رقم الهاتف بكود الدولة (مثال: 201012345678):
                    </label>
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={pairingPhone}
                        onChange={(e) => setPairingPhone(e.target.value)}
                        placeholder="201012345678"
                        className="flex-1 bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white font-mono focus:outline-none focus:border-emerald-500 dir-ltr"
                        required
                      />
                      <button
                        type="submit"
                        disabled={pairingLoading}
                        className="bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white font-bold text-xs px-4 py-2 rounded-lg transition-all flex items-center gap-1.5 whitespace-nowrap"
                      >
                        {pairingLoading ? (
                          <>
                            <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                            جاري الطلب...
                          </>
                        ) : (
                          'طلب كود الاقتران'
                        )}
                      </button>
                    </div>
                  </div>
                </form>

                {pairingError && (
                  <div className="bg-rose-500/10 border border-rose-500/30 p-3 rounded-lg text-rose-300 text-xs flex items-center gap-2">
                    <AlertCircle className="w-4 h-4 shrink-0" />
                    <span>{pairingError}</span>
                  </div>
                )}

                {pairingCode && (
                  <div className="bg-slate-900 border-2 border-emerald-500/60 p-4 rounded-xl text-center space-y-2 animate-in zoom-in-95">
                    <p className="text-xs text-emerald-400 font-semibold">كود الاقتران الخاص بك جاهز:</p>
                    <div className="flex items-center justify-center gap-3">
                      <span className="font-mono text-2xl font-black text-amber-400 tracking-widest bg-slate-950 px-4 py-2 rounded-lg border border-slate-800 dir-ltr">
                        {pairingCode}
                      </span>
                      <button
                        onClick={handleCopyPairingCode}
                        className="bg-slate-800 hover:bg-slate-700 text-white p-2.5 rounded-lg border border-slate-700 transition-all"
                        title="نسخ الكود"
                      >
                        {copiedPairingCode ? <Check className="w-5 h-5 text-emerald-400" /> : <Copy className="w-5 h-5 text-slate-300" />}
                      </button>
                    </div>
                    <div className="text-[11px] text-slate-400 text-right space-y-1 mt-2 pr-2">
                      <p><b>كيف تستخدم الكود؟</b></p>
                      <p>1. افتح الواتساب على هاتفك {'->'} <b>الأجهزة المرتبطة</b>.</p>
                      <p>2. اضغط <b>ربط جهاز</b> {'->'} ثم اختر <b>الربط باستخدام رقم الهاتف بدلاً من ذلك</b>.</p>
                      <p>3. أدخل هذا الكود المكون من 8 أرقام وسيتم اقتران الواتساب فوراً!</p>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* TAB 3: SIMULATOR */}
            {activeTab === 'simulate' && (
              <div className="bg-slate-800/80 p-4 rounded-xl border border-slate-700/80 space-y-3">
                <div>
                  <h4 className="font-bold text-sm text-emerald-400 flex items-center gap-1.5">
                    <Sparkles className="w-4 h-4" /> المحاكاة التفاعلية للتجربة فوراً
                  </h4>
                  <p className="text-xs text-slate-400 mt-1">
                    يمكنك ربط حساب افتراضي فوراً دون الحاجة لمسح QR لاختبار النظام بسرعة.
                  </p>
                </div>
                <div className="space-y-2">
                  <label className="block text-xs font-medium text-slate-300">
                    رقم الواتساب الافتراضي للمحاكاة:
                  </label>
                  <div className="flex gap-2 dir-ltr">
                    <input
                      type="text"
                      value={customPhone}
                      onChange={(e) => setCustomPhone(e.target.value)}
                      placeholder="+20 10 9876 5432"
                      className="flex-1 bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white font-mono focus:outline-none focus:border-emerald-500 dir-ltr"
                    />
                    <button
                      onClick={() => onSimulateConnect(customPhone)}
                      className="bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs px-4 py-2 rounded-lg transition-all flex items-center gap-1.5 whitespace-nowrap"
                    >
                      <CheckCircle2 className="w-4 h-4" />
                      ربط فوراً ومحاكاة
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* Bottom Actions */}
            <div className="flex gap-3 pt-2">
              <button
                onClick={onClose}
                className="w-full bg-slate-700 hover:bg-slate-600 text-white font-medium py-2.5 px-4 rounded-xl transition-all text-xs"
              >
                إغلاق النافذة
              </button>
            </div>

          </div>
        )}

        <div className="mt-4 pt-3 border-t border-slate-800 flex items-center justify-between text-[11px] text-slate-400">
          <span className="flex items-center gap-1">
            <Shield className="w-3.5 h-3.5 text-emerald-400" /> مشفر ومحمي برمز التوثيق
          </span>
          <span>WhatsApp Web Multi-Device Protocol v2</span>
        </div>

      </div>
    </div>
  );
};

