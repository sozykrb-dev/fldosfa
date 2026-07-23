import React, { useState } from 'react';
import { Users, Search, Download, ExternalLink, Phone, MessageSquare, Filter, Trash2, Edit3, CheckCircle2, AlertCircle, Clock, Bot, BotOff } from 'lucide-react';
import { Lead, LeadStatus } from '../types';

interface LeadsTableProps {
  leads: Lead[];
  onUpdateLeadStatus: (id: string, newStatus: LeadStatus) => void;
  onDeleteLead: (id: string) => void;
  onUpdateNotes: (id: string, notes: string) => void;
  onToggleLeadAI: (id: string) => void;
}

export const LeadsTable: React.FC<LeadsTableProps> = ({
  leads,
  onUpdateLeadStatus,
  onDeleteLead,
  onUpdateNotes,
  onToggleLeadAI,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedStatus, setSelectedStatus] = useState<string>('all');
  const [editingNotesId, setEditingNotesId] = useState<string | null>(null);
  const [tempNotes, setTempNotes] = useState('');

  const filteredLeads = leads.filter((lead) => {
    const matchesSearch =
      lead.customerName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      lead.phoneNumber.includes(searchQuery) ||
      lead.lastMessage.toLowerCase().includes(searchQuery.toLowerCase());

    const matchesStatus =
      selectedStatus === 'all' ||
      (selectedStatus === 'ai_disabled' && lead.aiDisabled) ||
      (selectedStatus === 'ai_enabled' && !lead.aiDisabled) ||
      lead.status === selectedStatus;

    return matchesSearch && matchesStatus;
  });

  const handleExportCSV = () => {
    const headers = ['المعرف', 'الاسم', 'رقم الهاتف', 'الحالة', 'عدد الأفراد', 'الميزانية اليومية', 'تاريخ الحجز المطلوب', 'آخر رسالة', 'التاريخ'];
    const rows = filteredLeads.map((l) => [
      l.id,
      `"${l.customerName}"`,
      `"${l.phoneNumber}"`,
      l.status,
      `"${l.extractedDetails.numberOfGuests || ''}"`,
      `"${l.extractedDetails.budget || ''}"`,
      `"${l.extractedDetails.startDate || ''}"`,
      `"${l.lastMessage.replace(/"/g, '""')}"`,
      new Date(l.createdAt).toLocaleDateString('ar-EG'),
    ]);

    const csvContent = 'data:text/csv;charset=utf-8,\uFEFF' + [headers.join(','), ...rows.map((e) => e.join(','))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `real_estate_leads_${Date.now()}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const getStatusBadge = (status: LeadStatus) => {
    switch (status) {
      case 'new':
        return <span className="bg-blue-500/10 text-blue-400 border border-blue-500/20 px-2.5 py-0.5 rounded-full text-xs font-bold">جديد</span>;
      case 'contacted':
        return <span className="bg-amber-500/10 text-amber-400 border border-amber-500/20 px-2.5 py-0.5 rounded-full text-xs font-bold">جاري التواصل</span>;
      case 'qualified':
        return <span className="bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 px-2.5 py-0.5 rounded-full text-xs font-bold">مؤهل للحجز</span>;
      case 'booked':
        return <span className="bg-purple-500/10 text-purple-400 border border-purple-500/20 px-2.5 py-0.5 rounded-full text-xs font-bold">تم الاتفاق والحجز</span>;
      case 'cancelled':
        return <span className="bg-rose-500/10 text-rose-400 border border-rose-500/20 px-2.5 py-0.5 rounded-full text-xs font-bold">غير مناسب / ملغي</span>;
      default:
        return null;
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 py-6 space-y-6">
      
      {/* Table Header Controls */}
      <div className="bg-slate-900 border border-slate-800 p-5 rounded-2xl text-white space-y-4 shadow-xl">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h2 className="font-bold text-lg text-slate-100 flex items-center gap-2">
              <Users className="w-5 h-5 text-emerald-400" /> قائمة طلبات وحجوزات العملاء (Leads)
            </h2>
            <p className="text-xs text-slate-400 mt-1">
              جميع العملاء المستخرج منهم عدد الأفراد والميزانية والتاريخ تلقائياً عبر بوت الواتساب
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              onClick={handleExportCSV}
              className="bg-emerald-600 hover:bg-emerald-500 text-white font-medium text-xs px-4 py-2.5 rounded-xl transition-all flex items-center gap-1.5 shadow-md"
            >
              <Download className="w-4 h-4" /> تصدير إلى ملف CSV (Excel)
            </button>
          </div>
        </div>

        {/* Filters and Search Bar */}
        <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 pt-2">
          
          {/* Search Box */}
          <div className="sm:col-span-7 relative">
            <Search className="w-4 h-4 text-slate-400 absolute right-3 top-3" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="ابحث باسم العميل أو رقم الهاتف أو نص الطلب..."
              className="w-full bg-slate-800 border border-slate-700 rounded-xl pr-9 pl-3 py-2 text-xs text-white focus:outline-none focus:border-emerald-500"
            />
          </div>

          {/* Status Filter */}
          <div className="sm:col-span-5 flex items-center gap-2">
            <Filter className="w-4 h-4 text-slate-400" />
            <select
              value={selectedStatus}
              onChange={(e) => setSelectedStatus(e.target.value)}
              className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-emerald-500"
            >
              <option value="all">جميع الحالات ({leads.length})</option>
              <option value="ai_disabled">🛑 الذكاء الاصطناعي موقف</option>
              <option value="ai_enabled">🤖 الذكاء الاصطناعي مفعل</option>
              <option value="new">جديد</option>
              <option value="contacted">جاري التواصل</option>
              <option value="qualified">مؤهل للحجز (مستكمل البيانات)</option>
              <option value="booked">تم الاتفاق والتأكيد</option>
              <option value="cancelled">ملغي / غير مناسب</option>
            </select>
          </div>

        </div>
      </div>

      {/* Leads Data Table */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden shadow-xl text-white">
        <div className="overflow-x-auto">
          <table className="w-full text-right text-xs">
            <thead className="bg-slate-800/80 text-slate-300 font-bold border-b border-slate-700">
              <tr>
                <th className="p-3.5">العميل ورقم الهاتف</th>
                <th className="p-3.5">👥 عدد الأفراد</th>
                <th className="p-3.5">💰 الميزانية/ليلة</th>
                <th className="p-3.5">📅 تاريخ الشقة</th>
                <th className="p-3.5">حالة الطلب</th>
                <th className="p-3.5 text-center">🤖 التحكم بالبوت</th>
                <th className="p-3.5">ملاحظات المسئول</th>
                <th className="p-3.5 text-center">إجراءات</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/80">
              {filteredLeads.length === 0 ? (
                <tr>
                  <td colSpan={8} className="text-center py-12 text-slate-400">
                    لا توجد طلبات مطابقة للبحث أو الفلتر المحدد.
                  </td>
                </tr>
              ) : (
                filteredLeads.map((lead) => {
                  const cleanPhone = lead.phoneNumber.replace(/[^0-9]/g, '');
                  const waUrl = `https://wa.me/${cleanPhone}`;

                  return (
                    <tr key={lead.id} className="hover:bg-slate-800/40 transition-all">
                      
                      {/* Customer & Phone */}
                      <td className="p-3.5">
                        <div className="font-bold text-slate-100 text-sm">{lead.customerName}</div>
                        <div className="text-[11px] text-emerald-400 font-mono dir-ltr inline-block mt-0.5">
                          {lead.phoneNumber}
                        </div>
                        <p className="text-[10px] text-slate-400 line-clamp-1 mt-1">
                          "{lead.lastMessage}"
                        </p>
                      </td>

                      {/* Number of Guests */}
                      <td className="p-3.5">
                        {lead.extractedDetails.numberOfGuests ? (
                          <span className="bg-slate-800 text-slate-200 border border-slate-700 px-2.5 py-1 rounded-lg font-semibold">
                            {lead.extractedDetails.numberOfGuests}
                          </span>
                        ) : (
                          <span className="text-slate-500 italic">غير محدد</span>
                        )}
                      </td>

                      {/* Budget */}
                      <td className="p-3.5">
                        {lead.extractedDetails.budget ? (
                          <span className="bg-emerald-950/60 text-emerald-300 border border-emerald-800/60 px-2.5 py-1 rounded-lg font-bold">
                            {lead.extractedDetails.budget}
                          </span>
                        ) : (
                          <span className="text-slate-500 italic">غير محدد</span>
                        )}
                      </td>

                      {/* Date Required */}
                      <td className="p-3.5">
                        {lead.extractedDetails.startDate ? (
                          <span className="bg-slate-800 text-slate-200 border border-slate-700 px-2.5 py-1 rounded-lg font-medium">
                            {lead.extractedDetails.startDate}
                          </span>
                        ) : (
                          <span className="text-slate-500 italic">غير محدد</span>
                        )}
                      </td>

                      {/* Status Selector */}
                      <td className="p-3.5">
                        <select
                          value={lead.status}
                          onChange={(e) => onUpdateLeadStatus(lead.id, e.target.value as LeadStatus)}
                          className="bg-slate-800 border border-slate-700 text-slate-200 rounded-lg px-2 py-1 text-xs focus:outline-none"
                        >
                          <option value="new">جديد</option>
                          <option value="contacted">جاري التواصل</option>
                          <option value="qualified">مؤهل للحجز</option>
                          <option value="booked">تم الحجز والتأكيد</option>
                          <option value="cancelled">ملغي / غير مناسب</option>
                        </select>
                        <div className="mt-1">{getStatusBadge(lead.status)}</div>
                      </td>

                      {/* AI Toggle Button for this chat */}
                      <td className="p-3.5 text-center">
                        <button
                          onClick={() => onToggleLeadAI(lead.id)}
                          className={`px-2.5 py-1.5 rounded-xl text-[11px] font-bold transition-all flex items-center justify-center gap-1.5 border shadow-sm w-full ${
                            lead.aiDisabled
                              ? 'bg-rose-500/15 text-rose-300 border-rose-500/40 hover:bg-rose-500/30'
                              : 'bg-emerald-500/15 text-emerald-300 border-emerald-500/40 hover:bg-emerald-500/30'
                          }`}
                          title={lead.aiDisabled ? 'انقر لتشغيل الذكاء الاصطناعي لهذا العميل' : 'انقر لإيقاف الذكاء الاصطناعي لهذا العميل ليتابع معه الموظف يدويًا'}
                        >
                          {lead.aiDisabled ? (
                            <>
                              <BotOff className="w-3.5 h-3.5 text-rose-400 flex-shrink-0" />
                              <span className="whitespace-nowrap">البوت موقف</span>
                            </>
                          ) : (
                            <>
                              <Bot className="w-3.5 h-3.5 text-emerald-400 flex-shrink-0" />
                              <span className="whitespace-nowrap">البوت شغال</span>
                            </>
                          )}
                        </button>
                      </td>

                      {/* Notes */}
                      <td className="p-3.5 max-w-xs">
                        {editingNotesId === lead.id ? (
                          <div className="flex gap-1">
                            <input
                              type="text"
                              value={tempNotes}
                              onChange={(e) => setTempNotes(e.target.value)}
                              className="bg-slate-800 border border-slate-700 rounded px-2 py-1 text-xs text-white flex-1"
                            />
                            <button
                              onClick={() => {
                                onUpdateNotes(lead.id, tempNotes);
                                setEditingNotesId(null);
                              }}
                              className="bg-emerald-600 text-white text-[10px] px-2 rounded"
                            >
                              حفظ
                            </button>
                          </div>
                        ) : (
                          <div
                            onClick={() => {
                              setEditingNotesId(lead.id);
                              setTempNotes(lead.notes || '');
                            }}
                            className="cursor-pointer text-slate-300 hover:text-white text-[11px] bg-slate-800/40 p-1.5 rounded border border-slate-700/50 flex items-center justify-between"
                            title="انقر لتعديل الملاحظة"
                          >
                            <span className="truncate">{lead.notes || 'إضافة ملاحظة...'}</span>
                            <Edit3 className="w-3 h-3 text-slate-400 flex-shrink-0" />
                          </div>
                        )}
                      </td>

                      {/* Actions */}
                      <td className="p-3.5 text-center space-x-2 space-x-reverse">
                        <a
                          href={waUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 bg-emerald-600 hover:bg-emerald-500 text-white text-[11px] px-2.5 py-1.5 rounded-lg transition-all"
                          title="فتح محادثة واتساب المباشرة"
                        >
                          <MessageSquare className="w-3.5 h-3.5" />
                          واتساب
                        </a>

                        <button
                          onClick={() => onDeleteLead(lead.id)}
                          className="p-1.5 text-slate-400 hover:text-rose-400 hover:bg-rose-950/40 rounded-lg transition-all"
                          title="حذف الطلب"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </td>

                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

    </div>
  );
};
