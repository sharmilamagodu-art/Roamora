import { FormEvent, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Globe,
  Instagram,
  Linkedin,
  Mail,
  MapPin,
  Phone,
  Youtube,
} from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { SavedContactMessage } from '../types/roamora';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const CONTACT_STORAGE_KEY = 'roamora_contact_messages_v1';

interface ContactErrors {
  name?: string;
  email?: string;
  phone?: string;
  subject?: string;
  message?: string;
}

export function ContactPage() {
  const { notifyOutboxEmail, siteSettings } = useStore();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [errors, setErrors] = useState<ContactErrors>({});
  const [submitted, setSubmitted] = useState(false);
  const [socialNotice, setSocialNotice] = useState('');

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const next: ContactErrors = {};
    if (name.trim().length < 2) next.name = 'Please enter your name.';
    if (!EMAIL_PATTERN.test(email.trim())) next.email = 'Please enter a valid email address.';
    if (phone.trim() && phone.replace(/\D/g, '').length < 7) {
      next.phone = 'Enter a valid phone number or leave blank.';
    }
    if (subject.trim().length < 3) next.subject = 'Please add a short subject.';
    if (message.trim().length < 12) {
      next.message = 'Please enter a message (at least 12 characters).';
    }

    if (Object.keys(next).length > 0) {
      setErrors(next);
      return;
    }

    setErrors({});
    const entry: SavedContactMessage = {
      id: `MSG-${Date.now().toString().slice(-6)}`,
      submittedAt: new Date().toLocaleString(),
      name: name.trim(),
      email: email.trim(),
      phone: phone.trim(),
      subject: subject.trim(),
      message: message.trim(),
    };

    try {
      const existing = JSON.parse(
        localStorage.getItem(CONTACT_STORAGE_KEY) ?? '[]',
      ) as SavedContactMessage[];
      localStorage.setItem(CONTACT_STORAGE_KEY, JSON.stringify([entry, ...existing]));
    } catch {
      // Ignore storage failures
    }

    notifyOutboxEmail({
      to: entry.email,
      orderNumber: entry.id,
      subject: `Contact Message Received — "${entry.subject}" (${entry.id})`,
      body: `Dear ${entry.name},\n\nThank you for contacting ROAMORA. Your message (${entry.id}) regarding "${entry.subject}" has been received by our Bangalore travel desk.\n\n— ROAMORA Support`,
      category: 'notice',
    });

    setSubmitted(true);
  };

  const reset = () => {
    setName('');
    setEmail('');
    setPhone('');
    setSubject('');
    setMessage('');
    setErrors({});
    setSubmitted(false);
  };

  return (
    <div className="pb-24">
      <section className="bg-[#153C35] text-[#F7F5EF] py-16 sm:py-24">
        <div className="max-w-6xl mx-auto px-5 sm:px-8 space-y-4">
          <p className="text-sm text-[#D8C7A7]">Contact Us</p>
          <h1 className="text-4xl sm:text-5xl font-semibold text-white">
            We would love to hear from you.
          </h1>
          <p className="text-base sm:text-lg text-[#F7F5EF]/80 max-w-2xl leading-relaxed">
            Reach out with general questions, feedback, or destination queries. For multi-day
            itineraries, use the Custom Trip Planning form.
          </p>
        </div>
      </section>

      <div className="max-w-6xl mx-auto px-5 sm:px-8 pt-12 grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
        <aside className="lg:col-span-5 space-y-6">
          <div className="bg-white dark:bg-[#15221F] border border-[#153C35]/12 dark:border-white/12 rounded-xl p-6 sm:p-8 space-y-5">
            <div className="space-y-1">
              <h2 className="text-xl font-semibold text-[#153C35] dark:text-[#D8C7A7]">
                Business Contact Details
              </h2>
              <p className="text-xs text-[#202522]/65 dark:text-[#EEF1ED]/65">
                Reach our Bangalore travel coordination desk for destination, homestay, or package
                enquiries.
              </p>
            </div>

            <dl className="space-y-4 text-sm border-t border-[#153C35]/10 dark:border-white/10 pt-4">
              <div>
                <dt className="text-xs text-[#202522]/55 dark:text-[#EEF1ED]/55">Business email</dt>
                <dd className="mt-1">
                  <a
                    href={`mailto:${siteSettings.contactEmail}`}
                    className="inline-flex items-center gap-2 font-medium text-[#153C35] dark:text-[#D8C7A7] hover:text-[#D98254] break-all"
                  >
                    <Mail className="w-4 h-4 text-[#D98254] shrink-0" aria-hidden="true" />
                    <span>{siteSettings.contactEmail}</span>
                  </a>
                </dd>
              </div>
              <div>
                <dt className="text-xs text-[#202522]/55 dark:text-[#EEF1ED]/55">Business phone</dt>
                <dd className="mt-1">
                  <a
                    href={`tel:${siteSettings.contactPhone.replace(/[^+\d]/g, '')}`}
                    className="inline-flex items-center gap-2 font-medium text-[#153C35] dark:text-[#D8C7A7] hover:text-[#D98254] tabular-nums"
                  >
                    <Phone className="w-4 h-4 text-[#D98254] shrink-0" aria-hidden="true" />
                    <span>{siteSettings.contactPhone}</span>
                  </a>
                </dd>
              </div>
              <div>
                <dt className="text-xs text-[#202522]/55 dark:text-[#EEF1ED]/55">Business address</dt>
                <dd className="inline-flex items-center gap-2 text-[#202522]/85 dark:text-[#EEF1ED]/85 mt-1 font-medium">
                  <MapPin className="w-4 h-4 text-[#D98254] shrink-0" aria-hidden="true" />
                  <span>{siteSettings.contactCity}</span>
                </dd>
              </div>
              <div>
                <dt className="text-xs text-[#202522]/55 dark:text-[#EEF1ED]/55">Social media</dt>
                <dd className="mt-2 space-y-2">
                  <div className="flex items-center gap-2.5">
                    {[
                      { name: 'Instagram', Icon: Instagram },
                      { name: 'YouTube', Icon: Youtube },
                      { name: 'LinkedIn', Icon: Linkedin },
                      { name: 'Web', Icon: Globe },
                    ].map(({ name: channel, Icon }) => (
                      <button
                        key={channel}
                        type="button"
                        onClick={() =>
                          setSocialNotice(`ROAMORA ${channel} page is coming soon. Reach us directly by email or phone above.`)
                        }
                        aria-label={`${channel} (coming soon)`}
                        title={`${channel} (coming soon)`}
                        className="w-10 h-10 inline-flex items-center justify-center rounded-lg bg-[#F7F5EF] dark:bg-[#0E1715] border border-[#153C35]/15 dark:border-white/15 text-[#153C35] dark:text-[#D8C7A7] hover:border-[#D98254] hover:text-[#D98254] transition-colors cursor-pointer"
                      >
                        <Icon className="w-4 h-4" aria-hidden="true" />
                      </button>
                    ))}
                  </div>
                  {socialNotice && (
                    <p className="text-xs text-[#D98254]">{socialNotice}</p>
                  )}
                </dd>
              </div>
            </dl>
          </div>
        </aside>

        <div className="lg:col-span-7">
          {submitted ? (
            <div
              role="status"
              aria-live="polite"
              className="bg-white dark:bg-[#15221F] border-2 border-[#153C35] rounded-2xl p-8 sm:p-10 space-y-5"
            >
              <div className="flex items-center gap-2.5 text-[#153C35] dark:text-[#D8C7A7]">
                <CheckCircle2 className="w-6 h-6 text-[#D98254]" aria-hidden="true" />
                <h2 className="text-2xl font-semibold">Message submitted</h2>
              </div>
              <p className="text-sm sm:text-base text-[#202522]/80 dark:text-[#EEF1ED]/80 leading-relaxed">
                Thank you for contacting ROAMORA, <strong>{name}</strong>. Your message regarding{' '}
                <strong>“{subject}”</strong> has been saved locally in this demonstration preview.
              </p>
              <button
                type="button"
                onClick={reset}
                className="px-4 py-2.5 text-sm font-medium text-[#153C35] dark:text-[#D8C7A7] border border-[#153C35]/25 dark:border-white/22 rounded-lg hover:bg-[#F7F5EF] dark:hover:bg-[#1C2F2B] cursor-pointer"
              >
                Send Another Message
              </button>
            </div>
          ) : (
            <form
              onSubmit={handleSubmit}
              noValidate
              className="bg-white dark:bg-[#15221F] border border-[#153C35]/12 dark:border-white/12 rounded-2xl p-6 sm:p-8 space-y-5"
            >
              <h2 className="text-2xl font-semibold text-[#153C35] dark:text-[#D8C7A7]">Send a Message</h2>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label htmlFor="c-name" className="block text-sm font-medium text-[#202522] dark:text-[#EEF1ED]">
                    Name *
                  </label>
                  <input
                    id="c-name"
                    type="text"
                    value={name}
                    onChange={(e) => {
                      setName(e.target.value);
                      if (errors.name) setErrors((p) => ({ ...p, name: undefined }));
                    }}
                    placeholder="Your full name"
                    className={`w-full px-3.5 py-2.5 text-sm bg-[#F7F5EF] dark:bg-[#0E1715] border rounded-lg focus:bg-white dark:bg-[#15221F] ${
                      errors.name ? 'border-[#991B1B]' : 'border-[#153C35]/20 dark:border-white/18 focus:border-[#153C35]'
                    }`}
                  />
                  {errors.name && (
                    <p className="flex items-center gap-1 text-xs text-[#991B1B] dark:text-[#FCA5A5]">
                      <AlertCircle className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>{errors.name}</span>
                    </p>
                  )}
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="c-email" className="block text-sm font-medium text-[#202522] dark:text-[#EEF1ED]">
                    Email *
                  </label>
                  <input
                    id="c-email"
                    type="email"
                    value={email}
                    onChange={(e) => {
                      setEmail(e.target.value);
                      if (errors.email) setErrors((p) => ({ ...p, email: undefined }));
                    }}
                    placeholder="you@example.com"
                    className={`w-full px-3.5 py-2.5 text-sm bg-[#F7F5EF] dark:bg-[#0E1715] border rounded-lg focus:bg-white dark:bg-[#15221F] ${
                      errors.email ? 'border-[#991B1B]' : 'border-[#153C35]/20 dark:border-white/18 focus:border-[#153C35]'
                    }`}
                  />
                  {errors.email && (
                    <p className="flex items-center gap-1 text-xs text-[#991B1B] dark:text-[#FCA5A5]">
                      <AlertCircle className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>{errors.email}</span>
                    </p>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label htmlFor="c-phone" className="block text-sm font-medium text-[#202522] dark:text-[#EEF1ED]">
                    Phone number
                  </label>
                  <input
                    id="c-phone"
                    type="tel"
                    value={phone}
                    onChange={(e) => {
                      setPhone(e.target.value);
                      if (errors.phone) setErrors((p) => ({ ...p, phone: undefined }));
                    }}
                    placeholder="+91 98000 00000"
                    className={`w-full px-3.5 py-2.5 text-sm bg-[#F7F5EF] dark:bg-[#0E1715] border rounded-lg focus:bg-white dark:bg-[#15221F] ${
                      errors.phone ? 'border-[#991B1B]' : 'border-[#153C35]/20 dark:border-white/18 focus:border-[#153C35]'
                    }`}
                  />
                  {errors.phone && (
                    <p className="flex items-center gap-1 text-xs text-[#991B1B] dark:text-[#FCA5A5]">
                      <AlertCircle className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>{errors.phone}</span>
                    </p>
                  )}
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="c-subject" className="block text-sm font-medium text-[#202522] dark:text-[#EEF1ED]">
                    Subject *
                  </label>
                  <input
                    id="c-subject"
                    type="text"
                    value={subject}
                    onChange={(e) => {
                      setSubject(e.target.value);
                      if (errors.subject) setErrors((p) => ({ ...p, subject: undefined }));
                    }}
                    placeholder="Destination question or feedback"
                    className={`w-full px-3.5 py-2.5 text-sm bg-[#F7F5EF] dark:bg-[#0E1715] border rounded-lg focus:bg-white dark:bg-[#15221F] ${
                      errors.subject ? 'border-[#991B1B]' : 'border-[#153C35]/20 dark:border-white/18 focus:border-[#153C35]'
                    }`}
                  />
                  {errors.subject && (
                    <p className="flex items-center gap-1 text-xs text-[#991B1B] dark:text-[#FCA5A5]">
                      <AlertCircle className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>{errors.subject}</span>
                    </p>
                  )}
                </div>
              </div>

              <div className="space-y-1.5">
                <label htmlFor="c-msg" className="block text-sm font-medium text-[#202522] dark:text-[#EEF1ED]">
                  Message *
                </label>
                <textarea
                  id="c-msg"
                  rows={5}
                  value={message}
                  onChange={(e) => {
                    setMessage(e.target.value);
                    if (errors.message) setErrors((p) => ({ ...p, message: undefined }));
                  }}
                  placeholder="Write your message here..."
                  className={`w-full px-3.5 py-2.5 text-sm bg-[#F7F5EF] dark:bg-[#0E1715] border rounded-lg focus:bg-white dark:bg-[#15221F] resize-y ${
                    errors.message ? 'border-[#991B1B]' : 'border-[#153C35]/20 dark:border-white/18 focus:border-[#153C35]'
                  }`}
                />
                {errors.message && (
                  <p className="flex items-center gap-1 text-xs text-[#991B1B] dark:text-[#FCA5A5]">
                    <AlertCircle className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>{errors.message}</span>
                  </p>
                )}
              </div>

              <button
                type="submit"
                className="px-6 py-3 text-sm font-medium text-white bg-[#153C35] rounded-lg hover:bg-[#0F2C27] transition-colors cursor-pointer"
              >
                Submit Message
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
