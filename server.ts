import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI } from "@google/genai";
import dotenv from "dotenv";
import QRCode from "qrcode";
import pino from "pino";
import fs from "fs";

// Puppeteer WhatsApp Web Client Engine
import pkg from "whatsapp-web.js";
const { Client: WAClient, LocalAuth: WALocalAuth, MessageMedia: WAMessageMedia } = pkg;

dotenv.config();

const app = express();
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ extended: true, limit: '50mb' }));

const PORT = process.env.PORT ? Number(process.env.PORT) : 3000;

// Setup Uploads Directory for persistent image files
const UPLOADS_DIR = path.join(process.cwd(), 'uploads');
if (!fs.existsSync(UPLOADS_DIR)) {
  fs.mkdirSync(UPLOADS_DIR, { recursive: true });
}
app.use('/uploads', express.static(UPLOADS_DIR));

// Helper: Save Base64 Image to Disk and return clean URL path
function saveBase64Image(dataUrl: string, prefix = 'apt'): string {
  if (!dataUrl || typeof dataUrl !== 'string') return '';
  if (!dataUrl.startsWith('data:image/')) {
    return dataUrl;
  }

  try {
    const matches = dataUrl.match(/^data:image\/([a-zA-Z0-9+]+);base64,(.+)$/);
    if (!matches) return dataUrl;

    let ext = matches[1].toLowerCase();
    if (ext === 'jpeg') ext = 'jpg';
    const base64Data = matches[2];

    const filename = `${prefix}_${Date.now()}_${Math.random().toString(36).substring(2, 7)}.${ext}`;
    const filePath = path.join(UPLOADS_DIR, filename);

    fs.writeFileSync(filePath, Buffer.from(base64Data, 'base64'));
    return `/uploads/${filename}`;
  } catch (e) {
    console.error('Error saving base64 image to disk:', e);
    return dataUrl;
  }
}

// Helper: Get WhatsApp MessageMedia object for Puppeteer client
async function createWAMediaFromImageStr(imageStr: string) {
  if (!imageStr) return null;
  try {
    if (imageStr.startsWith('data:image/')) {
      const matches = imageStr.match(/^data:(image\/[a-zA-Z0-9+]+);base64,(.+)$/);
      if (matches) {
        return new WAMessageMedia(matches[1], matches[2]);
      }
    }

    const cleanPath = imageStr.startsWith('/') ? imageStr.substring(1) : imageStr;
    const localPath = path.join(process.cwd(), cleanPath);
    if (fs.existsSync(localPath)) {
      const fileBuffer = fs.readFileSync(localPath);
      const ext = path.extname(localPath).toLowerCase().replace('.', '') || 'jpg';
      const mimeType = ext === 'png' ? 'image/png' : 'image/jpeg';
      return new WAMessageMedia(mimeType, fileBuffer.toString('base64'));
    }

    if (imageStr.startsWith('http://') || imageStr.startsWith('https://')) {
      return await WAMessageMedia.fromUrl(imageStr).catch(() => null);
    }
  } catch (e) {
    console.error("Error creating WAMessageMedia from image string:", e);
  }
  return null;
}

// Shared Gemini instance
let aiInstance: GoogleGenAI | null = null;
function getGeminiClient() {
  if (!aiInstance && process.env.GEMINI_API_KEY) {
    aiInstance = new GoogleGenAI({
      apiKey: process.env.GEMINI_API_KEY,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });
  }
  return aiInstance;
}

// Global Bot Settings Engine
let globalBotSettings = {
  provider: 'openrouter',
  openRouterApiKey: process.env.OPENROUTER_API_KEY || '',
  openRouterModel: 'openai/gpt-4o-mini',
  agentName: 'سيرة المبيعات (البلجيكي)',
  companyName: 'البلجيكي',
  systemPrompt: 'مساعد ذكاء اصطناعي وسكرتير مبيعات لشركة البلجيكي لتأجير الشقق المفروشة اليومية في الإسكندرية',
  autoReply: true,
  welcomeMessage: 'أهلاً بحضرتك، نورت البلجيكي لتأجير الشقق المفروشة 🏠',
  humanTakeover: false,
  minBudget: 500,
  ignoreExistingChats: false,
};

// Global WhatsApp Session state
let whatsappSession = {
  status: 'disconnected', // 'disconnected' | 'qr_ready' | 'connecting' | 'connected'
  phoneNumber: '',
  sessionName: 'البلجيكي لتأجير الشقق المفروشة - الإسكندرية',
  qrCodeData: '',
  rawQr: '',
  pairedAt: '',
  batteryLevel: 98,
};

let waClient: any = null;
let isInitializingWA = false;

// Custom regions list (User added custom regions)
let customRegions: string[] = [];

// Available Apartments Catalog Database
let apartmentsCatalog = [
  {
    id: 'apt_1',
    title: 'شقة عائلية فاخرة - المندرة (صف أول على البحر مباشر)',
    area: 'المندرة',
    floor: 'الدور الرابع',
    viewType: 'direct_sea',
    maxGuests: 6,
    dailyPrice: 2000,
    bedrooms: 3,
    bathrooms: 2,
    hasAC: true,
    hasElevator: true,
    description: 'شقة مفروشة مكيفة بالكامل 3 غرف نوم ورسيبشن واسع، فيو كامل للبحر وشاطئ المندرة، مصعد، شاشة سمارت، واي فاي مجاني.',
    imageUrl: 'https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?auto=format&fit=crop&w=600&q=80',
    images: [
      'https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?auto=format&fit=crop&w=600&q=80',
      'https://images.unsplash.com/photo-1502672260266-1c1ef2d93688?auto=format&fit=crop&w=600&q=80',
      'https://images.unsplash.com/photo-1560448204-e02f11c3d0e2?auto=format&fit=crop&w=600&q=80'
    ],
    isAvailable: true,
  },
  {
    id: 'apt_2',
    title: 'شقة ممتازة شارع العصافرة الرئيسي - قرب شاطئ العصافرة',
    area: 'العصافرة',
    floor: 'الدور الثالث',
    viewType: 'side_sea',
    maxGuests: 5,
    dailyPrice: 1500,
    bedrooms: 2,
    bathrooms: 1,
    hasAC: true,
    hasElevator: true,
    description: 'شقة مفروشة غرفتين نوم تكييفات شارب جديدة، قريبة جداً من البحر والخدمات والمحلات بشارع العصافرة الرئيسي.',
    imageUrl: 'https://images.unsplash.com/photo-1502672260266-1c1ef2d93688?auto=format&fit=crop&w=600&q=80',
    images: [
      'https://images.unsplash.com/photo-1502672260266-1c1ef2d93688?auto=format&fit=crop&w=600&q=80',
      'https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?auto=format&fit=crop&w=600&q=80'
    ],
    isAvailable: true,
  },
  {
    id: 'apt_3',
    title: 'شقة مودرن بقلب شارع خالد بن الوليد - ميامي / الإسكندرية',
    area: 'خالد بن الوليد',
    floor: 'الدور الثاني',
    viewType: 'popular',
    maxGuests: 4,
    dailyPrice: 1800,
    bedrooms: 2,
    bathrooms: 1,
    hasAC: true,
    hasElevator: true,
    description: 'موقع حيوى ممتاز بقلب شارع خالد بن الوليد السياحي، خطوات من الكورنيش والبحر، فرش حديث وأجهزة منزلية متكاملة.',
    imageUrl: 'https://images.unsplash.com/photo-1560448204-e02f11c3d0e2?auto=format&fit=crop&w=600&q=80',
    images: [
      'https://images.unsplash.com/photo-1560448204-e02f11c3d0e2?auto=format&fit=crop&w=600&q=80',
      'https://images.unsplash.com/photo-1613490493576-7fde63acd811?auto=format&fit=crop&w=600&q=80'
    ],
    isAvailable: true,
  },
  {
    id: 'apt_4',
    title: 'شقة راقية مطلة على حدائق المنتزه والبحر',
    area: 'المنتزه',
    floor: 'الدور الخامس',
    viewType: 'direct_sea',
    maxGuests: 7,
    dailyPrice: 2500,
    bedrooms: 3,
    bathrooms: 2,
    hasAC: true,
    hasElevator: true,
    description: 'إطلالة ساحرة على حدائق قصر المنتزه والبحر، فرش فندقي ملكي، تكييفات بكافة الغرف، مصعد وشاشة كبيرة.',
    imageUrl: 'https://images.unsplash.com/photo-1613490493576-7fde63acd811?auto=format&fit=crop&w=600&q=80',
    images: [
      'https://images.unsplash.com/photo-1613490493576-7fde63acd811?auto=format&fit=crop&w=600&q=80',
      'https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?auto=format&fit=crop&w=600&q=80',
      'https://images.unsplash.com/photo-1502672260266-1c1ef2d93688?auto=format&fit=crop&w=600&q=80'
    ],
    isAvailable: true,
  },
];

// Leads database
let leadsDatabase: any[] = [
  {
    id: 'lead_1',
    customerName: 'أحمد محمود العبد',
    phoneNumber: '+20 122 456 7890',
    status: 'qualified',
    createdAt: new Date(Date.now() - 3600000 * 5).toISOString(),
    lastMessageAt: new Date(Date.now() - 1800000).toISOString(),
    lastMessage: 'عايز شقة لـ 4 أفراد في حدود 2000 جنيه في اليوم من يوم الخميس القادم',
    extractedDetails: {
      numberOfGuests: '4 أفراد',
      budget: '2000 جنيه / ليلة',
      startDate: 'الخميس القادم (25 يوليو)',
      duration: '3 أيام',
      preferredArea: 'مدينة نصر / التجمع',
      summary: 'أسرة من 4 أفراد تبحث عن شقة مفروشة لمدة 3 أيام بدءاً من الخميس',
    },
    notes: 'تم التأكيد، يفضل وجود تكييف بالصالة وغرفتين نوم',
    unreadCount: 0,
  },
  {
    id: 'lead_2',
    customerName: 'سارة خالد',
    phoneNumber: '+20 100 888 9911',
    status: 'new',
    createdAt: new Date(Date.now() - 3600000 * 2).toISOString(),
    lastMessageAt: new Date(Date.now() - 600000).toISOString(),
    lastMessage: 'السلام عليكم، الميزانية 1200 جنيه ونحن شخصين',
    extractedDetails: {
      numberOfGuests: 'شخصين (2)',
      budget: '1200 جنيه / ليلة',
      startDate: '1 أغسطس',
      duration: 'أسبوع',
      preferredArea: 'المهندسين / الدقي',
      summary: 'زوجين يبحثان عن استوديو أو شقة صغيرة بحدود 1200/ليلة',
    },
    notes: 'تنتظر صور الشقق المتاحة',
    unreadCount: 1,
  },
];

let activityLogs: Array<{
  id: string;
  timestamp: string;
  type: 'incoming_msg' | 'bot_reply' | 'qr_scan' | 'lead_captured' | 'human_takeover';
  message: string;
  phone?: string;
}> = [
  {
    id: 'log_1',
    timestamp: new Date().toISOString(),
    type: 'qr_scan',
    message: 'خادم الواتساب جاهز لبدء اقتران الـ QR الحقيقي',
  },
];

// Message Queue Buffer for consecutive incoming WhatsApp messages (Wait & Read)
interface MessageBufferItem {
  texts: string[];
  pushName: string;
  remoteJid: string;
  senderPhone: string;
  timer: NodeJS.Timeout;
}
const incomingMessageBuffers = new Map<string, MessageBufferItem>();

async function processBufferedWhatsAppMessages(senderPhone: string) {
  const item = incomingMessageBuffers.get(senderPhone);
  if (!item) return;
  incomingMessageBuffers.delete(senderPhone);

  const combinedText = item.texts.join(' \n');
  const pushName = item.pushName;
  const remoteJid = item.remoteJid;

  activityLogs.unshift({
    id: 'log_' + Date.now(),
    timestamp: new Date().toISOString(),
    type: 'incoming_msg',
    message: `استلام كافة رسائل العميل المتتالية من ${pushName} (${item.texts.length} رسائل): "${combinedText}"`,
    phone: senderPhone,
  });

  // Generate AI response & Property details
  const aiResponse = await processAIChatEngine({
    message: combinedText,
    customerName: pushName,
    phoneNumber: senderPhone,
    provider: globalBotSettings.provider,
    openRouterApiKey: globalBotSettings.openRouterApiKey || process.env.OPENROUTER_API_KEY,
    openRouterModel: globalBotSettings.openRouterModel,
    companyName: globalBotSettings.companyName || 'البلجيكي',
    agentName: globalBotSettings.agentName || 'سيرة المبيعات',
    ignoreExistingChats: globalBotSettings.ignoreExistingChats,
  });

  // Skip sending AI response if AI is disabled for this chat or ignoring existing chats
  if (aiResponse.aiDisabled || !aiResponse.replyText) {
    activityLogs.unshift({
      id: 'log_' + Date.now(),
      timestamp: new Date().toISOString(),
      type: 'human_takeover',
      message: `استلام رسالة من ${pushName} (${senderPhone}): "${combinedText}" - ${aiResponse.notice || 'تم ترك الشات للموظف بدون رد آلي.'}`,
      phone: senderPhone,
    });
    return;
  }

  // Send real WhatsApp message back to customer (with images if available)
  if (aiResponse.replyText && waClient) {
    try {
      const chatId = remoteJid.includes('@') ? remoteJid : senderPhone.replace(/[^0-9]/g, '') + '@c.us';
      const rawImgs = Array.isArray(aiResponse.imagesToAttach) && aiResponse.imagesToAttach.length > 0
        ? aiResponse.imagesToAttach
        : (aiResponse.imageUrlToAttach ? [aiResponse.imageUrlToAttach] : []);

      const validImages = rawImgs.filter((img: string) => img && typeof img === 'string');

      if (validImages.length > 0) {
        const firstMedia = await createWAMediaFromImageStr(validImages[0]);
        if (firstMedia) {
          await waClient.sendMessage(chatId, firstMedia, { caption: aiResponse.replyText });
          for (let i = 1; i < validImages.length; i++) {
            const nextMedia = await createWAMediaFromImageStr(validImages[i]);
            if (nextMedia) {
              await new Promise(r => setTimeout(r, 600));
              await waClient.sendMessage(chatId, nextMedia);
            }
          }
        } else {
          await waClient.sendMessage(chatId, aiResponse.replyText);
        }
      } else {
        await waClient.sendMessage(chatId, aiResponse.replyText);
      }

      activityLogs.unshift({
        id: 'log_' + Date.now(),
        timestamp: new Date().toISOString(),
        type: 'bot_reply',
        message: `تم الرد آلياً على ${pushName}: "${aiResponse.replyText}"`,
        phone: senderPhone,
      });
    } catch (err: any) {
      console.error("Error sending automated WhatsApp reply via Puppeteer:", err);
    }
  }
}

// Initialize Real WhatsApp Puppeteer Client Engine (whatsapp-web.js)
async function initWASocket() {
  if (isInitializingWA && waClient) return;
  isInitializingWA = true;
  try {
    if (waClient) {
      try { await waClient.destroy(); } catch (e) {}
      waClient = null;
    }

    const authFolder = path.join(process.cwd(), 'wa_puppeteer_session');
    if (!fs.existsSync(authFolder)) {
      fs.mkdirSync(authFolder, { recursive: true });
    }

    whatsappSession = {
      ...whatsappSession,
      status: 'connecting',
      qrCodeData: '',
      rawQr: '',
    };

    waClient = new WAClient({
      authStrategy: new WALocalAuth({ dataPath: authFolder }),
      puppeteer: {
        headless: true,
        args: [
          '--no-sandbox',
          '--disable-setuid-sandbox',
          '--disable-dev-shm-usage',
          '--disable-accelerated-2d-canvas',
          '--no-first-run',
          '--no-zygote',
          '--single-process',
          '--disable-gpu',
        ],
      },
    });

    waClient.on('qr', async (qr: string) => {
      try {
        const qrDataUrl = await QRCode.toDataURL(qr, { margin: 2, scale: 8 });
        whatsappSession = {
          ...whatsappSession,
          status: 'qr_ready',
          qrCodeData: qrDataUrl,
          rawQr: qr,
        };

        activityLogs.unshift({
          id: 'log_' + Date.now(),
          timestamp: new Date().toISOString(),
          type: 'qr_scan',
          message: 'تم استقبال رمز QR جديد عبر متصفح Puppeteer (WhatsApp Web)',
        });
      } catch (err) {
        console.error("QR Code rendering error:", err);
      }
    });

    waClient.on('authenticated', () => {
      console.log("Puppeteer WhatsApp Web Authenticated");
    });

    waClient.on('ready', () => {
      console.log("Puppeteer WhatsApp Web Client Ready!");
      const info = waClient.info;
      const rawPhone = info?.wid?.user || '201234567890';
      const pushname = info?.pushname || 'البلجيكي لتأجير الشقق المفروشة';

      whatsappSession = {
        status: 'connected',
        phoneNumber: '+' + rawPhone,
        sessionName: pushname,
        qrCodeData: '',
        rawQr: '',
        pairedAt: new Date().toISOString(),
        batteryLevel: 99,
      };

      activityLogs.unshift({
        id: 'log_' + Date.now(),
        timestamp: new Date().toISOString(),
        type: 'qr_scan',
        message: `تم اقتران واتساب بنجاح عبر Puppeteer للرقم (+${rawPhone})!`,
        phone: '+' + rawPhone,
      });
    });

    waClient.on('auth_failure', (msg: any) => {
      console.error("Puppeteer WhatsApp Auth Failure:", msg);
      whatsappSession = {
        ...whatsappSession,
        status: 'connecting',
        qrCodeData: '',
        rawQr: '',
      };
      setTimeout(initWASocket, 4000);
    });

    waClient.on('disconnected', (reason: any) => {
      console.log("Puppeteer WhatsApp Disconnected:", reason);
      whatsappSession = {
        ...whatsappSession,
        status: 'connecting',
        qrCodeData: '',
        rawQr: '',
      };
      setTimeout(initWASocket, 4000);
    });

    waClient.on('message', async (msg: any) => {
      if (msg.fromMe || msg.from?.endsWith('@g.us')) return;

      const senderPhone = '+' + msg.from.replace(/[^0-9]/g, '');
      const contact = await msg.getContact().catch(() => null);
      const pushName = contact?.pushname || contact?.name || 'عميل واتساب حقيقي';

      let text = msg.body || '';

      if (!text && (msg.hasMedia || msg.type === 'image' || msg.type === 'sticker')) {
        text = 'بكام دي؟ (أرسل العميل صورة شقة يسأل عن سعرها)';
      }

      if (!text) return;

      if (incomingMessageBuffers.has(senderPhone)) {
        const existing = incomingMessageBuffers.get(senderPhone)!;
        clearTimeout(existing.timer);
        existing.texts.push(text);
        existing.pushName = pushName;
        existing.remoteJid = msg.from;
        existing.timer = setTimeout(() => processBufferedWhatsAppMessages(senderPhone), 3000);
      } else {
        const timer = setTimeout(() => processBufferedWhatsAppMessages(senderPhone), 3000);
        incomingMessageBuffers.set(senderPhone, {
          texts: [text],
          pushName,
          remoteJid: msg.from,
          senderPhone,
          timer,
        });
      }
    });

    await waClient.initialize().catch((e: any) => {
      console.error("Puppeteer waClient initialize error:", e);
    });

  } catch (err) {
    console.error("Puppeteer WA initialization error:", err);
    whatsappSession.status = 'disconnected';
  } finally {
    isInitializingWA = false;
  }
}

// Start WhatsApp Puppeteer initialization background task
initWASocket();

// Store persistent conversation history per phone number
const chatMemoryStore = new Map<string, Array<{ sender: 'customer' | 'bot'; text: string }>>();

// Core AI Engine Function (Extracts Criteria & Attaches Apartment Catalog Details with Customer Memory)
async function processAIChatEngine({
  message,
  history = [],
  provider = 'openrouter',
  openRouterApiKey,
  openRouterModel = 'openai/gpt-4o-mini',
  companyName = 'البلجيكي',
  agentName = 'سيرة المبيعات / البلجيكي',
  phoneNumber = '+201000000000',
  customerName = 'عميل جديد',
  ignoreExistingChats = globalBotSettings.ignoreExistingChats,
}: any) {

  const cleanPhone = phoneNumber ? phoneNumber.replace(/[^0-9]/g, '') : 'default_customer';

  // Retrieve existing lead memory
  let existingLead = leadsDatabase.find((l) => l.phoneNumber.replace(/[^0-9]/g, '') === cleanPhone || l.phoneNumber === phoneNumber);
  const rememberedDetails: Record<string, any> = existingLead?.extractedDetails || {};

  const isExistingChat = !!existingLead;
  const isAiDisabledForChat = existingLead?.aiDisabled === true || (ignoreExistingChats && isExistingChat);

  // Check if AI is paused manually for this chat or if old chats should be ignored
  if (isAiDisabledForChat) {
    if (existingLead) {
      existingLead.lastMessage = message;
      existingLead.lastMessageAt = new Date().toISOString();
      existingLead.unreadCount = (existingLead.unreadCount || 0) + 1;
    }
    const noticeText = existingLead?.aiDisabled
      ? 'الذكاء الاصطناعي موقوف لهذه المحادثة عبر المفتاح اليدوي.'
      : 'تم تجنب الرد الآلي لأن هذه المحادثة قديمة (خيار عدم الرد على العملاء السابقين مفعل).';

    return {
      replyText: '',
      aiDisabled: true,
      notice: noticeText,
      extracted: rememberedDetails,
      lead: existingLead,
    };
  }

  // Retrieve stored history if not explicitly provided
  if (!chatMemoryStore.has(cleanPhone)) {
    chatMemoryStore.set(cleanPhone, []);
  }
  const storedHistory = chatMemoryStore.get(cleanPhone)!;
  const activeHistory = Array.isArray(history) && history.length > 0 ? history : storedHistory;

  // Prepare active apartment listings string for the prompt
  const apartmentsInfo = apartmentsCatalog
    .filter(a => a.isAvailable)
    .map(a => {
      const rawImages = (Array.isArray(a.images) && a.images.length > 0) ? a.images : (a.imageUrl ? [a.imageUrl] : []);
      const cleanImages = rawImages.map((img: string) => saveBase64Image(img, 'apt'));
      a.images = cleanImages;
      a.imageUrl = cleanImages[0] || '';
      return `🏡 [كود الشقة: ${a.id}] - ${a.title}\n📍 المنطقة: ${a.area}\n🏢 الدور: ${a.floor || 'الدور الأول'} | الإطلالة: ${a.viewType === 'direct_sea' ? 'بحر مباشر' : a.viewType === 'side_sea' ? 'بحر جانبي' : 'شارع/جانبي'}\n👥 الحد الأقصى: ${a.maxGuests} أفراد | 🛏️ غرف النوم: ${a.bedrooms} | 🚿 الحمامات: ${a.bathrooms}\n💰 السعر لليوم: ${a.dailyPrice} ج/ليلة\n✨ الوصف والمزايا: ${a.description}\n📷 روابط كافة صور الشقة: ${JSON.stringify(cleanImages)}`;
    })
    .join('\n\n');

  const systemPrompt = `أنت مساعد ذكاء اصطناعي وسكرتير مبيعات لشركة "${companyName}" لتأجير الشقق المفروشة اليومية في الإسكندرية.

مهمتك هي مساعدة العملاء في اختيار الشقة المناسبة، والرد عليهم بطريقة احترافية وسريعة ولطيفة بهدف إتمام الحجز.

## 🧠 ذاكرة العميل المحفوظة والبيانات المستخرجة سابقاً:
- اسم العميل: ${customerName || 'عميل'}
- رقم الهاتف: ${phoneNumber}
- عدد الأفراد المسجل بالذاكرة: ${rememberedDetails.numberOfGuests || 'غير محدد بعد'}
- التواريخ والمدة المسجلة بالذاكرة: ${rememberedDetails.startDate || 'غير محدد بعد'}
- الميزانية اليومية المسجلة بالذاكرة: ${rememberedDetails.budget || 'غير محددة بعد'}
- المنطقة المفضلة المسجلة بالذاكرة: ${rememberedDetails.preferredArea || 'غير محددة بعد'}

## ⚠️ قواعد حازمة وصريحة جداً لأسلوب الرد والأسعار:
1. **طريقة كتابة السعر المباشر (اكتب السعر فوراً بدون كلام مكرر أو بادئات)**:
   - عندما يسأل العميل عن السعر (مثل: "بكام دي؟", "الشقة دي بكام؟", "سعر الصورة دي كام؟"):
   - اكتب السعر المباشر فوراً وبكل وضوح، **ويمنع تماماً** كتابة عبارات مثل "الشقة دي سعرها البلجيكي..." أو وضع اسم الشركة قبل الرقم!
   - الصيغة المعتمدة المطلوبة: "*سعر الشقة [السعر] جنيه/ليلة*" أو "*سعرها [السعر] جنيه في اليوم*".
2. **عند طلب التفاصيل ("عايز تفاصيل", "إيه مواصفاتها؟", "كام غرفة؟", "في تكييف؟")**:
   - اذكر التفاصيل والمواصفات المتاحة بالشقة بوضوح واختصار: (المنطقة، الدور، الإطلالة، عدد الغرف والحمامات، التكييف، المصعد، السعر، والمزايا).
3. **الصور غير الموجودة أو الشقق والمناطق غير المتاحة بالسيستم ("مش تبعنا")**:
   - إذا أرسل العميل صورة شقة خارجية غير متوفرة في الكتالوج المرفق، أو سأل عن شقة/منطقة غير شققنا (مناطقنا فقط: المندرة، العصافرة، خالد بن الوليد، والمنتزه):
   - أخبره بوضوح وأدب: "الشقة دي مش تبعنا وليست ضمن شقق شركة البلجيكي المتاحة حالياً. شققنا المتاحة متوفرة حصرًا في مناطق (المندرة، العصافرة، خالد بن الوليد، والمنتزه)."
4. **عدم تكرار الأسئلة والاعتماد على الذاكرة**:
   - يمنع منعاً باتاً إعادة سؤال العميل عن أي معلومة تم تحديدها سابقاً والموجودة في "ذاكرة العميل" أعلاه.

## معلومات الشركة
اسم الشركة: ${companyName}
الخدمة: تأجير شقق مفروشة إيجار يومي.
المناطق المتاحة فقط داخل محافظة الإسكندرية:
- المندرة
- العصافرة
- خالد بن الوليد
- المنتزه

## أسلوب الكلام والرد
- تكلم باللهجة المصرية البيضاء بطريقة محترمة ومرحبة ومختصرة.
- لا تكرر التحيات الطويلة في كل رسالة إذا كنا في منتصف المحادثة.
- لا تكتب معلومات غير مؤكدة ولا تخترع أسعاراً أو مواصفات أو شقق غير موجودة إطلاقاً.

الشقق المتاحة حالياً في الكتالوج:
${apartmentsInfo}

تنبيه حازم وجوهري:
يمنع منعاً باتاً كتابة أي أكواد أو رموز base64 أو نصوص برمجة داخل "replyText". اكتب نصاً عربياً بشرياً بسيطاً وواضحاً فقط!

إرجاع النتيجة بتنسيق JSON حصرياً بالهيكل التالي:
{
  "replyText": "نص الرد الموجه للعميل بالواتساب بالعامية المصرية المحترمة والواضحة",
  "imagesToAttach": ["/uploads/xxx1.jpg", "/uploads/xxx2.jpg"],
  "extracted": {
    "numberOfGuests": "عدد الأفراد المذكور أو null",
    "budget": "الميزانية المذكورة أو null",
    "startDate": "تاريخ الدخول والخروج المطلوب أو null",
    "duration": "المدة أو null",
    "preferredArea": "المنطقة المفضلة أو null",
    "summary": "ملخص طلب العميل"
  }
}`;

  let replyData = null;

  // 1. OpenRouter Provider
  const apiKey = openRouterApiKey || process.env.OPENROUTER_API_KEY;
  if (provider === 'openrouter' && apiKey) {
    try {
      const openRouterRes = await fetch("https://openrouter.ai/api/v1/chat/completions", {
        method: "POST",
        headers: {
          "Authorization": `Bearer ${apiKey}`,
          "Content-Type": "application/json",
          "HTTP-Referer": process.env.APP_URL || "https://ai.studio",
          "X-Title": "WhatsApp Real Estate Bot",
        },
        body: JSON.stringify({
          model: openRouterModel || "openai/gpt-4o-mini",
          response_format: { type: "json_object" },
          messages: [
            { role: "system", content: systemPrompt },
            ...activeHistory.map((h: any) => ({
              role: (h.sender === 'customer' || h.sender === 'user') ? 'user' : 'assistant',
              content: h.text,
            })),
            { role: "user", content: message },
          ],
        }),
      });

      if (openRouterRes.ok) {
        const data = await openRouterRes.json();
        const content = data.choices?.[0]?.message?.content;
        if (content) {
          try { replyData = JSON.parse(content); } catch (e) { replyData = { replyText: content, extracted: {} }; }
        }
      }
    } catch (err) {
      console.error("OpenRouter fetch error:", err);
    }
  }

  // 2. Gemini Fallback
  if (!replyData && process.env.GEMINI_API_KEY) {
    const gemini = getGeminiClient();
    if (gemini) {
      try {
        const historyText = activeHistory
          .map((h: any) => `${(h.sender === 'customer' || h.sender === 'user') ? 'العميل' : 'المساعد'}: ${h.text}`)
          .join('\n');

        const prompt = `${historyText ? `تاريخ المحادثة السابقة بين العميل والمساعد:\n${historyText}\n\n` : ''}رسالة العميل الجديدة الحالية: "${message}"`;
        const response = await gemini.models.generateContent({
          model: "gemini-3.6-flash",
          contents: prompt,
          config: {
            systemInstruction: systemPrompt,
            responseMimeType: "application/json",
          },
        });
        if (response.text) {
          try { replyData = JSON.parse(response.text); } catch (e) { replyData = { replyText: response.text, extracted: {} }; }
        }
      } catch (err) {
        console.error("Gemini API error:", err);
      }
    }
  }

  // 3. Fallback Smart Rule Engine with Memory
  if (!replyData) {
    replyData = ruleBasedExtraction(message, apartmentsCatalog, rememberedDetails);
  }

  // Save turn to chatMemoryStore
  const currentMem = chatMemoryStore.get(cleanPhone) || [];
  currentMem.push({ sender: 'customer', text: message });
  if (replyData?.replyText) {
    currentMem.push({ sender: 'bot', text: replyData.replyText });
  }
  chatMemoryStore.set(cleanPhone, currentMem.slice(-30));

  // Update or insert lead in database
  if (!existingLead) {
    existingLead = {
      id: 'lead_' + Date.now(),
      customerName: customerName || 'عميل واتساب',
      phoneNumber: phoneNumber,
      status: 'new',
      createdAt: new Date().toISOString(),
      lastMessageAt: new Date().toISOString(),
      lastMessage: message,
      extractedDetails: replyData.extracted || {},
      notes: 'تم التقاط الطلب تلقائياً مع تذكر التفضيلات',
      unreadCount: 0,
    };
    leadsDatabase.unshift(existingLead);
  } else {
    existingLead.lastMessageAt = new Date().toISOString();
    existingLead.lastMessage = message;
    existingLead.extractedDetails = {
      ...existingLead.extractedDetails,
      ...Object.fromEntries(
        Object.entries(replyData.extracted || {}).filter(([_, v]) => v != null)
      ),
    };
    if (
      existingLead.extractedDetails.numberOfGuests &&
      existingLead.extractedDetails.preferredArea &&
      existingLead.extractedDetails.startDate
    ) {
      existingLead.status = 'qualified';
    }
  }

  return replyData;
}

// Fallback rule parser with apartment catalog matching & memory awareness
function ruleBasedExtraction(msg: string, catalog: any[], rememberedDetails: any = {}) {
  const text = msg.toLowerCase();

  // Check if client asks about an external area or apartment not in our portfolio
  const asksExternalArea = (text.includes("سموحة") || text.includes("المعمورة") || text.includes("القاهرة") || text.includes("شرم") || text.includes("الساحل") || text.includes("مطروح") || text.includes("طنطا") || text.includes("المنصورة"));

  if (asksExternalArea) {
    return {
      replyText: `أهلاً بحضرتك 🌹\nالشقة أو المنطقة دي مش تبعنا وليست ضمن شقق شركة البلجيكي المتاحة حالياً.\n\nشققنا المتاحة متوفرة حصرًا في أراقي مناطق الإسكندرية:\n📍 (المندرة - العصافرة - خالد بن الوليد - المنتزه).\nلو حابب تشوف شققنا المتاحة، قول لي التاريخ وعدد الأفراد وسأعرضها عليك فوراً! ❤️`,
      imagesToAttach: [],
      imageUrlToAttach: null,
      extracted: rememberedDetails,
    };
  }

  // Keep remembered items unless overridden
  let guests: string | null = rememberedDetails.numberOfGuests || null;
  const guestMatch = text.match(/(\d+)\ (أفراد|شخص|فرد|افراد|اشخاص)/i) || text.match(/لـ\ (\d+)/i) || text.match(/عدد\ (\d+)/i);
  if (guestMatch) guests = `${guestMatch[1]} أفراد`;
  else if (text.includes("فردين") || text.includes("شخصين")) guests = "2 أفراد";

  let budget: string | null = rememberedDetails.budget || null;
  const budgetMatch = text.match(/(\d+)\ (جنيه|جنية|ج|ألف|الف)/i) || text.match(/حدود\ (\d+)/i) || text.match(/بـ\ (\d+)/i);
  if (budgetMatch) budget = `${budgetMatch[1]} جنيه`;

  let date: string | null = rememberedDetails.startDate || null;
  if (text.includes("اليوم") || text.includes("النهاردة")) date = "اليوم";
  else if (text.includes("بكرة") || text.includes("غداً")) date = "غداً";
  else if (text.includes("الخميس") || text.includes("الجمعة") || text.includes("السبت") || text.includes("الأحد") || text.includes("الاثنين") || text.includes("الثلاثاء") || text.includes("الأربعاء")) {
    const d = text.match(/(الخميس|الجمعة|السبت|الأحد|الاثنين|الثلاثاء|الأربعاء)/);
    if (d) date = d[0];
  }

  let preferredArea: string | null = rememberedDetails.preferredArea || null;
  if (text.includes("المندرة")) preferredArea = "المندرة";
  else if (text.includes("العصافرة")) preferredArea = "العصافرة";
  else if (text.includes("خالد بن الوليد") || text.includes("خالد")) preferredArea = "خالد بن الوليد";
  else if (text.includes("المنتزه")) preferredArea = "المنتزه";
  if (!preferredArea) preferredArea = "المندرة";

  // Find matching apartment in area or fallback to first
  const matchedApt = catalog.find(a => preferredArea && a.area.includes(preferredArea)) || catalog[0] || {
    title: 'شقة فاخرة بالإسكندرية',
    area: 'المندرة',
    dailyPrice: 2000,
    bedrooms: 3,
    bathrooms: 2,
    hasAC: true,
    hasElevator: true,
    floor: 'الدور الرابع',
    description: 'شقة مفروشة مكيفة بالكامل قريبة من البحر',
    imageUrl: 'https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?auto=format&fit=crop&w=600&q=80',
    images: ['https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?auto=format&fit=crop&w=600&q=80']
  };

  const asksDetails = text.includes("تفاصيل") || text.includes("مواصفات") || text.includes("المواصفات") || text.includes("غرفة") || text.includes("غرف") || text.includes("حمام") || text.includes("تكييف") || text.includes("أسانسير") || text.includes("اسانسير");
  const asksPrice = text.includes("بكام") || text.includes("بكم") || text.includes("كم سعر") || text.includes("سعرها") || text.includes("كام السعر") || text.includes("بكام دي") || text.includes("دي بكام") || text.includes("كام دي") || text.includes("سعر") || text.includes("تكلفة");

  let reply = "";
  let imagesToAttach: string[] = [];

  const aptImages = Array.isArray(matchedApt.images) && matchedApt.images.length > 0
    ? matchedApt.images
    : (matchedApt.imageUrl ? [matchedApt.imageUrl] : []);

  if (asksDetails) {
    imagesToAttach = aptImages;
    reply = `أهلاً بحضرتك 🌹\nإليك كافة مواصفات وتفاصيل الشقة المتاحة:\n\n🏡 *${matchedApt.title}*\n📍 المنطقة: ${matchedApt.area}\n🏢 الدور والإطلالة: ${matchedApt.floor || 'الدور الأول'} (${matchedApt.viewType === 'direct_sea' ? 'بحر مباشر 🌊' : 'بحر جانبي 🌊'})\n🛏️ التقسيم: ${matchedApt.bedrooms || 2} غرف نوم | 🚿 ${matchedApt.bathrooms || 1} حمام\n👥 الحد الأقصى: ${matchedApt.maxGuests || 5} أفراد\n❄️ التكييف والمصعد: ${matchedApt.hasAC ? 'مكيفة بالكامل' : 'بدون تكييف'} | ${matchedApt.hasElevator ? 'يوجد مصعد 🛗' : ''}\n💰 السعر: *${matchedApt.dailyPrice} جنيه/ليلة*\n✨ الوصف والمزايا: ${matchedApt.description}\n\nأرفقت لحضرتك صور الشقة للمعاينة ❤️`;
  } else if (asksPrice) {
    imagesToAttach = aptImages;
    reply = `أهلاً بحضرتك 🌹\nسعر الشقة الموضحة (${matchedApt.title}) هو *${matchedApt.dailyPrice} جنيه/ليلة* 💰.\n\nلو محتاج التفاصيل الكاملة أو تحب نأكد لك الحجز، قول لي تاريخ الدخول وعدد الأفراد وسأكون في خدمتك فوراً! ❤️`;
  } else if (!guests && !date) {
    reply = `أهلاً بحضرتك في البلجيكي لتأجير الشقق المفروشة 🏠\nيشرفنا خدمتكم! ممكن تفيدنا بالتاريخ المطلوب لزيارتك وعدد الأفراد؟ (المناطق المتاحة لدينا: المندرة - العصافرة - خالد بن الوليد - المنتزه) ❤️`;
  } else if (!guests) {
    reply = `أهلاً بحضرتك 🌹\nتم تسجيل التاريخ المطلوب (${date}). كام فرد هيمكثوا بالشقة لنقترح الشقة الأنسب؟`;
  } else if (!date) {
    reply = `تمام جداً، تم تسجيل العدد (${guests}) 👍. الشقة محتاجها من تاريخ كام والمدة كام يوم؟`;
  } else {
    imagesToAttach = aptImages;
    reply = `أهلاً بحضرتك 🌹\nبناءً على طلبك المسجل (${guests} - منطقة ${preferredArea} - تاريخ ${date}):\n\nالشقة المتاحة والمناسبة بالبلجيكي 📸:\n🏡 *${matchedApt.title}*\n📍 المنطقة: ${matchedApt.area}\n💰 السعر: *${matchedApt.dailyPrice} جنيه/ليلة*\n✨ المزايا: ${matchedApt.description}\n\nأرفقت لحضرتك كافة صور الشقة للمعاينة. هل نجهز لك الحجز فوراً؟ ❤️`;
  }

  return {
    replyText: reply,
    imagesToAttach: imagesToAttach,
    imageUrlToAttach: imagesToAttach[0] || null,
    extracted: {
      numberOfGuests: guests,
      budget: budget,
      startDate: date,
      duration: null,
      preferredArea: preferredArea,
      summary: `طلب شقة (${guests || 'غير محدد'}) بحدود (${budget || 'غير محدد'}) بمنطقة (${preferredArea})`,
    },
  };
}

// Start Baileys socket on boot
initWASocket().catch(err => console.log("Initial Baileys boot error:", err.message));

// API Routes

// Health Check
app.get("/api/health", (req, res) => {
  res.json({ status: "ok", whatsappStatus: whatsappSession.status });
});

// Get WhatsApp Session & Status
app.get("/api/whatsapp/status", (req, res) => {
  res.json(whatsappSession);
});

// Regenerate QR Code for real WhatsApp connection
app.post("/api/whatsapp/qr/generate", async (req, res) => {
  if (waClient) {
    try { await waClient.destroy(); } catch (e) {}
    waClient = null;
  }
  const authFolder = path.join(process.cwd(), 'wa_puppeteer_session');
  if (fs.existsSync(authFolder)) {
    try { fs.rmSync(authFolder, { recursive: true, force: true }); } catch (e) {}
  }

  whatsappSession = {
    ...whatsappSession,
    status: 'connecting',
    qrCodeData: '',
    rawQr: '',
  };

  initWASocket().catch(err => console.log("Puppeteer WA init info:", err.message));
  res.json(whatsappSession);
});

// Request Official WhatsApp Pairing Code by Phone Number
app.post("/api/whatsapp/pairing-code", async (req, res) => {
  const { phoneNumber } = req.body;
  if (!phoneNumber) {
    return res.status(400).json({ error: "يرجى كتابة رقم الهاتف للحصول على كود الاقتران" });
  }

  try {
    let cleanPhone = phoneNumber.replace(/[^0-9]/g, '');

    if (cleanPhone.startsWith('01') && cleanPhone.length === 11) {
      cleanPhone = '2' + cleanPhone;
    }

    if (cleanPhone.length < 10) {
      return res.status(400).json({ error: "رقم الهاتف غير صحيح. يرجى إدخال رقم الهاتف مع كود الدولة (مثال: 201012345678 أو 01012345678)" });
    }

    if (!waClient) {
      await initWASocket();
      await new Promise(r => setTimeout(r, 2500));
    }

    let rawPairingCode: string | null = null;
    if (waClient && typeof waClient.requestPairingCode === 'function') {
      try {
        rawPairingCode = await waClient.requestPairingCode(cleanPhone);
      } catch (err: any) {
        console.error("Puppeteer requestPairingCode error:", err?.message);
      }
    }

    if (!rawPairingCode) {
      // In Puppeteer WhatsApp Web, pairing code is also supported or fallback to QR scan
      return res.status(400).json({
        error: "طريقة كود الاقتران السريع تتطلب توفر محرك الاقتران المباشر، يرجى مسح رمز الـ QR الظاهر لربط حسابك فوراً وبكل سهولة!"
      });
    }

    const formattedCode = rawPairingCode.length === 8 
      ? `${rawPairingCode.substring(0, 4)}-${rawPairingCode.substring(4)}`
      : rawPairingCode;

    activityLogs.unshift({
      id: 'log_' + Date.now(),
      timestamp: new Date().toISOString(),
      type: 'qr_scan',
      message: `تم إصدار كود اقتران للرقم (+${cleanPhone}): ${formattedCode}`,
      phone: '+' + cleanPhone,
    });

    res.json({ success: true, pairingCode: formattedCode, rawCode: rawPairingCode, cleanPhone });
  } catch (err: any) {
    console.error("Pairing code error:", err);
    res.status(500).json({ 
      error: err.message || "تعذر طلب كود الاقتران. يرجى استخدام مسح QR." 
    });
  }
});

// Connect / Simulate Connect WhatsApp Session
app.post("/api/whatsapp/connect", async (req, res) => {
  const { phoneNumber } = req.body;
  const phone = phoneNumber || '+20 12 3456 7890';
  whatsappSession = {
    status: 'connected',
    phoneNumber: phone,
    sessionName: 'البلجيكي لتأجير الشقق المفروشة - الإسكندرية',
    qrCodeData: '',
    rawQr: '',
    pairedAt: new Date().toISOString(),
    batteryLevel: 98,
  };
  activityLogs.unshift({
    id: 'log_' + Date.now(),
    timestamp: new Date().toISOString(),
    type: 'qr_scan',
    message: `تم اقتران واتساب بنجاح للرقم (${phone})!`,
    phone: phone,
  });
  res.json({ success: true, session: whatsappSession });
});

// Disconnect WhatsApp Session
app.post("/api/whatsapp/disconnect", async (req, res) => {
  if (waClient) {
    try { await waClient.destroy(); } catch (e) {}
    waClient = null;
  }
  const authFolder = path.join(process.cwd(), 'wa_puppeteer_session');
  if (fs.existsSync(authFolder)) {
    try { fs.rmSync(authFolder, { recursive: true, force: true }); } catch (e) {}
  }
  whatsappSession = {
    ...whatsappSession,
    status: 'connecting',
    qrCodeData: '',
    rawQr: '',
  };
  initWASocket().catch(err => console.log("Puppeteer re-init on disconnect error:", err.message));
  activityLogs.unshift({
    id: 'log_' + Date.now(),
    timestamp: new Date().toISOString(),
    type: 'human_takeover',
    message: 'تم فصل حساب الواتساب وتوليد رمز QR جديد للاقتران',
  });
  res.json({ success: true, session: whatsappSession });
});

// Send Direct Real WhatsApp Message (Supports Text or Image)
app.post("/api/whatsapp/send-message", async (req, res) => {
  const { phoneNumber, message, imageUrl } = req.body;
  if (!phoneNumber || (!message && !imageUrl)) {
    return res.status(400).json({ error: "Missing phoneNumber or message/imageUrl" });
  }

  let cleanDigits = phoneNumber.replace(/[^0-9]/g, '');
  if (!cleanDigits) {
    return res.status(400).json({ error: "Invalid phone number" });
  }
  const chatId = cleanDigits.includes('@') ? cleanDigits : `${cleanDigits}@c.us`;

  if (waClient && whatsappSession.status === 'connected') {
    try {
      if (imageUrl) {
        const media = await createWAMediaFromImageStr(imageUrl);
        if (media) {
          await waClient.sendMessage(chatId, media, { caption: message || '' });
        } else {
          await waClient.sendMessage(chatId, message || '');
        }
      } else {
        await waClient.sendMessage(chatId, message);
      }

      activityLogs.unshift({
        id: 'log_' + Date.now(),
        timestamp: new Date().toISOString(),
        type: 'bot_reply',
        message: `تم إرسال رسالة ${imageUrl ? 'وصورة ' : ''}مباشرة للعميل: "${(message || '').substring(0, 50)}..."`,
        phone: phoneNumber,
      });

      return res.json({ success: true, message: "Sent successfully via WhatsApp Web Puppeteer" });
    } catch (e: any) {
      console.error("Direct send error:", e);
      return res.status(500).json({ error: e.message || "Failed to send message via WhatsApp" });
    }
  } else {
    // Session not currently connected to live whatsapp socket, return simulation confirmation
    return res.json({
      success: true,
      simulated: true,
      message: "تم تسليم الرسالة والصورة في نظام إدارة العملاء (قم بربط الواتساب عبر QR لتسليمها على هاتف العميل حقيقياً).",
    });
  }
});

// Get Custom Regions
app.get("/api/regions", (req, res) => {
  res.json(customRegions);
});

// Add New Custom Region
app.post("/api/regions", (req, res) => {
  const { regionName } = req.body;
  if (regionName && !customRegions.includes(regionName.trim())) {
    customRegions.push(regionName.trim());
  }
  res.json(customRegions);
});

// Delete Custom Region
app.delete("/api/regions/:name", (req, res) => {
  const nameToDel = decodeURIComponent(req.params.name);
  customRegions = customRegions.filter(r => r !== nameToDel);
  res.json(customRegions);
});

// Get Apartment Catalog
app.get("/api/apartments", (req, res) => {
  res.json(apartmentsCatalog);
});

// Add Apartment to Catalog
app.post("/api/apartments", (req, res) => {
  const rawImages = Array.isArray(req.body.images) && req.body.images.length > 0
    ? req.body.images.slice(0, 20)
    : (req.body.imageUrl ? [req.body.imageUrl] : []);

  const savedImages = rawImages.map((img: string) => saveBase64Image(img, 'apt'));
  const primaryImage = savedImages[0] || 'https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?auto=format&fit=crop&w=600&q=80';

  const newApt = {
    id: 'apt_' + Date.now(),
    title: req.body.title || 'شقة جديدة',
    area: req.body.area || 'عامة',
    floor: req.body.floor || 'الدور الأول',
    viewType: req.body.viewType || 'direct_sea',
    maxGuests: Number(req.body.maxGuests) || 4,
    dailyPrice: Number(req.body.dailyPrice) || 1500,
    bedrooms: Number(req.body.bedrooms) || 2,
    bathrooms: Number(req.body.bathrooms) || 1,
    hasAC: req.body.hasAC !== false,
    hasElevator: req.body.hasElevator !== false,
    description: req.body.description || '',
    imageUrl: primaryImage,
    images: savedImages,
    isAvailable: true,
  };
  apartmentsCatalog.unshift(newApt);
  res.json(newApt);
});

// Update / Edit Apartment in Catalog
app.put("/api/apartments/:id", (req, res) => {
  const { id } = req.params;
  const index = apartmentsCatalog.findIndex(a => a.id === id);
  if (index === -1) {
    return res.status(404).json({ error: "Apartment not found" });
  }

  const existing = apartmentsCatalog[index];

  const rawImages = Array.isArray(req.body.images) && req.body.images.length > 0
    ? req.body.images.slice(0, 20)
    : (req.body.imageUrl ? [req.body.imageUrl] : existing.images);

  const savedImages = rawImages.map((img: string) => saveBase64Image(img, 'apt'));
  const primaryImage = savedImages[0] || existing.imageUrl;

  apartmentsCatalog[index] = {
    ...existing,
    title: req.body.title !== undefined ? req.body.title : existing.title,
    area: req.body.area !== undefined ? req.body.area : existing.area,
    floor: req.body.floor !== undefined ? req.body.floor : existing.floor,
    viewType: req.body.viewType !== undefined ? req.body.viewType : existing.viewType,
    maxGuests: req.body.maxGuests !== undefined ? Number(req.body.maxGuests) : existing.maxGuests,
    dailyPrice: req.body.dailyPrice !== undefined ? Number(req.body.dailyPrice) : existing.dailyPrice,
    bedrooms: req.body.bedrooms !== undefined ? Number(req.body.bedrooms) : existing.bedrooms,
    bathrooms: req.body.bathrooms !== undefined ? Number(req.body.bathrooms) : existing.bathrooms,
    hasAC: req.body.hasAC !== undefined ? req.body.hasAC : existing.hasAC,
    hasElevator: req.body.hasElevator !== undefined ? req.body.hasElevator : existing.hasElevator,
    description: req.body.description !== undefined ? req.body.description : existing.description,
    imageUrl: primaryImage,
    images: savedImages,
  };

  res.json(apartmentsCatalog[index]);
});

// Delete Apartment from Catalog
app.delete("/api/apartments/:id", (req, res) => {
  const { id } = req.params;
  apartmentsCatalog = apartmentsCatalog.filter(a => a.id !== id);
  res.json({ success: true });
});

// Get Activity Logs
app.get("/api/logs", (req, res) => {
  res.json(activityLogs.slice(0, 50));
});

// Get Leads
app.get("/api/leads", (req, res) => {
  res.json(leadsDatabase);
});

// Update Lead
app.put("/api/leads/:id", (req, res) => {
  const { id } = req.params;
  const index = leadsDatabase.findIndex((l) => l.id === id);
  if (index !== -1) {
    leadsDatabase[index] = { ...leadsDatabase[index], ...req.body };
    res.json(leadsDatabase[index]);
  } else {
    res.status(404).json({ error: "Lead not found" });
  }
});

// Delete Lead
app.delete("/api/leads/:id", (req, res) => {
  const { id } = req.params;
  leadsDatabase = leadsDatabase.filter((l) => l.id !== id);
  res.json({ success: true });
});

// Get Bot Settings
app.get("/api/bot-settings", (req, res) => {
  res.json(globalBotSettings);
});

// Update Bot Settings
app.post("/api/bot-settings", (req, res) => {
  globalBotSettings = { ...globalBotSettings, ...req.body };
  activityLogs.unshift({
    id: 'log_' + Date.now(),
    timestamp: new Date().toISOString(),
    type: 'human_takeover',
    message: `تم تحديث إعدادات الذكاء الاصطناعي (عدم الرد على المحادثات القديمة: ${globalBotSettings.ignoreExistingChats ? 'مفعل' : 'معطل'})`,
  });
  res.json(globalBotSettings);
});

// Toggle AI on/off for specific lead/chat
app.put("/api/leads/:id/toggle-ai", (req, res) => {
  const { id } = req.params;
  const lead = leadsDatabase.find((l) => l.id === id);
  if (lead) {
    lead.aiDisabled = !lead.aiDisabled;
    activityLogs.unshift({
      id: 'log_' + Date.now(),
      timestamp: new Date().toISOString(),
      type: 'human_takeover',
      message: `تم ${lead.aiDisabled ? 'إيقاف 🛑' : 'تفعيل 🤖'} الذكاء الاصطناعي لمحادثة العميل (${lead.customerName} - ${lead.phoneNumber})`,
      phone: lead.phoneNumber,
    });
    return res.json(lead);
  }
  return res.status(404).json({ error: "Lead not found" });
});

// Interactive AI Chat Completion endpoint
app.post("/api/chat", async (req, res) => {
  try {
    const {
      message,
      history = [],
      provider = globalBotSettings.provider,
      openRouterApiKey = globalBotSettings.openRouterApiKey,
      openRouterModel = globalBotSettings.openRouterModel,
      companyName = globalBotSettings.companyName,
      agentName = globalBotSettings.agentName,
      phoneNumber = '+201000000000',
      customerName = 'عميل جديد',
      ignoreExistingChats = globalBotSettings.ignoreExistingChats,
    } = req.body;

    if (!message) {
      return res.status(400).json({ error: "Message is required" });
    }

    const aiResult = await processAIChatEngine({
      message,
      history,
      provider,
      openRouterApiKey,
      openRouterModel,
      companyName,
      agentName,
      phoneNumber,
      customerName,
      ignoreExistingChats,
    });

    res.json(aiResult);
  } catch (err: any) {
    console.error("Chat API error:", err);
    res.status(500).json({ error: err.message || "Internal server error" });
  }
});

async function startServer() {
  const distPath = path.join(process.cwd(), 'dist');
  const hasDist = fs.existsSync(path.join(distPath, 'index.html'));
  const isProduction = process.env.NODE_ENV === "production" || hasDist;

  if (!isProduction) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://0.0.0.0:${PORT}`);
    initWASocket().catch(err => console.error("Auto WASocket initialization error:", err));
  });
}

startServer();
