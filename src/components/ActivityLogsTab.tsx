import React from 'react';
import { Sparkles, QrCode, MessageSquare, Bot, User, CheckCircle2 } from 'lucide-react';
import { ActivityLog } from '../types';

interface ActivityLogsTabProps {
  logs: ActivityLog[];
}

export const ActivityLogsTab: React.FC<ActivityLogsTabProps> = ({ logs }) => {
  return (
    <div className="max-w-4xl mx-auto px-4 py-6 space-y-4">
      <div className="bg-slate-900 border border-slate-800 p-5 rounded-2xl text-white shadow-xl">
        <h2 className="font-bold text-lg text-slate-100 flex items-center gap-2">
          <Sparkles className="w-5 h-5 text-emerald-400" /> سجل الأحداث والعمليات التلقائية
        </h2>
        <p className="text-xs text-slate-400 mt-1">
          تسجيل جميع الرسائل الواردة، قرارات البوت الآلي، وعمليات مسح الـ QR لحظياً
        </p>
      </div>

      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 shadow-xl text-white space-y-3">
        {logs.length === 0 ? (
          <div className="text-center py-8 text-slate-400 text-xs">لا توجد سجلات بعد.</div>
        ) : (
          logs.map((log) => {
            let icon = <Bot className="w-4 h-4 text-emerald-400" />;
            let badgeColor = 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20';
            let label = 'رد البوت';

            if (log.type === 'incoming_msg') {
              icon = <User className="w-4 h-4 text-blue-400" />;
              badgeColor = 'bg-blue-500/10 text-blue-400 border-blue-500/20';
              label = 'رسالة عميل';
            } else if (log.type === 'qr_scan') {
              icon = <QrCode className="w-4 h-4 text-amber-400" />;
              badgeColor = 'bg-amber-500/10 text-amber-400 border-amber-500/20';
              label = 'ربط QR';
            } else if (log.type === 'lead_captured') {
              icon = <CheckCircle2 className="w-4 h-4 text-purple-400" />;
              badgeColor = 'bg-purple-500/10 text-purple-400 border-purple-500/20';
              label = 'ليد جديد';
            }

            return (
              <div
                key={log.id}
                className="p-3 bg-slate-800/60 rounded-xl border border-slate-700/60 flex items-start justify-between gap-3 text-xs"
              >
                <div className="flex items-start gap-3">
                  <div className="p-2 bg-slate-800 rounded-lg border border-slate-700">
                    {icon}
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <span className={`px-2 py-0.5 rounded-full font-bold text-[10px] border ${badgeColor}`}>
                        {label}
                      </span>
                      {log.phone && (
                        <span className="text-slate-400 font-mono text-[11px] dir-ltr inline-block">
                          {log.phone}
                        </span>
                      )}
                    </div>
                    <p className="text-slate-200 mt-1">{log.message}</p>
                  </div>
                </div>

                <span className="text-[10px] text-slate-400 whitespace-nowrap font-mono dir-ltr">
                  {new Date(log.timestamp).toLocaleTimeString('ar-EG')}
                </span>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};
