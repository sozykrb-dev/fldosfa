import React, { useState, useEffect, useRef } from 'react';
import {
  Home,
  Plus,
  Users,
  Bed,
  Wind,
  ArrowUpRight,
  MapPin,
  MessageSquare,
  Upload,
  Image as ImageIcon,
  X,
  Layers,
  CheckCircle2,
  Trash2,
  ChevronLeft,
  ChevronRight,
  Edit3,
} from 'lucide-react';
import { Apartment } from '../types';

interface ApartmentsCatalogTabProps {
  apartments: Apartment[];
  onAddApartment: (apt: Partial<Apartment>) => void;
  onUpdateApartment: (id: string, apt: Partial<Apartment>) => void;
  onDeleteApartment: (id: string) => void;
  onSendToCustomer: (apt: Apartment) => void;
}

export const ApartmentsCatalogTab: React.FC<ApartmentsCatalogTabProps> = ({
  apartments,
  onAddApartment,
  onUpdateApartment,
  onDeleteApartment,
  onSendToCustomer,
}) => {
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [editingAptId, setEditingAptId] = useState<string | null>(null);

  const [activeImageIndex, setActiveImageIndex] = useState<{ [key: string]: number }>({});

  // Custom Regions State
  const [regions, setRegions] = useState<string[]>([]);
  const [isAddingNewRegion, setIsAddingNewRegion] = useState(false);
  const [newRegionName, setNewRegionName] = useState('');

  // Add Form State
  const [formData, setFormData] = useState<{
    title: string;
    area: string;
    floor: string;
    viewType: 'direct_sea' | 'side_sea' | 'popular';
    maxGuests: number;
    dailyPrice: number;
    bedrooms: number;
    bathrooms: number;
    hasAC: boolean;
    hasElevator: boolean;
    description: string;
    images: string[];
  }>({
    title: '',
    area: '',
    floor: 'الدور الثالث',
    viewType: 'direct_sea',
    maxGuests: 4,
    dailyPrice: 1800,
    bedrooms: 2,
    bathrooms: 1,
    hasAC: true,
    hasElevator: true,
    description: '',
    images: [],
  });

  // Edit Form State
  const [editFormData, setEditFormData] = useState<{
    title: string;
    area: string;
    floor: string;
    viewType: 'direct_sea' | 'side_sea' | 'popular';
    maxGuests: number;
    dailyPrice: number;
    bedrooms: number;
    bathrooms: number;
    hasAC: boolean;
    hasElevator: boolean;
    description: string;
    images: string[];
  }>({
    title: '',
    area: '',
    floor: 'الدور الثالث',
    viewType: 'direct_sea',
    maxGuests: 4,
    dailyPrice: 1800,
    bedrooms: 2,
    bathrooms: 1,
    hasAC: true,
    hasElevator: true,
    description: '',
    images: [],
  });

  const addFileInputRef = useRef<HTMLInputElement>(null);
  const editFileInputRef = useRef<HTMLInputElement>(null);

  // Fetch Custom Regions from Backend
  const fetchRegions = async () => {
    try {
      const res = await fetch('/api/regions');
      if (res.ok) {
        const data = await res.json();
        setRegions(data);
        if (data.length > 0) {
          setFormData((prev) => ({ ...prev, area: prev.area || data[0] }));
        }
      }
    } catch (e) {
      console.error('Failed to fetch regions', e);
    }
  };

  useEffect(() => {
    fetchRegions();
  }, []);

  // Add New Custom Region
  const handleAddNewRegion = async () => {
    if (!newRegionName.trim()) return;
    const name = newRegionName.trim();
    try {
      const res = await fetch('/api/regions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ regionName: name }),
      });
      if (res.ok) {
        const updated = await res.json();
        setRegions(updated);
        setFormData((prev) => ({ ...prev, area: name }));
        setEditFormData((prev) => ({ ...prev, area: name }));
        setNewRegionName('');
        setIsAddingNewRegion(false);
      }
    } catch (e) {
      console.error('Error adding region:', e);
    }
  };

  // Delete Custom Region
  const handleDeleteRegion = async (regionToDelete: string) => {
    if (!confirm(`هل أنت تأكد من حذف منطقة "${regionToDelete}"؟`)) return;
    try {
      const res = await fetch(`/api/regions/${encodeURIComponent(regionToDelete)}`, {
        method: 'DELETE',
      });
      if (res.ok) {
        const updated = await res.json();
        setRegions(updated);
      }
    } catch (e) {
      console.error('Error deleting region:', e);
    }
  };

  // Multiple File Upload Handler for Add Form
  const handleAddImageFilesUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files) return;

    const remainingSlotCount = 20 - formData.images.length;
    if (remainingSlotCount <= 0) {
      alert('لقد وصلت للحد الأقصى المسموح به (20 صورة بالشقة الواحدة)');
      return;
    }

    const filesToProcess: File[] = (Array.from(files) as File[]).slice(0, remainingSlotCount);

    filesToProcess.forEach((file: File) => {
      if (!file.type.startsWith('image/')) return;

      const reader = new FileReader();
      reader.onload = (uploadEvent) => {
        const base64Data = uploadEvent.target?.result as string;
        if (base64Data) {
          setFormData((prev) => ({
            ...prev,
            images: prev.images.length < 20 ? [...prev.images, base64Data] : prev.images,
          }));
        }
      };
      reader.readAsDataURL(file);
    });

    if (e.target) e.target.value = '';
  };

  // Multiple File Upload Handler for Edit Form
  const handleEditImageFilesUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files) return;

    const remainingSlotCount = 20 - editFormData.images.length;
    if (remainingSlotCount <= 0) {
      alert('لقد وصلت للحد الأقصى المسموح به (20 صورة بالشقة الواحدة)');
      return;
    }

    const filesToProcess: File[] = (Array.from(files) as File[]).slice(0, remainingSlotCount);

    filesToProcess.forEach((file: File) => {
      if (!file.type.startsWith('image/')) return;

      const reader = new FileReader();
      reader.onload = (uploadEvent) => {
        const base64Data = uploadEvent.target?.result as string;
        if (base64Data) {
          setEditFormData((prev) => ({
            ...prev,
            images: prev.images.length < 20 ? [...prev.images, base64Data] : prev.images,
          }));
        }
      };
      reader.readAsDataURL(file);
    });

    if (e.target) e.target.value = '';
  };

  const handleRemoveAddImage = (indexToRemove: number) => {
    setFormData((prev) => ({
      ...prev,
      images: prev.images.filter((_, idx) => idx !== indexToRemove),
    }));
  };

  const handleRemoveEditImage = (indexToRemove: number) => {
    setEditFormData((prev) => ({
      ...prev,
      images: prev.images.filter((_, idx) => idx !== indexToRemove),
    }));
  };

  const handleAddSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (formData.images.length === 0) {
      alert('الرجاء رفع صورة واحدة على الأقل للشقة!');
      return;
    }

    onAddApartment({
      ...formData,
      imageUrl: formData.images[0],
    });

    setIsAddModalOpen(false);
    setFormData({
      title: '',
      area: regions[0] || 'عامة',
      floor: 'الدور الثالث',
      viewType: 'direct_sea',
      maxGuests: 4,
      dailyPrice: 1800,
      bedrooms: 2,
      bathrooms: 1,
      hasAC: true,
      hasElevator: true,
      description: '',
      images: [],
    });
  };

  const handleOpenEditModal = (apt: Apartment) => {
    setEditingAptId(apt.id);
    const gallery = apt.images && apt.images.length > 0 ? apt.images : (apt.imageUrl ? [apt.imageUrl] : []);
    setEditFormData({
      title: apt.title,
      area: apt.area || (regions[0] || 'عامة'),
      floor: apt.floor || 'الدور الأول',
      viewType: apt.viewType || 'direct_sea',
      maxGuests: apt.maxGuests || 4,
      dailyPrice: apt.dailyPrice || 1500,
      bedrooms: apt.bedrooms || 2,
      bathrooms: apt.bathrooms || 1,
      hasAC: apt.hasAC !== false,
      hasElevator: apt.hasElevator !== false,
      description: apt.description || '',
      images: gallery,
    });
    setIsEditModalOpen(true);
  };

  const handleEditSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingAptId) return;

    if (editFormData.images.length === 0) {
      alert('الرجاء رفع صورة واحدة على الأقل للشقة!');
      return;
    }

    onUpdateApartment(editingAptId, {
      ...editFormData,
      imageUrl: editFormData.images[0],
    });

    setIsEditModalOpen(false);
    setEditingAptId(null);
  };

  const getViewBadge = (viewType: 'direct_sea' | 'side_sea' | 'popular') => {
    switch (viewType) {
      case 'direct_sea':
        return { label: '🌊 بحر مباشر', color: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40' };
      case 'side_sea':
        return { label: '🏖️ بحر جانبي', color: 'bg-sky-500/20 text-sky-300 border-sky-500/40' };
      case 'popular':
      default:
        return { label: '🏙️ شعبية / داخلية', color: 'bg-amber-500/20 text-amber-300 border-amber-500/40' };
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 py-6 space-y-6">
      
      {/* Top Banner & Quick Controls */}
      <div className="bg-slate-900 border border-slate-800 p-5 rounded-2xl text-white shadow-xl flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="font-bold text-lg text-slate-100 flex items-center gap-2">
            <Home className="w-5 h-5 text-emerald-400" /> إدارة المنشورات والكتالوج والمناطق
          </h2>
          <p className="text-xs text-slate-400 mt-1">
            إضافة وتعديل المنشورات والشقق، وإضافة/حذف المناطق حسب اختيارك بحرية كاملة!
          </p>
        </div>

        <button
          onClick={() => {
            setFormData((prev) => ({ ...prev, area: regions[0] || '' }));
            setIsAddModalOpen(true);
          }}
          className="bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs px-4 py-2.5 rounded-xl transition-all flex items-center justify-center gap-2 shadow-md hover:scale-102"
        >
          <Plus className="w-4 h-4" /> إضافة منشور / شقة جديدة
        </button>
      </div>

      {/* Dynamic Regions Management Strip */}
      <div className="bg-slate-900 border border-slate-800 p-4 rounded-2xl text-white shadow-md space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="font-bold text-xs text-slate-200 flex items-center gap-2">
            <MapPin className="w-4 h-4 text-emerald-400" /> المناطق المتاحة حالياً ({regions.length}):
          </h3>
          {!isAddingNewRegion && (
            <button
              onClick={() => setIsAddingNewRegion(true)}
              className="bg-emerald-600/20 hover:bg-emerald-600/30 text-emerald-400 border border-emerald-500/40 font-bold text-[11px] px-3 py-1 rounded-xl transition-all flex items-center gap-1"
            >
              <Plus className="w-3.5 h-3.5" /> إضافة منطقة جديدة
            </button>
          )}
        </div>

        {/* New Region Input Box */}
        {isAddingNewRegion && (
          <div className="flex items-center gap-2 bg-slate-950 p-2.5 rounded-xl border border-emerald-500/50 animate-in fade-in">
            <input
              type="text"
              value={newRegionName}
              onChange={(e) => setNewRegionName(e.target.value)}
              placeholder="اكتب اسم المنطقة الجديدة (مثلاً: سموحة، المعمورة، التجمع الخامس)"
              className="flex-1 bg-slate-900 border border-slate-700 rounded-lg p-2 text-xs text-white focus:outline-none focus:border-emerald-500"
            />
            <button
              onClick={handleAddNewRegion}
              className="bg-emerald-600 hover:bg-emerald-500 text-white text-xs px-4 py-2 rounded-lg font-bold transition-all"
            >
              حفظ المنطقة
            </button>
            <button
              onClick={() => setIsAddingNewRegion(false)}
              className="text-slate-400 hover:text-white text-xs px-2"
            >
              إلغاء
            </button>
          </div>
        )}

        {/* Regions Chips List */}
        {regions.length === 0 ? (
          <p className="text-xs text-slate-500 italic py-1">
            لا يوجد مناطق مضافة حالياً. قم بالضغط على "+ إضافة منطقة جديدة" للبدء.
          </p>
        ) : (
          <div className="flex flex-wrap gap-2 pt-1">
            {regions.map((reg) => (
              <div
                key={reg}
                className="bg-slate-800 border border-slate-700 hover:border-slate-600 text-slate-200 text-xs px-3 py-1.5 rounded-xl flex items-center gap-2 group transition-all"
              >
                <span>📍 {reg}</span>
                <button
                  onClick={() => handleDeleteRegion(reg)}
                  title={`حذف منطقة ${reg}`}
                  className="text-slate-500 hover:text-rose-400 transition-colors p-0.5 rounded"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Grid of Apartments / Posts */}
      {apartments.length === 0 ? (
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-12 text-center text-slate-400 space-y-3">
          <Home className="w-12 h-12 text-slate-600 mx-auto" />
          <p className="font-bold text-sm text-slate-300">لا توجد منشورات / شقق في الكتالوج حالياً</p>
          <p className="text-xs text-slate-500">اضغط على زر "إضافة منشور / شقة جديدة" للبدء في نشر وحداتك السكنية.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {apartments.map((apt) => {
            const gallery = apt.images && apt.images.length > 0 ? apt.images : [apt.imageUrl];
            const currImgIdx = activeImageIndex[apt.id] || 0;
            const currentImg = gallery[currImgIdx] || apt.imageUrl;
            const viewInfo = getViewBadge(apt.viewType || 'direct_sea');

            return (
              <div
                key={apt.id}
                className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden shadow-xl text-white flex flex-col hover:border-slate-700 transition-all relative group"
              >
                {/* Image & Price Tag */}
                <div className="relative h-56 w-full bg-slate-950 overflow-hidden">
                  <img
                    src={currentImg || 'https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?auto=format&fit=crop&w=600&q=80'}
                    alt={apt.title}
                    className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                  />

                  {/* Image Navigation Arrows if multiple photos */}
                  {gallery.length > 1 && (
                    <div className="absolute inset-0 flex items-center justify-between px-2 opacity-0 group-hover:opacity-100 transition-opacity bg-gradient-to-t from-slate-950/60 via-transparent to-slate-950/30">
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          setActiveImageIndex((prev) => ({
                            ...prev,
                            [apt.id]: (currImgIdx - 1 + gallery.length) % gallery.length,
                          }));
                        }}
                        className="p-1.5 bg-slate-900/80 hover:bg-emerald-600 text-white rounded-full backdrop-blur-sm"
                      >
                        <ChevronRight className="w-4 h-4" />
                      </button>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          setActiveImageIndex((prev) => ({
                            ...prev,
                            [apt.id]: (currImgIdx + 1) % gallery.length,
                          }));
                        }}
                        className="p-1.5 bg-slate-900/80 hover:bg-emerald-600 text-white rounded-full backdrop-blur-sm"
                      >
                        <ChevronLeft className="w-4 h-4" />
                      </button>
                    </div>
                  )}

                  {/* Images Count Badge */}
                  <div className="absolute top-3 left-3 bg-slate-950/80 backdrop-blur-md text-slate-200 text-[10px] px-2.5 py-1 rounded-full border border-slate-700 flex items-center gap-1 font-mono">
                    <ImageIcon className="w-3 h-3 text-emerald-400" />
                    <span>{currImgIdx + 1} / {gallery.length} صورة</span>
                  </div>

                  {/* Price Tag */}
                  <div className="absolute top-3 right-3 bg-slate-900/90 backdrop-blur-md text-emerald-400 border border-emerald-500/30 font-bold text-xs px-3 py-1 rounded-full shadow">
                    {apt.dailyPrice} جنيه / ليلة
                  </div>

                  {/* Floor & Region Badge */}
                  <div className="absolute bottom-3 right-3 flex items-center gap-2">
                    <div className="bg-slate-900/80 backdrop-blur-sm text-slate-200 text-[11px] px-2.5 py-1 rounded-lg flex items-center gap-1">
                      <MapPin className="w-3.5 h-3.5 text-amber-400" /> {apt.area}
                    </div>
                    <div className="bg-slate-900/80 backdrop-blur-sm text-slate-200 text-[11px] px-2.5 py-1 rounded-lg flex items-center gap-1">
                      <Layers className="w-3.5 h-3.5 text-sky-400" /> {apt.floor || 'الدور الأول'}
                    </div>
                  </div>
                </div>

                {/* Details */}
                <div className="p-4 flex-1 flex flex-col justify-between space-y-3">
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-1">
                      <h3 className="font-bold text-sm text-slate-100 line-clamp-1">{apt.title}</h3>
                      <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${viewInfo.color}`}>
                        {viewInfo.label}
                      </span>
                    </div>
                    <p className="text-xs text-slate-400 line-clamp-2">{apt.description}</p>
                  </div>

                  {/* Specs Icons */}
                  <div className="grid grid-cols-2 gap-2 text-[11px] text-slate-300 bg-slate-800/60 p-2.5 rounded-xl border border-slate-700/60">
                    <div className="flex items-center gap-1.5">
                      <Users className="w-3.5 h-3.5 text-emerald-400" />
                      <span>تسع حتى: <b>{apt.maxGuests} أفراد</b></span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <Bed className="w-3.5 h-3.5 text-emerald-400" />
                      <span>الغرف: <b>{apt.bedrooms} نوم</b></span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <Wind className="w-3.5 h-3.5 text-emerald-400" />
                      <span>التكييف: <b>{apt.hasAC ? 'مكيفة' : 'بدون تكييف'}</b></span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <ArrowUpRight className="w-3.5 h-3.5 text-emerald-400" />
                      <span>المصعد: <b>{apt.hasElevator ? 'مصعد ممتاز' : 'سلم'}</b></span>
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="flex items-center gap-2 pt-1">
                    <button
                      onClick={() => onSendToCustomer(apt)}
                      className="flex-1 bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs py-2 px-3 rounded-xl transition-all flex items-center justify-center gap-1.5 shadow"
                    >
                      <MessageSquare className="w-3.5 h-3.5" /> إرسال للعميل
                    </button>
                    <button
                      onClick={() => handleOpenEditModal(apt)}
                      title="تعديل المنشور"
                      className="bg-slate-800 hover:bg-amber-950 hover:border-amber-600 border border-slate-700 text-slate-300 hover:text-amber-400 p-2 rounded-xl transition-all flex items-center gap-1 text-xs font-bold"
                    >
                      <Edit3 className="w-4 h-4 text-amber-400" />
                    </button>
                    <button
                      onClick={() => {
                        if (confirm('هل أنت تأكد من حذف هذا المنشور / الشقة من الكتالوج؟')) {
                          onDeleteApartment(apt.id);
                        }
                      }}
                      title="حذف المنشور"
                      className="bg-slate-800 hover:bg-rose-950 hover:border-rose-600 border border-slate-700 text-slate-400 hover:text-rose-400 p-2 rounded-xl transition-all"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Add Apartment / Post Modal */}
      {isAddModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl max-w-2xl w-full p-6 text-white shadow-2xl relative my-8 animate-in fade-in zoom-in-95 max-h-[90vh] overflow-y-auto custom-scrollbar">
            
            {/* Header */}
            <div className="flex items-center justify-between pb-3 border-b border-slate-800 sticky top-0 bg-slate-900 z-10">
              <h3 className="font-bold text-base text-slate-100 flex items-center gap-2">
                <Plus className="w-5 h-5 text-emerald-400" /> إضافة منشور / شقة جديدة
              </h3>
              <button
                onClick={() => setIsAddModalOpen(false)}
                className="text-slate-400 hover:text-white bg-slate-800 p-1.5 rounded-lg"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleAddSubmit} className="space-y-4 pt-4 text-xs">
              
              {/* Title */}
              <div>
                <label className="block text-slate-300 font-medium mb-1">عنوان المنشور / الشقة:</label>
                <input
                  type="text"
                  required
                  value={formData.title}
                  onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                  placeholder="مثلاً: شقة سوبر لوكس 3 غرف فيو مباشر على البحر"
                  className="w-full bg-slate-800 border border-slate-700 rounded-xl p-2.5 text-white focus:outline-none focus:border-emerald-500"
                />
              </div>

              {/* Region Selection */}
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="text-slate-300 font-medium flex items-center gap-1">
                    <MapPin className="w-3.5 h-3.5 text-emerald-400" /> اختر المنطقة:
                  </label>
                  {!isAddingNewRegion && (
                    <button
                      type="button"
                      onClick={() => setIsAddingNewRegion(true)}
                      className="text-emerald-400 hover:text-emerald-300 font-bold text-[11px] flex items-center gap-1"
                    >
                      <Plus className="w-3 h-3" /> إضافة منطقة جديدة
                    </button>
                  )}
                </div>

                {isAddingNewRegion ? (
                  <div className="flex items-center gap-2 bg-slate-800 p-2 rounded-xl border border-emerald-500/50">
                    <input
                      type="text"
                      value={newRegionName}
                      onChange={(e) => setNewRegionName(e.target.value)}
                      placeholder="اسم المنطقة الجديدة..."
                      className="flex-1 bg-slate-900 border border-slate-700 rounded-lg p-2 text-white focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={handleAddNewRegion}
                      className="bg-emerald-600 hover:bg-emerald-500 text-white px-3 py-2 rounded-lg font-bold"
                    >
                      حفظ
                    </button>
                    <button
                      type="button"
                      onClick={() => setIsAddingNewRegion(false)}
                      className="text-slate-400 hover:text-white px-2"
                    >
                      إلغاء
                    </button>
                  </div>
                ) : (
                  <select
                    value={formData.area}
                    onChange={(e) => setFormData({ ...formData, area: e.target.value })}
                    className="w-full bg-slate-800 border border-slate-700 rounded-xl p-2.5 text-white focus:outline-none focus:border-emerald-500"
                  >
                    {regions.length === 0 && <option value="">-- اضغط لإضافة منطقة أولاً --</option>}
                    {regions.map((reg) => (
                      <option key={reg} value={reg}>
                        {reg}
                      </option>
                    ))}
                  </select>
                )}
              </div>

              {/* Floor & Price */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-300 font-medium mb-1">الدور:</label>
                  <input
                    type="text"
                    value={formData.floor}
                    onChange={(e) => setFormData({ ...formData, floor: e.target.value })}
                    placeholder="مثلاً: الدور الرابع"
                    className="w-full bg-slate-800 border border-slate-700 rounded-xl p-2.5 text-white focus:outline-none focus:border-emerald-500"
                  />
                </div>
                <div>
                  <label className="block text-slate-300 font-medium mb-1">السعر اليومي (جنيه):</label>
                  <input
                    type="number"
                    required
                    value={formData.dailyPrice}
                    onChange={(e) => setFormData({ ...formData, dailyPrice: Number(e.target.value) })}
                    className="w-full bg-slate-800 border border-slate-700 rounded-xl p-2.5 text-white focus:outline-none focus:border-emerald-500"
                  />
                </div>
              </div>

              {/* View Type & Guests */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-300 font-medium mb-1">نوع الإطلالة:</label>
                  <select
                    value={formData.viewType}
                    onChange={(e) => setFormData({ ...formData, viewType: e.target.value as any })}
                    className="w-full bg-slate-800 border border-slate-700 rounded-xl p-2.5 text-white focus:outline-none focus:border-emerald-500"
                  >
                    <option value="direct_sea">🌊 بحر مباشر</option>
                    <option value="side_sea">🏖️ بحر جانبي</option>
                    <option value="popular">🏙️ شعبية / داخلية</option>
                  </select>
                </div>
                <div>
                  <label className="block text-slate-300 font-medium mb-1">الحد الأقصى للأفراد:</label>
                  <input
                    type="number"
                    value={formData.maxGuests}
                    onChange={(e) => setFormData({ ...formData, maxGuests: Number(e.target.value) })}
                    className="w-full bg-slate-800 border border-slate-700 rounded-xl p-2.5 text-white focus:outline-none focus:border-emerald-500"
                  />
                </div>
              </div>

              {/* Bedrooms, Bathrooms, AC, Elevator */}
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-slate-300 font-medium mb-1">غرف النوم:</label>
                  <input
                    type="number"
                    value={formData.bedrooms}
                    onChange={(e) => setFormData({ ...formData, bedrooms: Number(e.target.value) })}
                    className="w-full bg-slate-800 border border-slate-700 rounded-xl p-2 text-white focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-slate-300 font-medium mb-1">الحمامات:</label>
                  <input
                    type="number"
                    value={formData.bathrooms}
                    onChange={(e) => setFormData({ ...formData, bathrooms: Number(e.target.value) })}
                    className="w-full bg-slate-800 border border-slate-700 rounded-xl p-2 text-white focus:outline-none"
                  />
                </div>
                <div className="flex flex-col justify-end gap-1.5">
                  <label className="flex items-center gap-2 text-slate-300 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={formData.hasAC}
                      onChange={(e) => setFormData({ ...formData, hasAC: e.target.checked })}
                      className="rounded accent-emerald-500 w-4 h-4"
                    />
                    <span>مكيفة بالكامل</span>
                  </label>
                  <label className="flex items-center gap-2 text-slate-300 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={formData.hasElevator}
                      onChange={(e) => setFormData({ ...formData, hasElevator: e.target.checked })}
                      className="rounded accent-emerald-500 w-4 h-4"
                    />
                    <span>مصعد بحالة ممتازة</span>
                  </label>
                </div>
              </div>

              {/* Photos Uploader */}
              <div className="bg-slate-950 p-4 rounded-xl border border-slate-800 space-y-3">
                <div className="flex items-center justify-between">
                  <label className="text-slate-200 font-bold flex items-center gap-2">
                    <Upload className="w-4 h-4 text-emerald-400" /> رفع صور المنشور من الجهاز (حتى 20 صورة):
                  </label>
                  <span className="text-[11px] font-mono text-emerald-400 font-bold">
                    {formData.images.length} / 20 صورة
                  </span>
                </div>

                <input
                  type="file"
                  ref={addFileInputRef}
                  onChange={handleAddImageFilesUpload}
                  multiple
                  accept="image/*"
                  className="hidden"
                />

                <div
                  onClick={() => addFileInputRef.current?.click()}
                  className="border-2 border-dashed border-slate-700 hover:border-emerald-500 bg-slate-900/60 p-5 rounded-xl text-center cursor-pointer transition-all hover:bg-slate-900"
                >
                  <Upload className="w-8 h-8 text-emerald-400 mx-auto mb-2" />
                  <p className="text-slate-200 font-bold text-xs">اضغط هنا لاختيار صور المنشور من جهازك</p>
                </div>

                {/* Previews */}
                {formData.images.length > 0 && (
                  <div className="grid grid-cols-4 sm:grid-cols-5 gap-2 pt-2">
                    {formData.images.map((imgSrc, idx) => (
                      <div key={idx} className="relative group rounded-lg overflow-hidden border border-slate-700 h-20 bg-slate-900">
                        <img src={imgSrc} alt={`معاينة ${idx + 1}`} className="w-full h-full object-cover" />
                        <button
                          type="button"
                          onClick={() => handleRemoveAddImage(idx)}
                          className="absolute top-1 right-1 bg-rose-600/90 text-white p-1 rounded-full opacity-0 group-hover:opacity-100 transition-opacity"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Description */}
              <div>
                <label className="block text-slate-300 font-medium mb-1">الوصف والمزايا:</label>
                <textarea
                  rows={2}
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  placeholder="الوصف، المزايا، تفاصيل الأثاث..."
                  className="w-full bg-slate-800 border border-slate-700 rounded-xl p-2.5 text-white focus:outline-none focus:border-emerald-500"
                />
              </div>

              {/* Submit Buttons */}
              <div className="flex gap-3 pt-3 sticky bottom-0 bg-slate-900 pb-2">
                <button
                  type="submit"
                  className="flex-1 bg-emerald-600 hover:bg-emerald-500 text-white font-bold py-3 rounded-xl transition-all shadow-lg text-xs flex items-center justify-center gap-2"
                >
                  <CheckCircle2 className="w-4 h-4" /> حفظ المنشور الجديد
                </button>
                <button
                  type="button"
                  onClick={() => setIsAddModalOpen(false)}
                  className="bg-slate-800 hover:bg-slate-700 text-slate-300 py-3 px-5 rounded-xl font-medium"
                >
                  إلغاء
                </button>
              </div>

            </form>
          </div>
        </div>
      )}

      {/* Edit Apartment / Post Modal */}
      {isEditModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl max-w-2xl w-full p-6 text-white shadow-2xl relative my-8 animate-in fade-in zoom-in-95 max-h-[90vh] overflow-y-auto custom-scrollbar">
            
            {/* Header */}
            <div className="flex items-center justify-between pb-3 border-b border-slate-800 sticky top-0 bg-slate-900 z-10">
              <h3 className="font-bold text-base text-amber-400 flex items-center gap-2">
                <Edit3 className="w-5 h-5 text-amber-400" /> تعديل بيانات المنشور / الشقة
              </h3>
              <button
                onClick={() => setIsEditModalOpen(false)}
                className="text-slate-400 hover:text-white bg-slate-800 p-1.5 rounded-lg"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleEditSubmit} className="space-y-4 pt-4 text-xs">
              
              {/* Title */}
              <div>
                <label className="block text-slate-300 font-medium mb-1">عنوان المنشور / الشقة:</label>
                <input
                  type="text"
                  required
                  value={editFormData.title}
                  onChange={(e) => setEditFormData({ ...editFormData, title: e.target.value })}
                  className="w-full bg-slate-800 border border-slate-700 rounded-xl p-2.5 text-white focus:outline-none focus:border-amber-500"
                />
              </div>

              {/* Region Selection */}
              <div>
                <label className="block text-slate-300 font-medium mb-1">المنطقة:</label>
                <select
                  value={editFormData.area}
                  onChange={(e) => setEditFormData({ ...editFormData, area: e.target.value })}
                  className="w-full bg-slate-800 border border-slate-700 rounded-xl p-2.5 text-white focus:outline-none focus:border-amber-500"
                >
                  {regions.map((reg) => (
                    <option key={reg} value={reg}>
                      {reg}
                    </option>
                  ))}
                  {editFormData.area && !regions.includes(editFormData.area) && (
                    <option value={editFormData.area}>{editFormData.area}</option>
                  )}
                </select>
              </div>

              {/* Floor & Price */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-300 font-medium mb-1">الدور:</label>
                  <input
                    type="text"
                    value={editFormData.floor}
                    onChange={(e) => setEditFormData({ ...editFormData, floor: e.target.value })}
                    className="w-full bg-slate-800 border border-slate-700 rounded-xl p-2.5 text-white focus:outline-none focus:border-amber-500"
                  />
                </div>
                <div>
                  <label className="block text-slate-300 font-medium mb-1">السعر اليومي (جنيه):</label>
                  <input
                    type="number"
                    required
                    value={editFormData.dailyPrice}
                    onChange={(e) => setEditFormData({ ...editFormData, dailyPrice: Number(e.target.value) })}
                    className="w-full bg-slate-800 border border-slate-700 rounded-xl p-2.5 text-white focus:outline-none focus:border-amber-500"
                  />
                </div>
              </div>

              {/* View Type & Guests */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-300 font-medium mb-1">نوع الإطلالة:</label>
                  <select
                    value={editFormData.viewType}
                    onChange={(e) => setEditFormData({ ...editFormData, viewType: e.target.value as any })}
                    className="w-full bg-slate-800 border border-slate-700 rounded-xl p-2.5 text-white focus:outline-none focus:border-amber-500"
                  >
                    <option value="direct_sea">🌊 بحر مباشر</option>
                    <option value="side_sea">🏖️ بحر جانبي</option>
                    <option value="popular">🏙️ شعبية / داخلية</option>
                  </select>
                </div>
                <div>
                  <label className="block text-slate-300 font-medium mb-1">الحد الأقصى للأفراد:</label>
                  <input
                    type="number"
                    value={editFormData.maxGuests}
                    onChange={(e) => setEditFormData({ ...editFormData, maxGuests: Number(e.target.value) })}
                    className="w-full bg-slate-800 border border-slate-700 rounded-xl p-2.5 text-white focus:outline-none focus:border-amber-500"
                  />
                </div>
              </div>

              {/* Bedrooms, Bathrooms, AC, Elevator */}
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-slate-300 font-medium mb-1">غرف النوم:</label>
                  <input
                    type="number"
                    value={editFormData.bedrooms}
                    onChange={(e) => setEditFormData({ ...editFormData, bedrooms: Number(e.target.value) })}
                    className="w-full bg-slate-800 border border-slate-700 rounded-xl p-2 text-white focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-slate-300 font-medium mb-1">الحمامات:</label>
                  <input
                    type="number"
                    value={editFormData.bathrooms}
                    onChange={(e) => setEditFormData({ ...editFormData, bathrooms: Number(e.target.value) })}
                    className="w-full bg-slate-800 border border-slate-700 rounded-xl p-2 text-white focus:outline-none"
                  />
                </div>
                <div className="flex flex-col justify-end gap-1.5">
                  <label className="flex items-center gap-2 text-slate-300 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={editFormData.hasAC}
                      onChange={(e) => setEditFormData({ ...editFormData, hasAC: e.target.checked })}
                      className="rounded accent-amber-500 w-4 h-4"
                    />
                    <span>مكيفة بالكامل</span>
                  </label>
                  <label className="flex items-center gap-2 text-slate-300 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={editFormData.hasElevator}
                      onChange={(e) => setEditFormData({ ...editFormData, hasElevator: e.target.checked })}
                      className="rounded accent-amber-500 w-4 h-4"
                    />
                    <span>مصعد بحالة ممتازة</span>
                  </label>
                </div>
              </div>

              {/* Photos Uploader */}
              <div className="bg-slate-950 p-4 rounded-xl border border-slate-800 space-y-3">
                <div className="flex items-center justify-between">
                  <label className="text-slate-200 font-bold flex items-center gap-2">
                    <Upload className="w-4 h-4 text-amber-400" /> إدارية وتحميل صور المنشور:
                  </label>
                  <span className="text-[11px] font-mono text-amber-400 font-bold">
                    {editFormData.images.length} / 20 صورة
                  </span>
                </div>

                <input
                  type="file"
                  ref={editFileInputRef}
                  onChange={handleEditImageFilesUpload}
                  multiple
                  accept="image/*"
                  className="hidden"
                />

                <div
                  onClick={() => editFileInputRef.current?.click()}
                  className="border-2 border-dashed border-slate-700 hover:border-amber-500 bg-slate-900/60 p-4 rounded-xl text-center cursor-pointer transition-all hover:bg-slate-900"
                >
                  <Upload className="w-6 h-6 text-amber-400 mx-auto mb-1" />
                  <p className="text-slate-200 font-bold text-xs">إضافة المزيد من الصور من جهازك</p>
                </div>

                {/* Previews */}
                {editFormData.images.length > 0 && (
                  <div className="grid grid-cols-4 sm:grid-cols-5 gap-2 pt-2">
                    {editFormData.images.map((imgSrc, idx) => (
                      <div key={idx} className="relative group rounded-lg overflow-hidden border border-slate-700 h-20 bg-slate-900">
                        <img src={imgSrc} alt={`معاينة ${idx + 1}`} className="w-full h-full object-cover" />
                        <button
                          type="button"
                          onClick={() => handleRemoveEditImage(idx)}
                          className="absolute top-1 right-1 bg-rose-600/90 text-white p-1 rounded-full opacity-0 group-hover:opacity-100 transition-opacity"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Description */}
              <div>
                <label className="block text-slate-300 font-medium mb-1">الوصف والمزايا:</label>
                <textarea
                  rows={2}
                  value={editFormData.description}
                  onChange={(e) => setEditFormData({ ...editFormData, description: e.target.value })}
                  className="w-full bg-slate-800 border border-slate-700 rounded-xl p-2.5 text-white focus:outline-none focus:border-amber-500"
                />
              </div>

              {/* Submit Buttons */}
              <div className="flex gap-3 pt-3 sticky bottom-0 bg-slate-900 pb-2">
                <button
                  type="submit"
                  className="flex-1 bg-amber-600 hover:bg-amber-500 text-white font-bold py-3 rounded-xl transition-all shadow-lg text-xs flex items-center justify-center gap-2"
                >
                  <CheckCircle2 className="w-4 h-4" /> حفظ التعديلات
                </button>
                <button
                  type="button"
                  onClick={() => setIsEditModalOpen(false)}
                  className="bg-slate-800 hover:bg-slate-700 text-slate-300 py-3 px-5 rounded-xl font-medium"
                >
                  إلغاء
                </button>
              </div>

            </form>
          </div>
        </div>
      )}

    </div>
  );
};
