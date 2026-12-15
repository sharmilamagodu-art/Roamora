import { useState } from 'react';
import {
  ChevronDown,
  Globe,
  Menu,
  Moon,
  PackageSearch,
  Search,
  Shield,
  ShoppingBag,
  Sun,
  User,
  X,
} from 'lucide-react';
import { PageRoute } from '../types/roamora';
import { RoamoraLogo } from './RoamoraLogo';
import { useStore } from '../context/StoreContext';
import { CURRENCY_LIST, type CurrencyCode } from '../lib/currency';

interface NavbarProps {
  currentPage: PageRoute;
  onNavigate: (page: PageRoute) => void;
  onOpenSearch: () => void;
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
}

const PRIMARY_LINKS: { label: string; page: PageRoute }[] = [
  { label: 'Hidden Gems', page: 'destinations' },
  { label: 'Explore Map', page: 'explore-map' },
  { label: 'Packages', page: 'packages' },
  { label: 'AI Studio', page: 'ai-studio' },
  { label: '3D Explorer', page: 'explore-3d' },
];

const MORE_LINKS: { label: string; page: PageRoute }[] = [
  { label: 'Home', page: 'home' },
  { label: 'Stay & Accommodation', page: 'stay' },
  { label: 'Food & Local Cuisine', page: 'food' },
  { label: 'Custom Trip Enquiry', page: 'plan' },
  { label: 'Travel Journal', page: 'journal' },
  { label: 'Bus Bookings & Pay', page: 'bus-bookings' },
  { label: 'View Cart Page', page: 'cart' },
  { label: 'Track Order', page: 'track-order' },
  { label: 'Account & Saved Trips', page: 'account' },
  { label: 'Admin Console (Demo)', page: 'admin' },
  { label: 'About Us', page: 'about' },
  { label: 'FAQs', page: 'faq' },
  { label: 'Contact Us', page: 'contact' },
];

const ALL_MOBILE_LINKS: { label: string; page: PageRoute }[] = [
  { label: 'Home', page: 'home' },
  { label: 'Hidden Gems Directory', page: 'destinations' },
  { label: 'Explore Map & Routes', page: 'explore-map' },
  { label: 'Travel Packages', page: 'packages' },
  { label: 'AI Travel Studio', page: 'ai-studio' },
  { label: '3D Relief Explorer', page: 'explore-3d' },
  { label: 'Stay & Accommodation', page: 'stay' },
  { label: 'Food & Local Cuisine', page: 'food' },
  { label: 'Custom Trip & Itinerary', page: 'plan' },
  { label: 'Bus Bookings & Pay', page: 'bus-bookings' },
  { label: 'Trip Cart', page: 'cart' },
  { label: 'Track Order', page: 'track-order' },
  { label: 'Account & My Orders', page: 'account' },
  { label: 'Travel Journal', page: 'journal' },
  { label: 'Admin Console (Demo)', page: 'admin' },
  { label: 'About Us', page: 'about' },
  { label: 'FAQs', page: 'faq' },
  { label: 'Contact Us', page: 'contact' },
];

export function Navbar({
  currentPage,
  onNavigate,
  onOpenSearch,
  theme,
  onToggleTheme,
}: NavbarProps) {
  const { cartCount, setCartOpen, user, isAdmin, currency, setCurrency } = useStore();
  const [showAnnouncement, setShowAnnouncement] = useState(true);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [moreOpen, setMoreOpen] = useState(false);

  const handleLinkClick = (page: PageRoute) => {
    setMobileOpen(false);
    setMoreOpen(false);
    onNavigate(page);
  };

  const isLinkActive = (page: PageRoute) =>
    currentPage === page ||
    (page === 'destinations' && currentPage === 'destination-detail') ||
    (page === 'account' && currentPage === 'saved');

  return (
    <>
      {showAnnouncement && (
        <div className="no-print bg-[#0F2C27] dark:bg-[#060D0B] text-[#F7F5EF] border-b border-white/10">
          <div className="max-w-7xl mx-auto px-4 sm:px-8 py-1.5 flex items-center justify-between gap-4 text-[11px] sm:text-xs">
            <p className="truncate mx-auto text-center tracking-wide text-[#F7F5EF]/90">
              30 Curated Destinations · Friday Departures Dec 2026 – Mar 2027 · Academic MCA Website Project, illustrative prices
            </p>
            <button
              type="button"
              onClick={() => setShowAnnouncement(false)}
              aria-label="Dismiss announcement"
              className="text-[#F7F5EF]/75 hover:text-white p-1 shrink-0 cursor-pointer"
            >
              <X className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          </div>
        </div>
      )}

      <header className="no-print sticky top-0 z-40 bg-[#153C35] dark:bg-[#091210] text-[#F7F5EF] border-b border-white/15 shadow-sm transition-colors">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => handleLinkClick('home')}
            className="text-left cursor-pointer focus-visible:rounded-md shrink-0"
            aria-label="ROAMORA Home"
          >
            <RoamoraLogo variant="light" size="sm" />
          </button>

          <nav
            aria-label="Primary navigation"
            className="hidden lg:flex items-center gap-4 xl:gap-5 text-sm font-medium text-[#F7F5EF]/90"
          >
            {PRIMARY_LINKS.map((item) => (
              <button
                key={item.page}
                type="button"
                onClick={() => handleLinkClick(item.page)}
                className={`whitespace-nowrap shrink-0 py-1 transition-colors cursor-pointer underline-offset-8 ${
                  isLinkActive(item.page)
                    ? 'text-[#D8C7A7] underline decoration-[#D98254] decoration-2'
                    : 'text-[#F7F5EF]/90 hover:text-white hover:underline decoration-[#D8C7A7]/60'
                }`}
              >
                {item.label}
              </button>
            ))}

            <div className="relative">
              <button
                type="button"
                onClick={() => setMoreOpen((open) => !open)}
                aria-expanded={moreOpen}
                className="inline-flex items-center gap-1 whitespace-nowrap shrink-0 py-1 text-[#F7F5EF]/90 hover:text-white transition-colors cursor-pointer"
              >
                <span>More</span>
                <ChevronDown
                  className={`w-3.5 h-3.5 transition-transform ${moreOpen ? 'rotate-180' : ''}`}
                  aria-hidden="true"
                />
              </button>

              {moreOpen && (
                <>
                  <div
                    className="fixed inset-0 z-10"
                    onClick={() => setMoreOpen(false)}
                    aria-hidden="true"
                  />
                  <div className="absolute right-0 mt-2 w-60 bg-white dark:bg-[#15221F] border border-[#153C35]/15 dark:border-white/15 rounded-xl shadow-xl py-1.5 z-20">
                    {MORE_LINKS.map((item) => (
                      <button
                        key={item.page}
                        type="button"
                        onClick={() => handleLinkClick(item.page)}
                        className={`w-full text-left px-4 py-2 text-sm transition-colors cursor-pointer ${
                          isLinkActive(item.page)
                            ? 'bg-[#F7F5EF] dark:bg-[#1D312C] text-[#153C35] dark:text-[#D8C7A7] font-semibold'
                            : 'text-[#202522]/90 dark:text-[#EEF1ED]/90 hover:bg-[#F7F5EF] dark:hover:bg-[#1D312C] hover:text-[#153C35] dark:hover:text-white'
                        }`}
                      >
                        {item.label}
                      </button>
                    ))}
                  </div>
                </>
              )}
            </div>
          </nav>

          <div className="flex items-center gap-1 sm:gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => handleLinkClick('track-order')}
              title="Track Order"
              className={`hidden md:inline-flex items-center gap-1.5 px-2.5 py-2 rounded-lg text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                currentPage === 'track-order'
                  ? 'bg-white/15 text-[#D8C7A7]'
                  : 'text-[#F7F5EF]/90 hover:text-white hover:bg-white/10'
              }`}
            >
              <PackageSearch className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span className="hidden xl:inline">Track Order</span>
            </button>

            <div className="hidden sm:inline-flex items-center gap-1 px-2 py-1.5 rounded-lg bg-white/10 border border-white/15 text-xs text-[#F7F5EF] shrink-0">
              <Globe className="w-3.5 h-3.5 text-[#D8C7A7] shrink-0" aria-hidden="true" />
              <select
                aria-label="Select currency"
                value={currency}
                onChange={(e) => setCurrency(e.target.value as CurrencyCode)}
                className="bg-transparent text-xs font-semibold text-[#F7F5EF] focus:outline-none cursor-pointer pr-0.5 tabular-nums"
              >
                {CURRENCY_LIST.map((c) => (
                  <option key={c.code} value={c.code} className="bg-[#153C35] text-white">
                    {c.shortLabel}
                  </option>
                ))}
              </select>
            </div>

            <button
              type="button"
              onClick={() => handleLinkClick('account')}
              title={user ? `Account (${user.email})` : 'Account & Sign In'}
              className={`hidden sm:inline-flex items-center gap-1.5 px-2.5 py-2 rounded-lg text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                isLinkActive('account')
                  ? 'bg-white/15 text-[#D8C7A7]'
                  : 'text-[#F7F5EF]/90 hover:text-white hover:bg-white/10'
              }`}
            >
              <span className="relative">
                <User className="w-4 h-4 shrink-0" aria-hidden="true" />
                {user && (
                  <span
                    className="absolute -top-0.5 -right-0.5 w-2 h-2 rounded-full bg-emerald-400 ring-1 ring-[#153C35]"
                    aria-hidden="true"
                  />
                )}
              </span>
              <span className="hidden xl:inline">{isAdmin ? 'Admin' : 'Account'}</span>
            </button>

            {isAdmin ? (
              <button
                type="button"
                onClick={() => handleLinkClick('admin')}
                title="Signed in as Admin (View-only for storefront packages)"
                className="inline-flex items-center gap-1.5 px-2.5 py-2 rounded-lg text-xs font-semibold bg-[#D98254]/20 border border-[#D98254]/50 text-[#D8C7A7] hover:bg-[#D98254]/30 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Shield className="w-3.5 h-3.5 text-[#D98254]" aria-hidden="true" />
                <span className="hidden xl:inline">Admin View-Only</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setCartOpen(true)}
                aria-label={`Open cart (${cartCount} items)`}
                className="relative inline-flex items-center gap-1.5 px-2.5 py-2 rounded-lg text-xs font-medium text-[#F7F5EF] hover:bg-white/10 transition-colors cursor-pointer"
              >
                <ShoppingBag className="w-[18px] h-[18px]" aria-hidden="true" />
                <span className="hidden xl:inline">Cart</span>
                <span
                  className={`min-w-[18px] h-[18px] px-1 rounded-full text-[10px] font-bold inline-flex items-center justify-center tabular-nums ${
                    cartCount > 0
                      ? 'bg-[#D98254] text-white'
                      : 'bg-white/15 text-[#F7F5EF]/90'
                  }`}
                >
                  {cartCount}
                </span>
              </button>
            )}

            <button
              type="button"
              onClick={onOpenSearch}
              aria-label="Search destinations, packages, and food"
              className="inline-flex items-center justify-center w-9 h-9 rounded-lg text-[#F7F5EF]/90 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
            >
              <Search className="w-[17px] h-[17px]" aria-hidden="true" />
            </button>

            <button
              type="button"
              onClick={onToggleTheme}
              aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
              title={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
              className="inline-flex items-center justify-center w-9 h-9 rounded-lg text-[#D8C7A7] hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
            >
              {theme === 'dark' ? (
                <Sun className="w-[17px] h-[17px]" aria-hidden="true" />
              ) : (
                <Moon className="w-[17px] h-[17px]" aria-hidden="true" />
              )}
            </button>

            {!isAdmin && (
              <button
                type="button"
                onClick={() => handleLinkClick('plan')}
                className="hidden lg:inline-flex items-center justify-center px-3.5 py-2 text-xs font-semibold text-white bg-[#D98254] rounded-lg hover:bg-[#C57044] transition-colors whitespace-nowrap shrink-0 cursor-pointer ml-1"
              >
                Custom Trip
              </button>
            )}

            <button
              type="button"
              onClick={() => setMobileOpen((open) => !open)}
              aria-expanded={mobileOpen}
              aria-label={mobileOpen ? 'Close menu' : 'Open menu'}
              className="lg:hidden inline-flex items-center justify-center w-10 h-10 rounded-lg text-[#F7F5EF] hover:bg-white/10 transition-colors cursor-pointer"
            >
              {mobileOpen ? (
                <X className="w-5 h-5" aria-hidden="true" />
              ) : (
                <Menu className="w-5 h-5" aria-hidden="true" />
              )}
            </button>
          </div>
        </div>

        {mobileOpen && (
          <div className="lg:hidden border-t border-white/15 bg-[#12332D] dark:bg-[#0B1714] px-5 py-5 max-h-[82vh] overflow-y-auto">
            <nav aria-label="Mobile navigation" className="grid grid-cols-1 gap-1">
              {ALL_MOBILE_LINKS.map((item) => (
                <button
                  key={item.page}
                  type="button"
                  onClick={() => handleLinkClick(item.page)}
                  className={`w-full text-left px-3 py-2.5 rounded-lg text-sm font-medium transition-colors cursor-pointer flex items-center justify-between ${
                    isLinkActive(item.page)
                      ? 'bg-white/15 text-[#D8C7A7]'
                      : 'text-[#F7F5EF]/90 hover:bg-white/10 hover:text-white'
                  }`}
                >
                  <span>{item.label}</span>
                  {item.page === 'cart' && cartCount > 0 && (
                    <span className="px-2 py-0.5 text-xs rounded-full bg-[#D98254] text-white font-semibold">
                      {cartCount}
                    </span>
                  )}
                </button>
              ))}
            </nav>

            <div className="mt-4 pt-4 border-t border-white/15 space-y-3">
              <div className="flex items-center justify-between gap-3 px-3 py-2 rounded-lg bg-white/8 border border-white/15">
                <span className="text-xs text-[#D8C7A7] font-medium flex items-center gap-1.5">
                  <Globe className="w-3.5 h-3.5" aria-hidden="true" />
                  Display Currency
                </span>
                <select
                  aria-label="Select currency (mobile)"
                  value={currency}
                  onChange={(e) => setCurrency(e.target.value as CurrencyCode)}
                  className="bg-[#153C35] text-white text-xs font-semibold px-2.5 py-1.5 rounded border border-white/20"
                >
                  {CURRENCY_LIST.map((c) => (
                    <option key={c.code} value={c.code}>
                      {c.label}
                    </option>
                  ))}
                </select>
              </div>
              {isAdmin ? (
                <button
                  type="button"
                  onClick={() => handleLinkClick('admin')}
                  className="w-full px-4 py-3 text-sm font-medium text-white bg-[#D98254] rounded-lg cursor-pointer"
                >
                  Open Admin Console (Booking Disabled for Admin)
                </button>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={() => handleLinkClick('packages')}
                    className="px-4 py-3 text-sm font-medium text-[#F7F5EF] border border-white/25 rounded-lg hover:bg-white/10 transition-colors cursor-pointer"
                  >
                    Book Packages
                  </button>
                  <button
                    type="button"
                    onClick={() => handleLinkClick('plan')}
                    className="px-4 py-3 text-sm font-medium text-white bg-[#D98254] rounded-lg hover:bg-[#C57044] transition-colors cursor-pointer"
                  >
                    Custom Trip Enquiry
                  </button>
                </div>
              )}
            </div>
          </div>
        )}
      </header>
    </>
  );
}
