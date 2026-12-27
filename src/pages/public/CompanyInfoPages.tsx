import React, { useEffect, useState } from 'react';
import { CheckCircle2, Mail, MessageCircle } from 'lucide-react';
import { useMarketplace } from '../../context/MarketplaceContext';
import { submitContactMessage } from '../../lib/firestoreRepo';
import { OFFICIAL_CONTACT } from '../../lib/seedData';
import { contactFormSchema } from '../../types/marketplace';

export const AboutPage: React.FC = () => {
  const { navigate } = useMarketplace();
  return (
    <div className="max-w-[1100px] mx-auto px-4 sm:px-6 lg:px-10 py-12 space-y-10">
      <div className="space-y-4 border-b border-[#1B3A58] pb-8">
        <p className="text-xs font-mono text-[#00BFFF]">About Digital Pen Tech</p>
        <h1 className="font-display text-3xl sm:text-4xl font-bold text-white">
          Engineering the Future of Practical Digital Infrastructure
        </h1>
        <p className="text-base text-[#A8B8C9] leading-relaxed">
          Digital Pen Tech operates both as a dedicated software engineering studio and as a
          structured digital services marketplace serving businesses, institutions, and builders
          across Nigeria.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-[#0D223A] border border-[#1B3A58] rounded-xl p-6 space-y-3">
          <h2 className="font-display text-lg font-bold text-white">Direct Engineering Studio</h2>
          <p className="text-sm text-[#A8B8C9] leading-relaxed">
            Our flagship engineering practice delivers web application development, mobile app
            development, custom enterprise/school software, business automation systems, database
            design &amp; management, CBT / exam systems, UI/UX design, final-year project
            development, and project documentation &amp; technical support.
          </p>
        </div>
        <div className="bg-[#0D223A] border border-[#1B3A58] rounded-xl p-6 space-y-3">
          <h2 className="font-display text-lg font-bold text-white">Multi-Vendor Marketplace</h2>
          <p className="text-sm text-[#A8B8C9] leading-relaxed">
            Independent Nigerian software developers and registered digital agencies publish vetted
            service listings, receive structured project enquiries, submit itemised NGN quotations,
            and manage milestone delivery inside one unified platform.
          </p>
        </div>
      </div>

      <div className="bg-[#0D223A] border border-[#1B3A58] rounded-xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <h3 className="font-display text-base font-bold text-white">Ready to collaborate?</h3>
          <p className="text-sm text-[#A8B8C9]">
            Contact {OFFICIAL_CONTACT.email} or WhatsApp {OFFICIAL_CONTACT.whatsappDisplay}.
          </p>
        </div>
        <button
          type="button"
          onClick={() => navigate({ page: 'contact' })}
          className="px-5 py-2.5 rounded-lg text-sm font-semibold text-[#061426] bg-[#00BFFF] hover:bg-[#19C8FF] shrink-0 cursor-pointer"
        >
          Contact Us
        </button>
      </div>
    </div>
  );
};

export const ContactPage: React.FC = () => {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [submittedId, setSubmittedId] = useState('');
  const [submittedSummary, setSubmittedSummary] = useState<{ name: string; subject: string } | null>(
    null
  );

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    const parsed = contactFormSchema.safeParse({ name, email, subject, message });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message || 'Please check your input fields.');
      return;
    }
    setSubmitting(true);
    try {
      const id = await submitContactMessage(parsed.data);
      setSubmittedSummary({ name: parsed.data.name, subject: parsed.data.subject });
      setSubmittedId(id);
      setName('');
      setEmail('');
      setSubject('');
      setMessage('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to send message.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-[1100px] mx-auto px-4 sm:px-6 lg:px-10 py-12 grid grid-cols-1 lg:grid-cols-12 gap-8">
      <div className="lg:col-span-5 space-y-6">
        <div className="space-y-2">
          <p className="text-xs font-mono text-[#00BFFF]">Direct Contact</p>
          <h1 className="font-display text-3xl font-bold text-white">Contact Digital Pen Tech</h1>
          <p className="text-sm text-[#A8B8C9] leading-relaxed">
            Reach our engineering and marketplace support desk for custom software proposals,
            enterprise CBT deployments, or provider verification assistance.
          </p>
        </div>

        <div className="bg-[#0D223A] border border-[#1B3A58] rounded-xl p-6 space-y-4 text-sm">
          <div className="flex items-start gap-3">
            <Mail className="w-5 h-5 text-[#00BFFF] shrink-0 mt-0.5" />
            <div>
              <div className="text-xs text-[#A8B8C9]">Official Email</div>
              <a
                href={`mailto:${OFFICIAL_CONTACT.email}`}
                className="text-white font-medium hover:text-[#00BFFF]"
              >
                {OFFICIAL_CONTACT.email}
              </a>
            </div>
          </div>

          <div className="flex items-start gap-3">
            <MessageCircle className="w-5 h-5 text-[#20C997] shrink-0 mt-0.5" />
            <div>
              <div className="text-xs text-[#A8B8C9]">Official WhatsApp</div>
              <a
                href={OFFICIAL_CONTACT.whatsappHref}
                target="_blank"
                rel="noopener noreferrer"
                className="text-white font-mono font-medium hover:text-[#00BFFF]"
              >
                {OFFICIAL_CONTACT.whatsappDisplay}
              </a>
            </div>
          </div>

          <div className="pt-3 border-t border-[#1B3A58] text-xs text-[#A8B8C9]">
            Operating Region: {OFFICIAL_CONTACT.market} · Timezone: {OFFICIAL_CONTACT.timezone}
          </div>
        </div>
      </div>

      <div className="lg:col-span-7 bg-[#0D223A] border border-[#1B3A58] rounded-xl p-6 sm:p-8">
        {submittedId ? (
          <div className="py-8 space-y-3">
            <div className="flex items-center gap-2 text-[#20C997]">
              <CheckCircle2 className="w-6 h-6" />
              <h2 className="font-display text-xl font-bold text-white">Message Received</h2>
            </div>
            <p className="text-sm text-[#A8B8C9]">
              Reference <span className="font-mono text-white">{submittedId}</span> has been logged
              with the Digital Pen Tech administration desk.
            </p>
            <div className="flex flex-wrap items-center gap-3 pt-1">
              <a
                href={`${OFFICIAL_CONTACT.whatsappHref}?text=${encodeURIComponent(
                  `Hello Digital Pen Tech, I just submitted an enquiry (Ref: ${submittedId})${
                    submittedSummary ? ` regarding "${submittedSummary.subject}" from ${submittedSummary.name}` : ''
                  }.`
                )}`}
                target="_blank"
                rel="noopener noreferrer"
                className="px-4 py-2 rounded-lg text-xs font-semibold text-white bg-[#20C997]/20 border border-[#20C997]/60 hover:bg-[#20C997]/30 inline-flex items-center gap-1.5"
              >
                <MessageCircle className="w-3.5 h-3.5 text-[#20C997]" />
                Follow Up on WhatsApp ({OFFICIAL_CONTACT.whatsappDisplay})
              </a>
              <button
                type="button"
                onClick={() => {
                  setSubmittedId('');
                  setSubmittedSummary(null);
                }}
                className="px-4 py-2 rounded-lg text-xs font-semibold text-[#061426] bg-[#00BFFF] cursor-pointer"
              >
                Send Another Message
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <h2 className="font-display text-xl font-bold text-white">Send an Enquiry</h2>
            {error && (
              <div className="p-3 rounded-lg bg-[#EF5350]/10 border border-[#EF5350]/40 text-xs text-[#EF5350]">
                {error}
              </div>
            )}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-[#A8B8C9] mb-1.5">Full Name</label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-lg bg-[#061426] border border-[#1B3A58] text-sm text-white focus:border-[#00BFFF] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#A8B8C9] mb-1.5">Email</label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-lg bg-[#061426] border border-[#1B3A58] text-sm text-white focus:border-[#00BFFF] focus:outline-none"
                />
              </div>
            </div>
            <div>
              <label className="block text-xs font-medium text-[#A8B8C9] mb-1.5">Subject</label>
              <input
                type="text"
                required
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-lg bg-[#061426] border border-[#1B3A58] text-sm text-white focus:border-[#00BFFF] focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#A8B8C9] mb-1.5">Message</label>
              <textarea
                rows={4}
                required
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-lg bg-[#061426] border border-[#1B3A58] text-sm text-white focus:border-[#00BFFF] focus:outline-none"
              />
            </div>
            <button
              type="submit"
              disabled={submitting}
              className="px-6 py-2.5 rounded-lg text-sm font-semibold text-[#061426] bg-[#00BFFF] hover:bg-[#19C8FF] disabled:opacity-60 cursor-pointer"
            >
              {submitting ? 'Sending...' : 'Submit Message'}
            </button>
          </form>
        )}
      </div>
    </div>
  );
};

export const FaqPage: React.FC = () => {
  const items = [
    {
      q: 'How do I engage Digital Pen Tech directly versus an independent provider?',
      a: 'Digital Pen Tech maintains an official flagship profile in the directory and publishes direct services across all nine official engineering solutions. You can request quotations from Digital Pen Tech or compare independent providers side by side.',
    },
    {
      q: 'What currency and payment methods are supported?',
      a: 'All marketplace services, quotations, invoices, and payouts are denominated in Nigerian Naira (NGN). Live gateway checkout integrates with Paystack when server credentials are configured, alongside verified bank transfer reconciliation.',
    },
    {
      q: 'How does Final-Year Project Mentoring maintain academic integrity?',
      a: 'We provide architecture consultation, technical tutoring, debugging coaching, documentation guidance, and defence preparation. We do not facilitate academic misrepresentation or ghost-submission of student work.',
    },
    {
      q: 'Who can publish reviews?',
      a: 'Only authenticated customers whose booked project has reached completed status can submit one verified review for that project.',
    },
  ];
  return (
    <div className="max-w-[960px] mx-auto px-4 sm:px-6 lg:px-10 py-12 space-y-6">
      <h1 className="font-display text-3xl font-bold text-white">Frequently Asked Questions</h1>
      <div className="space-y-4">
        {items.map((item, idx) => (
          <div key={idx} className="bg-[#0D223A] border border-[#1B3A58] rounded-xl p-6 space-y-2">
            <h2 className="font-display text-base font-bold text-white">{item.q}</h2>
            <p className="text-sm text-[#A8B8C9] leading-relaxed">{item.a}</p>
          </div>
        ))}
      </div>
    </div>
  );
};

export const PrivacyPage: React.FC = () => (
  <div className="max-w-[960px] mx-auto px-4 sm:px-6 lg:px-10 py-12 space-y-5 text-sm text-[#A8B8C9] leading-relaxed">
    <h1 className="font-display text-3xl font-bold text-white">Privacy Policy</h1>
    <p>
      Digital Pen Tech processes user account, project, and transaction data in alignment with the
      Nigeria Data Protection Act (NDPA).
    </p>
    <p>
      Personally identifiable information such as email addresses, phone numbers, provider
      verification identifiers, and financial records are isolated behind server-enforced access
      rules and are never exposed publicly in the marketplace directory.
    </p>
    <p>
      For data deletion or privacy requests, contact{' '}
      <a href={`mailto:${OFFICIAL_CONTACT.email}`} className="text-[#00BFFF] underline">
        {OFFICIAL_CONTACT.email}
      </a>
      .
    </p>
  </div>
);

export const TermsPage: React.FC = () => (
  <div className="max-w-[960px] mx-auto px-4 sm:px-6 lg:px-10 py-12 space-y-5 text-sm text-[#A8B8C9] leading-relaxed">
    <h1 className="font-display text-3xl font-bold text-white">Terms & Conditions</h1>
    <p>
      Marketplace providers are responsible for accurate representation of capabilities, timely
      milestone delivery, and adherence to agreed quotation scope and revision policies.
    </p>
    <p>
      Disputes between customers and providers are reviewed by Digital Pen Tech administrators via
      the structured Dispute Resolution panel using recorded project milestones, messages, and
      payment logs.
    </p>
  </div>
);

export const ApiDocsPage: React.FC = () => {
  const [spec, setSpec] = useState<string>('Loading OpenAPI specification...');
  useEffect(() => {
    fetch('/api/openapi.json')
      .then((r) => r.json())
      .then((data) => setSpec(JSON.stringify(data, null, 2)))
      .catch(() => setSpec('Unable to load /api/openapi.json'));
  }, []);
  return (
    <div className="max-w-[1100px] mx-auto px-4 sm:px-6 lg:px-10 py-12 space-y-4">
      <h1 className="font-display text-2xl sm:text-3xl font-bold text-white">
        REST API & OpenAPI 3.0 Specification
      </h1>
      <p className="text-sm text-[#A8B8C9]">
        Live server specification served from <code className="font-mono text-[#00BFFF]">/api/openapi.json</code>.
      </p>
      <pre className="bg-[#0D223A] border border-[#1B3A58] rounded-xl p-5 text-xs font-mono text-[#EAF4FF] overflow-x-auto max-h-[540px]">
        {spec}
      </pre>
    </div>
  );
};
