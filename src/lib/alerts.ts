/**
 * Transactional Alert Client for Digital Pen Tech
 * Integrates email, SMS, and pre-formatted WhatsApp transactional alerts.
 */

export interface AlertLogItem {
  id: string;
  recipient: string;
  channel: 'email' | 'sms' | 'whatsapp';
  alertType: string;
  title: string;
  body: string;
  status: 'delivered' | 'simulated';
  timestamp: string;
  details?: string;
  whatsAppUrl?: string;
}

export interface AlertsConfig {
  status: string;
  termiiConfigured: boolean;
  sendgridConfigured: boolean;
  officialWhatsApp: string;
  activeChannels: string[];
  totalDispatched: number;
}

export async function fetchAlertsConfig(): Promise<AlertsConfig> {
  try {
    const res = await fetch('/api/alerts/config');
    if (!res.ok) throw new Error('Alerts config unavailable');
    return (await res.json()) as AlertsConfig;
  } catch {
    return {
      status: 'offline',
      termiiConfigured: false,
      sendgridConfigured: false,
      officialWhatsApp: '2348069256356',
      activeChannels: ['email', 'sms', 'whatsapp'],
      totalDispatched: 0,
    };
  }
}

import { auth } from './firebase';

async function getAuthHeader(): Promise<Record<string, string>> {
  try {
    const token = await auth.currentUser?.getIdToken();
    return token ? { Authorization: `Bearer ${token}` } : {};
  } catch {
    return {};
  }
}

export async function fetchAlertsHistory(): Promise<AlertLogItem[]> {
  try {
    const authHeader = await getAuthHeader();
    const res = await fetch('/api/alerts/history', {
      headers: { ...authHeader },
    });
    if (!res.ok) return [];
    const data = (await res.json()) as { alerts: AlertLogItem[] };
    return data.alerts || [];
  } catch {
    return [];
  }
}

export async function dispatchTransactionalAlert(payload: {
  recipientEmail?: string;
  recipientPhone?: string;
  recipientName: string;
  alertType:
    | 'quotation_received'
    | 'quotation_accepted'
    | 'milestone_completed'
    | 'payment_confirmed'
    | 'verification_decision'
    | 'service_moderation'
    | 'test_alert';
  title: string;
  body: string;
  actionUrl?: string;
}): Promise<{ success: boolean; alertId?: string; whatsAppUrl?: string }> {
  try {
    const authHeader = await getAuthHeader();
    const res = await fetch('/api/alerts/send', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...authHeader,
      },
      body: JSON.stringify(payload),
    });
    if (!res.ok) {
      console.warn('Alert dispatch returned non-200:', res.status);
      return { success: false };
    }
    return (await res.json()) as { success: boolean; alertId?: string; whatsAppUrl?: string };
  } catch (err) {
    console.warn('Alert dispatch failed gracefully:', err);
    return { success: false };
  }
}

export async function triggerTestAlert(params: {
  email?: string;
  phone?: string;
  alertType: string;
}): Promise<{ success: boolean; log?: AlertLogItem }> {
  try {
    const authHeader = await getAuthHeader();
    const res = await fetch('/api/alerts/test', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...authHeader,
      },
      body: JSON.stringify(params),
    });
    return (await res.json()) as { success: boolean; log?: AlertLogItem };
  } catch {
    return { success: false };
  }
}

export function formatWhatsAppAlertUrl(phone: string, title: string, body: string): string {
  const clean = phone.replace(/[^0-9]/g, '');
  const target = clean.startsWith('0') ? '234' + clean.slice(1) : clean || '2348069256356';
  const text = encodeURIComponent(
    `*Digital Pen Tech Alert*\n\n*${title}*\n\n${body}\n\n_Official Support: https://wa.me/2348069256356_`
  );
  return `https://wa.me/${target}?text=${text}`;
}
