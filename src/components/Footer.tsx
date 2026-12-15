import { FormEvent, useState } from 'react';
import {
  CheckCircle2,
  Download,
  Globe,
  Instagram,
  Linkedin,
  Mail,
  MapPin,
  Phone,
  Youtube,
} from 'lucide-react';
import { PageRoute, PolicyType } from '../types/roamora';
import { useStore } from '../context/StoreContext';
import { RoamoraLogo } from './RoamoraLogo';

interface FooterProps {
  onNavigate: (page: PageRoute) => void;
  onSelectDestination: (destinationId: string) => void;
  onOpenPolicy: (policy: PolicyType) => void;
}

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function Footer({ onNavigate, onSelectDestination, onOpenPolicy }: FooterProps) {
  const { addNewsletterEmail, allDestinations, siteSettings } = useStore();
  const [email, setEmail] = useState('');
  const [error, setError] = useState('');
  const [subscribed, setSubscribed] = useState(false);
  const [downloadingPdf, setDownloadingPdf] = useState(false);
  const [pdfError, setPdfError] = useState('');

  const handleDownloadReport = async () => {
    if (downloadingPdf) return;
    setDownloadingPdf(true);
    setPdfError('');
    try {
      const res = await fetch('/api/download-report-pdf');
      if (!res.ok) throw new Error('Could not fetch PDF');
      const contentType = res.headers.get('content-type') || '';
      if (!contentType.includes('application/pdf')) {
        throw new Error('Unexpected response format');
      }
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'ROAMORA_Project_Documentation_With_Screenshots.pdf';
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 10000);
    } catch {
      setPdfError('Download failed. Try refreshing the preview and clicking again.');
    } finally {
      setDownloadingPdf(false);
    }
  };

  const handleSubscribe = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!EMAIL_PATTERN.test(email.trim())) {
      setError('Enter a valid email address.');
      return;
    }
    setError('');
    addNewsletterEmail(email.trim().toLowerCase());
    setSubscribed(true);
    setEmail('');
  };

  return (
    <footer className="bg-[#153C35] dark:bg-[#091210] text-[#F7F5EF] border-t border-transparent dark:border-white/10">
      <div className="max-w-7xl mx-auto px-5 sm:px-8 pt-16 pb-12">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-10 lg:gap-8 pb-14 border-b border-white/15">
          {/* Brand column */}
          <div className="lg:col-span-4 space-y-4">
            <button
              type="button"
              onClick={() => onNavigate('home')}
              className="cursor-pointer"
              aria-label="ROAMORA Home"
            >
              <RoamoraLogo variant="light" size="sm" />
            </button>
            <p className="font-display italic text-sm text-[#D8C7A7]">
              Find Your Escape. Discover Your World.
            </p>
            <p className="text-sm text-[#F7F5EF]/80 leading-relaxed max-w-sm">
              ROAMORA brings domestic and international destination guides, illustrative travel
              packages, stay categories, regional cuisines, interactive 3D scenes, and AI planning
              tools into one thoughtful platform.
            </p>
            <p className="text-xs text-[#D8C7A7]/90 leading-relaxed pt-1">
              Academic MCA Website Project — packages, indicative prices, and stay concepts are
              illustrative only.
            </p>
            <div className="pt-1">
              <button
                type="button"
                onClick={handleDownloadReport}
                disabled={downloadingPdf}
                className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium rounded-lg bg-white/10 hover:bg-[#D98254] text-[#F7F5EF] border border-white/20 transition-colors cursor-pointer disabled:opacity-60"
              >
                <Download className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>{downloadingPdf ? 'Preparing PDF…' : 'Download Project Report (PDF)'}</span>
              </button>
              {pdfError && <p className="mt-1.5 text-xs text-[#F6B28B]">{pdfError}</p>}
            </div>
          </div>

          {/* Quick links */}
          <div className="lg:col-span-2 space-y-3">
            <h3 className="font-sans text-sm font-semibold text-[#D8C7A7]">Quick Links</h3>
            <ul className="space-y-2 text-sm text-[#F7F5EF]/80">
              {[
                { label: 'Home', page: 'home' as PageRoute },
                { label: 'Hidden Gems', page: 'destinations' as PageRoute },
                { label: 'Explore Map & Routes', page: 'explore-map' as PageRoute },
                { label: 'Travel Packages', page: 'packages' as PageRoute },
                { label: 'Bus Bookings & Pay', page: 'bus-bookings' as PageRoute },
                { label: 'AI Travel Studio', page: 'ai-studio' as PageRoute },
                { label: '3D Explorer', page: 'explore-3d' as PageRoute },
                { label: 'Stay & Accommodation', page: 'stay' as PageRoute },
                { label: 'Food & Experiences', page: 'food' as PageRoute },
                { label: 'Custom Trip Planning', page: 'plan' as PageRoute },
                { label: 'Saved Trips (Demo)', page: 'saved' as PageRoute },
                { label: 'Travel Journal', page: 'journal' as PageRoute },
                { label: 'Admin Console (Demo)', page: 'admin' as PageRoute },
                { label: 'About Us', page: 'about' as PageRoute },
                { label: 'FAQs', page: 'faq' as PageRoute },
                { label: 'Contact Us', page: 'contact' as PageRoute },
              ].map((link) => (
                <li key={link.page}>
                  <button
                    type="button"
                    onClick={() => onNavigate(link.page)}
                    className="hover:text-white hover:underline underline-offset-4 transition-colors cursor-pointer text-left"
                  >
                    {link.label}
                  </button>
                </li>
              ))}
            </ul>
          </div>

          {/* Destinations */}
          <div className="lg:col-span-3 grid grid-cols-2 gap-6">
            <div className="space-y-3">
              <h3 className="font-sans text-sm font-semibold text-[#D8C7A7]">Domestic India</h3>
              <ul className="space-y-2 text-sm text-[#F7F5EF]/80">
                {allDestinations
                  .filter((d) => d.region === 'Domestic')
                  .slice(0, 8)
                  .map((dest) => (
                    <li key={dest.id}>
                      <button
                        type="button"
                        onClick={() => onSelectDestination(dest.id)}
                        className="hover:text-white hover:underline underline-offset-4 transition-colors cursor-pointer text-left"
                      >
                        {dest.name}
                      </button>
                    </li>
                  ))}
              </ul>
            </div>

            <div className="space-y-3">
              <h3 className="font-sans text-sm font-semibold text-[#D8C7A7]">International</h3>
              <ul className="space-y-2 text-sm text-[#F7F5EF]/80">
                {allDestinations
                  .filter((d) => d.region === 'International')
                  .slice(0, 6)
                  .map((dest) => (
                    <li key={dest.id}>
                      <button
                        type="button"
                        onClick={() => onSelectDestination(dest.id)}
                        className="hover:text-white hover:underline underline-offset-4 transition-colors cursor-pointer text-left"
                      >
                        {dest.name}
                      </button>
                    </li>
                  ))}
                <li className="pt-2 text-xs text-[#F7F5EF]/55">
                  Upcoming: Dubai · Singapore · Thailand
                </li>
              </ul>
            </div>
          </div>

          {/* Contact details + Newsletter */}
          <div className="lg:col-span-3 space-y-5">
            <div className="space-y-3">
              <h3 className="font-sans text-sm font-semibold text-[#D8C7A7]">Contact Us</h3>
              <ul className="space-y-2 text-xs text-[#F7F5EF]/85 leading-relaxed">
                <li>
                  <a
                    href={`mailto:${siteSettings.contactEmail}`}
                    className="inline-flex items-center gap-2 hover:text-white hover:underline underline-offset-4 break-all"
                  >
                    <Mail className="w-3.5 h-3.5 text-[#D98254] shrink-0" aria-hidden="true" />
                    <span>{siteSettings.contactEmail}</span>
                  </a>
                </li>
                <li>
                  <a
                    href={`tel:${siteSettings.contactPhone.replace(/[^+\d]/g, '')}`}
                    className="inline-flex items-center gap-2 hover:text-white hover:underline underline-offset-4 tabular-nums"
                  >
                    <Phone className="w-3.5 h-3.5 text-[#D98254] shrink-0" aria-hidden="true" />
                    <span>{siteSettings.contactPhone}</span>
                  </a>
                </li>
                <li className="inline-flex items-center gap-2 text-[#F7F5EF]/80">
                  <MapPin className="w-3.5 h-3.5 text-[#D98254] shrink-0" aria-hidden="true" />
                  <span>{siteSettings.contactCity}</span>
                </li>
              </ul>
              <div className="flex items-center gap-2 pt-1.5" aria-label="Social media channels">
                {[
                  { label: 'Instagram (coming soon)', Icon: Instagram },
                  { label: 'YouTube (coming soon)', Icon: Youtube },
                  { label: 'LinkedIn (coming soon)', Icon: Linkedin },
                  { label: 'Community Portal (coming soon)', Icon: Globe },
                ].map(({ label, Icon }) => (
                  <button
                    key={label}
                    type="button"
                    onClick={() => onNavigate('contact')}
                    title={label}
                    aria-label={label}
                    className="w-8 h-8 inline-flex items-center justify-center rounded-lg bg-white/10 hover:bg-[#D98254] text-[#F7F5EF] transition-colors cursor-pointer"
                  >
                    <Icon className="w-4 h-4" aria-hidden="true" />
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-2 pt-2 border-t border-white/10">
              <h3 className="font-sans text-sm font-semibold text-[#F7F5EF]">Newsletter</h3>
              {subscribed ? (
                <p className="flex items-center gap-2 text-xs text-[#D8C7A7]">
                  <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>Subscribed locally for this demonstration.</span>
                </p>
              ) : (
                <form onSubmit={handleSubscribe} noValidate className="space-y-2">
                  <div className="flex gap-2">
                    <label htmlFor="footer-newsletter" className="sr-only">
                      Email address
                    </label>
                    <input
                      id="footer-newsletter"
                      type="email"
                      value={email}
                      onChange={(e) => {
                        setEmail(e.target.value);
                        if (error) setError('');
                      }}
                      placeholder="Your email address"
                      className="min-w-0 flex-1 px-3 py-2 text-xs rounded-lg bg-white/10 border border-white/20 text-white placeholder:text-white/55 focus:bg-white/15 focus:border-[#D98254]"
                    />
                    <button
                      type="submit"
                      className="px-3.5 py-2 text-xs font-medium rounded-lg bg-[#D98254] text-white hover:bg-[#C57044] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      Join
                    </button>
                  </div>
                  {error && <p className="text-xs text-[#F6B28B]">{error}</p>}
                </form>
              )}
            </div>
          </div>
        </div>

        <div className="pt-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-[#F7F5EF]/70">
          <p>© {new Date().getFullYear()} ROAMORA. Academic demonstration project. All rights reserved.</p>
          <div className="flex flex-wrap items-center gap-5">
            <button
              type="button"
              onClick={() => onOpenPolicy('privacy')}
              className="hover:text-white underline-offset-4 hover:underline cursor-pointer"
            >
              Privacy Policy
            </button>
            <button
              type="button"
              onClick={() => onOpenPolicy('terms')}
              className="hover:text-white underline-offset-4 hover:underline cursor-pointer"
            >
              Terms &amp; Conditions
            </button>
            <button
              type="button"
              onClick={() => onOpenPolicy('cancellation')}
              className="hover:text-white underline-offset-4 hover:underline cursor-pointer"
            >
              Cancellation Policy
            </button>
          </div>
        </div>
      </div>
    </footer>
  );
}
