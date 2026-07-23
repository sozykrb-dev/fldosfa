export type AIProvider = 'gemini' | 'openrouter';

export type LeadStatus = 'new' | 'contacted' | 'qualified' | 'booked' | 'cancelled';

export interface ExtractedLeadDetails {
  numberOfGuests?: string | null;
  budget?: string | null;
  startDate?: string | null;
  duration?: string | null;
  preferredArea?: string | null;
  summary?: string | null;
}

export interface Lead {
  id: string;
  customerName: string;
  phoneNumber: string;
  status: LeadStatus;
  createdAt: string;
  lastMessageAt: string;
  lastMessage: string;
  extractedDetails: ExtractedLeadDetails;
  notes?: string;
  unreadCount?: number;
  aiDisabled?: boolean;
}

export interface ChatMessage {
  id: string;
  sender: 'customer' | 'bot' | 'human_agent';
  text: string;
  timestamp: string;
  imageUrl?: string;
  imagesToAttach?: string[];
  extractedInfo?: ExtractedLeadDetails;
}

export interface BotSettings {
  provider: AIProvider;
  openRouterApiKey: string;
  openRouterModel: string;
  agentName: string;
  companyName: string;
  systemPrompt: string;
  autoReply: boolean;
  welcomeMessage: string;
  humanTakeover: boolean;
  minBudget: number;
  ignoreExistingChats?: boolean;
}

export interface Apartment {
  id: string;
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
  imageUrl: string;
  images?: string[];
  isAvailable: boolean;
}

export interface WhatsAppSession {
  status: 'disconnected' | 'qr_ready' | 'connecting' | 'connected';
  phoneNumber: string;
  qrCodeData: string;
  rawQr?: string;
  pairedAt?: string;
  batteryLevel?: number;
  sessionName: string;
}

export interface ActivityLog {
  id: string;
  timestamp: string;
  type: 'incoming_msg' | 'bot_reply' | 'qr_scan' | 'lead_captured' | 'human_takeover';
  message: string;
  phone?: string;
}
