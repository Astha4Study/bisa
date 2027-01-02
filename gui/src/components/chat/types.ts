import type { WhatsAppPayload } from "@/components/WhatsAppCard";

export interface Step {
  id: string;
  agent: string;
  tool?: string;
  tujuan: string;
  status: string;
  hasil?: string;
}

export type FeedbackPesan = "like" | "dislike";

export interface Turn {
  id: number;
  userText: string;
  reply: string;
  steps: Step[];
  selesai: boolean;
  error?: string;
  needsApproval?: boolean;
  actionLabel?: string;
  whatsapp?: WhatsAppPayload;
  feedback?: FeedbackPesan;
  durasiMs?: number;
  convId?: string;
}
