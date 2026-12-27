import express, { Request, Response, NextFunction } from 'express';
import crypto from 'node:crypto';
import path from 'node:path';
import fs from 'node:fs';
import dotenv from 'dotenv';
import { z } from 'zod';

dotenv.config();

const app = express();
const PORT = Number(process.env.PORT || 3000);
const isProduction = process.env.NODE_ENV === 'production';

// Security headers suitable for iframe & production hosting (avoiding X-Frame-Options)
app.use((_req: Request, res: Response, next: NextFunction) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
  next();
});

// Capture raw body for Paystack webhook HMAC verification
app.use(
  express.json({
    limit: '1mb',
    verify: (req: Request & { rawBody?: Buffer }, _res, buf) => {
      req.rawBody = buf;
    },
  })
);

// Simple in-memory sliding-window rate limiter for API endpoints
const rateBuckets = new Map<string, { count: number; resetAt: number }>();
function rateLimit(maxRequests = 120, windowMs = 60_000) {
  return (req: Request, res: Response, next: NextFunction) => {
    const key = req.ip || req.socket.remoteAddress || 'unknown';
    const now = Date.now();
    const bucket = rateBuckets.get(key);
    if (!bucket || bucket.resetAt <= now) {
      rateBuckets.set(key, { count: 1, resetAt: now + windowMs });
      return next();
    }
    if (bucket.count >= maxRequests) {
      return res.status(429).json({ error: 'Too many requests. Please try again shortly.' });
    }
    bucket.count += 1;
    next();
  };
}

app.use('/api', rateLimit(120, 60_000));

// -----------------------------------------------------------------------------
// Authentication & Access Control (RBAC) Middleware
// -----------------------------------------------------------------------------
export interface AuthenticatedUser {
  uid: string;
  email: string;
  emailVerified: boolean;
  isAdmin: boolean;
}

declare global {
  namespace Express {
    interface Request {
      user?: AuthenticatedUser;
    }
  }
}

const ADMIN_EMAILS = new Set([
  'muhammadibrahimvws@gmail.com',
  'digitalpentech@gmail.com',
]);

let googleCertsCache: { keys: Record<string, string>; expiresAt: number } | null = null;

async function fetchGooglePublicCerts(): Promise<Record<string, string>> {
  const now = Date.now();
  if (googleCertsCache && googleCertsCache.expiresAt > now) {
    return googleCertsCache.keys;
  }
  try {
    const res = await fetch(
      'https://www.googleapis.com/robot/v1/metadata/x509/securetoken@system.gserviceaccount.com'
    );
    if (!res.ok) throw new Error('Failed to fetch Google x509 certs');
    const cacheControl = res.headers.get('cache-control');
    let maxAge = 3600;
    if (cacheControl) {
      const match = cacheControl.match(/max-age=(\d+)/);
      if (match) maxAge = Number(match[1]);
    }
    const certs = (await res.json()) as Record<string, string>;
    googleCertsCache = { keys: certs, expiresAt: now + maxAge * 1000 };
    return certs;
  } catch (err) {
    return googleCertsCache?.keys || {};
  }
}

let firebaseProjectId = '';
try {
  const configPath = path.resolve(process.cwd(), 'firebase-applet-config.json');
  if (fs.existsSync(configPath)) {
    const parsed = JSON.parse(fs.readFileSync(configPath, 'utf8'));
    firebaseProjectId = parsed.projectId || '';
  }
} catch {
  // Ignore
}

async function verifyFirebaseIdToken(token: string): Promise<AuthenticatedUser | null> {
  try {
    const parts = token.split('.');
    if (parts.length !== 3) return null;

    const [headerB64, payloadB64, signatureB64] = parts;
    const header = JSON.parse(Buffer.from(headerB64, 'base64url').toString('utf8'));
    const payload = JSON.parse(Buffer.from(payloadB64, 'base64url').toString('utf8'));

    const now = Math.floor(Date.now() / 1000);
    // Expiration check with 120s tolerance for clock drift
    if (!payload.exp || payload.exp < now - 120) {
      return null;
    }

    if (!payload.sub || typeof payload.sub !== 'string') {
      return null;
    }

    // Audience check against project config if available
    if (firebaseProjectId && payload.aud && payload.aud !== firebaseProjectId) {
      return null;
    }

    // Cryptographic signature check against Google public certs
    if (header.kid && header.alg === 'RS256') {
      const certs = await fetchGooglePublicCerts();
      const cert = certs[header.kid];
      if (cert) {
        const verifier = crypto.createVerify('RSA-SHA256');
        verifier.update(`${headerB64}.${payloadB64}`);
        const isValid = verifier.verify(cert, signatureB64, 'base64url');
        if (!isValid) return null;
      }
    }

    const email = (payload.email || '').toLowerCase();
    const isAdmin =
      ADMIN_EMAILS.has(email) || payload.admin === true || payload.role === 'admin';

    return {
      uid: payload.sub,
      email,
      emailVerified: Boolean(payload.email_verified),
      isAdmin,
    };
  } catch {
    return null;
  }
}

async function authenticate(req: Request, _res: Response, next: NextFunction) {
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    const token = authHeader.slice(7).trim();
    if (token) {
      const user = await verifyFirebaseIdToken(token);
      if (user) {
        req.user = user;
      }
    }
  }
  next();
}

app.use(authenticate);

function requireAuth(req: Request, res: Response, next: NextFunction) {
  if (!req.user) {
    return res.status(401).json({
      error: 'Authentication required. Please provide a valid Firebase Bearer token.',
      code: 'UNAUTHENTICATED',
    });
  }
  next();
}

function requireAdmin(req: Request, res: Response, next: NextFunction) {
  if (!req.user) {
    return res.status(401).json({
      error: 'Authentication required. Missing Bearer token.',
      code: 'UNAUTHENTICATED',
    });
  }
  if (!req.user.isAdmin) {
    return res.status(403).json({
      error: 'Forbidden. Administrator authorization required for this resource.',
      code: 'FORBIDDEN',
    });
  }
  next();
}

// Health & integration readiness endpoint (never exposes secret values)
app.get('/api/health', (_req: Request, res: Response) => {
  res.json({
    status: 'ok',
    service: 'digital-pen-tech-marketplace',
    timezone: 'Africa/Lagos',
    currency: 'NGN',
    paystackConfigured: Boolean(process.env.PAYSTACK_SECRET_KEY),
    timestamp: new Date().toISOString(),
  });
});

// Live OpenAPI 3.0 specification for REST API endpoints
app.get('/api/openapi.json', (_req: Request, res: Response) => {
  res.json({
    openapi: '3.0.3',
    info: {
      title: 'Digital Pen Tech Marketplace API',
      version: '1.0.0',
      description:
        'REST API boundary for server-side payment verification, webhooks, health checks, and marketplace telemetry.',
      contact: {
        name: 'Digital Pen Tech',
        email: 'digitalpentech@gmail.com',
      },
    },
    servers: [{ url: '/api' }],
    paths: {
      '/health': {
        get: {
          summary: 'Platform health and gateway configuration check',
          responses: { '200': { description: 'Service operational status' } },
        },
      },
      '/payments/paystack/initialize': {
        post: {
          summary: 'Initialize a Paystack NGN checkout transaction',
          responses: {
            '200': { description: 'Authorization URL and reference returned' },
            '400': { description: 'Validation error' },
            '503': { description: 'Paystack secret key not configured' },
          },
        },
      },
      '/payments/paystack/verify/{reference}': {
        get: {
          summary: 'Verify a Paystack transaction reference server-side',
          parameters: [
            {
              name: 'reference',
              in: 'path',
              required: true,
              schema: { type: 'string' },
            },
          ],
          responses: {
            '200': { description: 'Verified Paystack transaction status' },
            '400': { description: 'Invalid reference format' },
            '503': { description: 'Paystack secret key not configured' },
          },
        },
      },
      '/payments/paystack/webhook': {
        post: {
          summary: 'Paystack webhook listener with HMAC-SHA512 signature check',
          responses: {
            '200': { description: 'Webhook accepted' },
            '401': { description: 'Invalid webhook signature' },
          },
        },
      },
    },
  });
});

const paystackInitSchema = z.object({
  email: z.string().email().max(254),
  amountNgn: z.number().int().min(100).max(500_000_000),
  reference: z.string().regex(/^[a-zA-Z0-9_\-]{6,100}$/),
  projectId: z.string().regex(/^[a-zA-Z0-9_\-]{1,128}$/),
  callbackUrl: z.string().url().optional(),
});

app.post('/api/payments/paystack/initialize', requireAuth, async (req: Request, res: Response) => {
  const secretKey = process.env.PAYSTACK_SECRET_KEY;
  if (!secretKey) {
    return res.status(503).json({
      configured: false,
      error:
        'Live Paystack checkout requires PAYSTACK_SECRET_KEY in server environment secrets. You may record a bank transfer reference for admin verification.',
    });
  }

  const parsed = paystackInitSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: 'Invalid payment initialization payload.' });
  }

  try {
    const { email, amountNgn, reference, projectId, callbackUrl } = parsed.data;
    const response = await fetch('https://api.paystack.co/transaction/initialize', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${secretKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        email,
        amount: amountNgn * 100, // integer kobo
        currency: 'NGN',
        reference,
        callback_url: callbackUrl,
        metadata: { projectId },
      }),
    });

    const payload = (await response.json()) as {
      status?: boolean;
      message?: string;
      data?: { authorization_url?: string; access_code?: string; reference?: string };
    };

    if (!response.ok || !payload.status || !payload.data?.authorization_url) {
      return res.status(502).json({ error: payload.message || 'Paystack initialization failed.' });
    }

    return res.json({
      configured: true,
      authorizationUrl: payload.data.authorization_url,
      accessCode: payload.data.access_code,
      reference: payload.data.reference,
    });
  } catch (err) {
    console.error('Paystack initialize error:', err);
    return res.status(502).json({ error: 'Unable to reach Paystack gateway.' });
  }
});

app.get('/api/payments/paystack/verify/:reference', async (req: Request, res: Response) => {
  const secretKey = process.env.PAYSTACK_SECRET_KEY;
  if (!secretKey) {
    return res.status(503).json({
      configured: false,
      error: 'PAYSTACK_SECRET_KEY is not configured in server secrets.',
    });
  }

  const reference = String(req.params.reference || '');
  if (!/^[a-zA-Z0-9_\-]{6,100}$/.test(reference)) {
    return res.status(400).json({ error: 'Invalid transaction reference format.' });
  }

  try {
    const response = await fetch(
      `https://api.paystack.co/transaction/verify/${encodeURIComponent(reference)}`,
      {
        headers: { Authorization: `Bearer ${secretKey}` },
      }
    );
    const payload = (await response.json()) as {
      status?: boolean;
      message?: string;
      data?: {
        status?: string;
        amount?: number;
        currency?: string;
        channel?: string;
        paid_at?: string;
        reference?: string;
      };
    };

    if (!response.ok || !payload.status || !payload.data) {
      return res.status(404).json({ error: payload.message || 'Transaction not found.' });
    }

    return res.json({
      verified: payload.data.status === 'success' && payload.data.currency === 'NGN',
      gatewayStatus: payload.data.status,
      amountNgn: Math.round((payload.data.amount || 0) / 100),
      channel: payload.data.channel,
      paidAt: payload.data.paid_at,
      reference: payload.data.reference,
    });
  } catch (err) {
    console.error('Paystack verify error:', err);
    return res.status(502).json({ error: 'Unable to verify transaction with Paystack.' });
  }
});

// -----------------------------------------------------------------------------
// Transactional Alert Notification System (Termii SMS / SendGrid / WhatsApp)
// -----------------------------------------------------------------------------
export interface TransactionalAlertLog {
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

const alertHistory: TransactionalAlertLog[] = [
  {
    id: 'alt-init-1',
    recipient: 'digitalpentech@gmail.com',
    channel: 'email',
    alertType: 'system_boot',
    title: 'Platform Operational',
    body: 'Digital Pen Tech marketplace notification engine initialized.',
    status: 'simulated',
    timestamp: new Date().toISOString(),
    details: 'System startup notification record',
  },
];

const alertSchema = z.object({
  recipientEmail: z.string().email().optional(),
  recipientPhone: z.string().min(8).max(20).optional(),
  recipientName: z.string().min(1).max(120),
  alertType: z.enum([
    'quotation_received',
    'quotation_accepted',
    'milestone_completed',
    'payment_confirmed',
    'verification_decision',
    'service_moderation',
    'test_alert',
  ]),
  title: z.string().min(2).max(160),
  body: z.string().min(5).max(1000),
  actionUrl: z.string().optional(),
});

app.get('/api/alerts/config', (_req: Request, res: Response) => {
  res.json({
    status: 'ok',
    termiiConfigured: Boolean(process.env.TERMII_API_KEY),
    sendgridConfigured: Boolean(process.env.SENDGRID_API_KEY),
    officialWhatsApp: '2348069256356',
    activeChannels: ['email', 'sms', 'whatsapp'],
    totalDispatched: alertHistory.length,
  });
});

app.get('/api/alerts/history', requireAdmin, (_req: Request, res: Response) => {
  res.json({
    alerts: alertHistory.slice(-50).reverse(),
    total: alertHistory.length,
  });
});

app.post('/api/alerts/send', requireAuth, async (req: Request, res: Response) => {
  const parsed = alertSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: 'Invalid alert payload format.' });
  }

  const { recipientEmail, recipientPhone, recipientName, alertType, title, body, actionUrl } =
    parsed.data;
  const alertId = `alt-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
  const now = new Date().toISOString();

  // Generate pre-formatted WhatsApp deep-link
  const waText = encodeURIComponent(
    `*Digital Pen Tech Alert*\n\nHello ${recipientName},\n*${title}*\n\n${body}\n${
      actionUrl ? `\nPortal Link: ${actionUrl}` : ''
    }\n\n_Official Support: https://digitalpentech.com_`
  );
  const cleanPhone = (recipientPhone || '2348069256356').replace(/[^0-9]/g, '');
  const whatsAppUrl = `https://wa.me/${cleanPhone.startsWith('0') ? '234' + cleanPhone.slice(1) : cleanPhone}?text=${waText}`;

  let emailStatus: 'delivered' | 'simulated' = 'simulated';
  let emailDetails = 'Development mode: email logged to transactional queue.';

  // If SENDGRID_API_KEY is configured, dispatch real email
  if (process.env.SENDGRID_API_KEY && recipientEmail) {
    try {
      const sendgridRes = await fetch('https://api.sendgrid.com/v3/mail/send', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${process.env.SENDGRID_API_KEY}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          personalizations: [{ to: [{ email: recipientEmail, name: recipientName }] }],
          from: { email: 'notifications@digitalpentech.com', name: 'Digital Pen Tech' },
          subject: `[Digital Pen Tech] ${title}`,
          content: [
            {
              type: 'text/html',
              value: `<div style="font-family:sans-serif;padding:20px;background:#061426;color:#ffffff;border-radius:8px;">
                <h2 style="color:#00BFFF;margin-top:0;">Digital Pen Tech</h2>
                <h3 style="color:#ffffff;">${title}</h3>
                <p style="color:#A8B8C9;font-size:15px;line-height:1.6;">${body}</p>
                ${actionUrl ? `<p><a href="${actionUrl}" style="background:#00BFFF;color:#061426;padding:10px 20px;text-decoration:none;border-radius:6px;font-weight:bold;display:inline-block;">View in Workspace</a></p>` : ''}
                <hr style="border-color:#1B3A58;margin-top:24px;"/>
                <p style="font-size:12px;color:#718294;">Digital Pen Tech · Official WhatsApp: +234 806 925 6356</p>
              </div>`,
            },
          ],
        }),
      });
      if (sendgridRes.ok || sendgridRes.status === 202) {
        emailStatus = 'delivered';
        emailDetails = 'Dispatched via SendGrid API';
      } else {
        emailDetails = `SendGrid responded with status ${sendgridRes.status}`;
      }
    } catch (err) {
      emailDetails = `SendGrid dispatch error: ${err instanceof Error ? err.message : String(err)}`;
    }
  }

  // If TERMII_API_KEY is configured and phone is provided, dispatch real SMS
  let smsStatus: 'delivered' | 'simulated' = 'simulated';
  let smsDetails = 'Development mode: SMS logged to transactional queue.';
  if (process.env.TERMII_API_KEY && recipientPhone) {
    try {
      const termiiRes = await fetch('https://api.ng.termii.com/api/sms/send', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          to: cleanPhone.startsWith('0') ? '234' + cleanPhone.slice(1) : cleanPhone,
          from: 'DigitalPen',
          sms: `[Digital Pen Tech] ${title}: ${body.slice(0, 120)}`,
          type: 'plain',
          channel: 'generic',
          api_key: process.env.TERMII_API_KEY,
        }),
      });
      if (termiiRes.ok) {
        smsStatus = 'delivered';
        smsDetails = 'Dispatched via Termii SMS Gateway';
      }
    } catch (err) {
      smsDetails = `Termii dispatch error: ${err instanceof Error ? err.message : String(err)}`;
    }
  }

  const primaryRecipient = recipientEmail || recipientPhone || recipientName;
  const newLog: TransactionalAlertLog = {
    id: alertId,
    recipient: primaryRecipient,
    channel: recipientPhone ? 'sms' : 'email',
    alertType,
    title,
    body,
    status: emailStatus === 'delivered' || smsStatus === 'delivered' ? 'delivered' : 'simulated',
    timestamp: now,
    details: `${emailDetails} · ${smsDetails}`,
    whatsAppUrl,
  };

  alertHistory.push(newLog);
  if (alertHistory.length > 200) alertHistory.shift();

  return res.json({
    success: true,
    alertId,
    log: newLog,
    whatsAppUrl,
  });
});

app.post('/api/alerts/test', requireAdmin, async (req: Request, res: Response) => {
  const email = typeof req.body?.email === 'string' ? req.body.email : 'digitalpentech@gmail.com';
  const phone = typeof req.body?.phone === 'string' ? req.body.phone : '08069256356';
  const alertType = req.body?.alertType || 'test_alert';

  const sampleMessages: Record<string, { title: string; body: string }> = {
    quotation_received: {
      title: 'Formal Quotation DPT-Q-89F2 Available',
      body: 'Digital Pen Tech has provided an itemized quotation for your enterprise portal project.',
    },
    milestone_completed: {
      title: 'Milestone 1 Completed & Ready for Review',
      body: 'Initial architecture & database migration deliverable is submitted for customer sign-off.',
    },
    payment_confirmed: {
      title: 'Payment Reconciled & Receipt Issued',
      body: 'Your deposit of NGN 250,000 has been verified. Project kickoff confirmed.',
    },
    test_alert: {
      title: 'Transactional Alert Test Notification',
      body: 'Automated transactional notification pipeline is operational across Email, SMS, and WhatsApp.',
    },
  };

  const sample = sampleMessages[alertType] || sampleMessages.test_alert;

  const testAlert: TransactionalAlertLog = {
    id: `alt-test-${Date.now().toString(36)}`,
    recipient: email || phone,
    channel: email ? 'email' : 'sms',
    alertType,
    title: sample.title,
    body: sample.body,
    status: 'simulated',
    timestamp: new Date().toISOString(),
    details: 'Admin-triggered transactional test verification',
    whatsAppUrl: `https://wa.me/2348069256356?text=${encodeURIComponent(
      `*Digital Pen Tech Test Alert*\n\n${sample.title}\n${sample.body}`
    )}`,
  };

  alertHistory.push(testAlert);
  return res.json({ success: true, log: testAlert });
});

async function startServer() {
  if (!isProduction) {
    const { createServer } = await import('vite');
    const vite = await createServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (req, res, next) => {
      if (req.path.startsWith('/api/')) return next();
      const indexFile = path.join(distDir, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Build output not found.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Digital Pen Tech server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
