import { useCallback, useEffect, useRef, useState } from 'react';
import {
  AccommodationConcept,
  ComfortTier,
  Destination,
  PageRoute,
  PolicyType,
  TravelPackage,
  TripEnquiryPrefill,
} from './types/roamora';
import { StoreProvider, useStore } from './context/StoreContext';
import { Navbar } from './components/Navbar';
import { Footer } from './components/Footer';
import { SearchModal } from './components/SearchModal';
import { PackageModal } from './components/PackageModal';
import { PolicyModal } from './components/PolicyModal';
import { TravelChatbot } from './components/TravelChatbot';
import { CartDrawer } from './components/CartDrawer';
import { AdminRouteGuard } from './components/AdminRouteGuard';
import { HomePage } from './pages/HomePage';
import { AboutPage } from './pages/AboutPage';
import { DestinationsPage } from './pages/DestinationsPage';
import { DestinationDetailPage } from './pages/DestinationDetailPage';
import { PackagesPage } from './pages/PackagesPage';
import { StayPage } from './pages/StayPage';
import { FoodPage } from './pages/FoodPage';
import { TripPlannerPage } from './pages/TripPlannerPage';
import { JournalPage } from './pages/JournalPage';
import { FaqPage } from './pages/FaqPage';
import { ContactPage } from './pages/ContactPage';
import { AiStudioPage } from './pages/AiStudioPage';
import { Explore3DPage } from './pages/Explore3DPage';
import { ExploreMapPage } from './pages/ExploreMapPage';
import { AccountPage } from './pages/AccountPage';
import { AdminPage } from './pages/AdminPage';
import { CartPage } from './pages/CartPage';
import { CheckoutPage } from './pages/CheckoutPage';
import { OrderConfirmationPage } from './pages/OrderConfirmationPage';
import { TrackOrderPage } from './pages/TrackOrderPage';
import { BusBookingsPage } from './pages/BusBookingsPage';

const SEO_TITLES: Record<PageRoute, string> = {
  home: 'ROAMORA | Hidden Gems Discovery & Smart Travel Planning',
  about: 'About Us | ROAMORA Travel & Tourism',
  destinations: 'Hidden Gems Directory | ROAMORA',
  'destination-detail': 'Destination Guide | ROAMORA',
  packages: 'Travel Packages | ROAMORA',
  stay: 'Stay & Accommodation | ROAMORA',
  food: 'Food & Meal Planning | ROAMORA',
  plan: 'Custom Trip & Itinerary Builder | ROAMORA',
  journal: 'Travel Journal | ROAMORA',
  faq: 'Frequently Asked Questions | ROAMORA',
  contact: 'Contact Us | ROAMORA',
  'ai-studio': 'AI Travel Studio | ROAMORA',
  'explore-3d': '3D Relief Explorer | ROAMORA',
  'explore-map': 'Explore Map & Route Planner | ROAMORA',
  'bus-bookings': 'Bus Bookings & Direct Seat Payment | ROAMORA',
  saved: 'My Account & Saved Trips | ROAMORA',
  account: 'My Account & Orders | ROAMORA',
  cart: 'Trip Cart | ROAMORA',
  checkout: 'Checkout | ROAMORA',
  'order-confirmation': 'Order Confirmation | ROAMORA',
  'track-order': 'Track Order | ROAMORA',
  admin: 'Admin Console (Demo) | ROAMORA',
};

const FAVOURITES_KEY = 'roamora_favourites_v1';

function getInitialTheme(): 'light' | 'dark' {
  try {
    const saved = localStorage.getItem('roamora_theme');
    if (saved === 'dark' || saved === 'light') return saved;
    if (typeof window !== 'undefined' && window.matchMedia?.('(prefers-color-scheme: dark)').matches) {
      return 'dark';
    }
  } catch {
    // ignore storage restriction
  }
  return 'light';
}

function getInitialFavourites(): string[] {
  try {
    const raw = localStorage.getItem(FAVOURITES_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) return parsed.filter((x) => typeof x === 'string');
    }
  } catch {
    // ignore
  }
  return [];
}

function AppShell() {
  const { allDestinations } = useStore();
  const allDestinationsRef = useRef(allDestinations);
  allDestinationsRef.current = allDestinations;

  const [theme, setTheme] = useState<'light' | 'dark'>(getInitialTheme);
  const [favourites, setFavourites] = useState<string[]>(getInitialFavourites);
  const [currentPage, setCurrentPage] = useState<PageRoute>('home');
  const [selectedDestinationId, setSelectedDestinationId] = useState<string>('coorg');
  const [styleFilter, setStyleFilter] = useState<string>('All');
  const [stayTierFilter, setStayTierFilter] = useState<'All' | ComfortTier>('All');
  const [selectedArticleId, setSelectedArticleId] = useState<string | null>(null);
  const [enquiryPrefill, setEnquiryPrefill] = useState<TripEnquiryPrefill | null>(null);

  const [searchOpen, setSearchOpen] = useState(false);
  const [activePackage, setActivePackage] = useState<TravelPackage | null>(null);
  const [activePolicy, setActivePolicy] = useState<PolicyType | null>(null);

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    try {
      localStorage.setItem('roamora_theme', theme);
    } catch {
      // ignore
    }
  }, [theme]);

  const toggleTheme = useCallback(() => {
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
  }, []);

  const toggleFavourite = useCallback((id: string) => {
    setFavourites((prev) => {
      const next = prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id];
      try {
        localStorage.setItem(FAVOURITES_KEY, JSON.stringify(next));
      } catch {
        // ignore
      }
      return next;
    });
  }, []);

  const navigate = useCallback((page: PageRoute, destinationId?: string) => {
    setCurrentPage(page);
    if (destinationId) {
      setSelectedDestinationId(destinationId);
    }
    const hash =
      page === 'home'
        ? '#/'
        : page === 'destination-detail' && destinationId
          ? `#/destinations/${destinationId}`
          : `#/${page}`;
    if (window.location.hash !== hash) {
      window.history.pushState(null, '', hash);
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  useEffect(() => {
    const syncFromHash = () => {
      const pathname = window.location.pathname.replace(/^\/+|\/+$/g, '').trim();
      const raw = window.location.hash.replace(/^#\/?/, '').trim() || pathname;
      if (!raw) {
        setCurrentPage('home');
        return;
      }
      if (raw.startsWith('destinations/')) {
        const id = raw.slice('destinations/'.length);
        if (allDestinationsRef.current.some((d) => d.id === id) || id.length > 0) {
          setSelectedDestinationId(id);
          setCurrentPage('destination-detail');
          return;
        }
      }
      const validPages: PageRoute[] = [
        'home',
        'about',
        'destinations',
        'packages',
        'stay',
        'food',
        'plan',
        'journal',
        'faq',
        'contact',
        'ai-studio',
        'explore-3d',
        'explore-map',
        'bus-bookings',
        'saved',
        'account',
        'cart',
        'checkout',
        'order-confirmation',
        'track-order',
        'admin',
      ];
      if (validPages.includes(raw as PageRoute)) {
        setCurrentPage(raw as PageRoute);
      }
    };

    syncFromHash();
    window.addEventListener('popstate', syncFromHash);
    return () => window.removeEventListener('popstate', syncFromHash);
  }, []);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        setSearchOpen((open) => !open);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  useEffect(() => {
    if (currentPage === 'destination-detail') {
      const dest = allDestinations.find((d) => d.id === selectedDestinationId);
      document.title = dest
        ? `${dest.name}, ${dest.stateOrCountry} | ROAMORA`
        : SEO_TITLES['destination-detail'];
    } else {
      document.title = SEO_TITLES[currentPage];
    }
  }, [currentPage, selectedDestinationId, allDestinations]);

  const handleSelectDestination = (id: string) => {
    navigate('destination-detail', id);
  };

  const handleFilterByStyle = (style: string) => {
    setStyleFilter(style);
    navigate('destinations');
  };

  const handleFilterStayTier = (tier: ComfortTier) => {
    setStayTierFilter(tier);
    navigate('stay');
  };

  const handleSelectArticle = (id: string) => {
    setSelectedArticleId(id);
    navigate('journal');
  };

  const handleEnquirePackage = (pkg: TravelPackage) => {
    setEnquiryPrefill({
      region: pkg.region,
      destinationName: pkg.destinationName,
      packageTitle: pkg.title,
      comfortTier: `${pkg.comfortTier} comfort`,
      mealPlan: pkg.mealPlan,
    });
    navigate('plan');
  };

  const handleEnquireDestination = (dest: Destination) => {
    setEnquiryPrefill({
      region: dest.region,
      destinationName: dest.name,
      comfortTier: `${dest.availableTiers[0]} comfort`,
    });
    navigate('plan');
  };

  const handleEnquireStay = (concept: AccommodationConcept) => {
    setEnquiryPrefill({
      region: concept.region,
      destinationName: concept.destinationName,
      comfortTier: `${concept.tier} comfort`,
    });
    navigate('plan');
  };

  const handleApplyFoodToPlanner = (
    mealPlan: string,
    foodPreferences: string[],
    destinationName?: string,
  ) => {
    const dest = allDestinations.find((d) => d.name === destinationName);
    setEnquiryPrefill({
      region: dest?.region ?? 'Domestic',
      destinationName: dest?.name,
      mealPlan,
      foodPreferences,
    });
    navigate('plan');
  };

  const activeDestination =
    allDestinations.find((d) => d.id === selectedDestinationId) ?? allDestinations[0];

  return (
    <div className="min-h-screen flex flex-col bg-[#F7F5EF] dark:bg-[#0E1715] text-[#202522] dark:text-[#EEF1ED] transition-colors">
      <Navbar
        currentPage={currentPage}
        onNavigate={(page) => {
          if (page === 'journal') setSelectedArticleId(null);
          if (page === 'stay') setStayTierFilter('All');
          navigate(page);
        }}
        onOpenSearch={() => setSearchOpen(true)}
        theme={theme}
        onToggleTheme={toggleTheme}
      />

      <main className="flex-1">
        {currentPage === 'home' && (
          <HomePage
            onNavigate={(page) => navigate(page)}
            onSelectDestination={handleSelectDestination}
            onFilterByStyle={handleFilterByStyle}
            onSelectPackage={(pkg) => setActivePackage(pkg)}
            onEnquirePackage={handleEnquirePackage}
            onFilterStayTier={handleFilterStayTier}
            onSelectArticle={handleSelectArticle}
          />
        )}

        {currentPage === 'about' && <AboutPage onNavigate={(page) => navigate(page)} />}

        {currentPage === 'destinations' && (
          <DestinationsPage
            key={styleFilter}
            initialStyleFilter={styleFilter}
            favourites={favourites}
            onToggleFavourite={toggleFavourite}
            onSelectDestination={handleSelectDestination}
            onClearInitialStyle={() => setStyleFilter('All')}
          />
        )}

        {currentPage === 'destination-detail' && (
          <DestinationDetailPage
            destination={activeDestination}
            isFavourite={favourites.includes(activeDestination.id)}
            onToggleFavourite={toggleFavourite}
            onBack={() => navigate('destinations')}
            onSelectDestination={handleSelectDestination}
            onSelectPackage={(pkg) => setActivePackage(pkg)}
            onStartEnquiry={handleEnquireDestination}
          />
        )}

        {currentPage === 'packages' && (
          <PackagesPage
            onSelectPackage={(pkg) => setActivePackage(pkg)}
            onEnquirePackage={handleEnquirePackage}
            onOpenBusBookings={() => navigate('bus-bookings')}
          />
        )}

        {currentPage === 'stay' && (
          <StayPage
            key={stayTierFilter}
            initialTier={stayTierFilter}
            onEnquireStay={handleEnquireStay}
          />
        )}

        {currentPage === 'food' && <FoodPage onApplyToPlanner={handleApplyFoodToPlanner} />}

        {currentPage === 'plan' && <TripPlannerPage prefill={enquiryPrefill} />}

        {currentPage === 'journal' && (
          <JournalPage
            key={selectedArticleId ?? 'list'}
            initialArticleId={selectedArticleId}
            onSelectDestination={handleSelectDestination}
            onSelectPackage={(pkg) => setActivePackage(pkg)}
            onClearInitialArticle={() => setSelectedArticleId(null)}
          />
        )}

        {currentPage === 'faq' && <FaqPage onNavigate={(page) => navigate(page)} />}

        {currentPage === 'contact' && <ContactPage />}

        {currentPage === 'ai-studio' && (
          <AiStudioPage
            onSelectDestination={handleSelectDestination}
            onSelectPackage={(pkg) => setActivePackage(pkg)}
          />
        )}

        {currentPage === 'explore-3d' && (
          <Explore3DPage
            theme={theme}
            onSelectDestination={handleSelectDestination}
            onNavigate={(page) => navigate(page)}
          />
        )}

        {currentPage === 'explore-map' && (
          <ExploreMapPage
            favourites={favourites}
            onToggleFavourite={toggleFavourite}
            onSelectDestination={handleSelectDestination}
            onNavigate={(page) => navigate(page)}
          />
        )}

        {currentPage === 'bus-bookings' && (
          <BusBookingsPage onNavigate={(page) => navigate(page)} />
        )}

        {(currentPage === 'saved' || currentPage === 'account') && (
          <AccountPage
            favourites={favourites}
            onToggleFavourite={toggleFavourite}
            onSelectDestination={handleSelectDestination}
            onNavigate={(page) => navigate(page)}
          />
        )}

        {currentPage === 'cart' && <CartPage onNavigate={(page) => navigate(page)} />}

        {currentPage === 'checkout' && <CheckoutPage onNavigate={(page) => navigate(page)} />}

        {currentPage === 'order-confirmation' && (
          <OrderConfirmationPage onNavigate={(page) => navigate(page)} />
        )}

        {currentPage === 'track-order' && <TrackOrderPage />}

        {currentPage === 'admin' && (
          <AdminRouteGuard onNavigateHome={() => navigate('home')}>
            <AdminPage onPreviewDestination={handleSelectDestination} />
          </AdminRouteGuard>
        )}
      </main>

      <div className="no-print">
        <Footer
          onNavigate={(page) => {
            if (page === 'journal') setSelectedArticleId(null);
            navigate(page);
          }}
          onSelectDestination={handleSelectDestination}
          onOpenPolicy={(policy) => setActivePolicy(policy)}
        />
        <TravelChatbot />
      </div>

      <CartDrawer onNavigate={(page) => navigate(page)} />

      <SearchModal
        open={searchOpen}
        onClose={() => setSearchOpen(false)}
        onSelectDestination={handleSelectDestination}
        onSelectPackage={(pkg) => setActivePackage(pkg)}
        onSelectArticle={handleSelectArticle}
      />

      <PackageModal
        pkg={activePackage}
        onClose={() => setActivePackage(null)}
        onEnquire={handleEnquirePackage}
        onViewDestination={handleSelectDestination}
        onGoToCheckout={() => navigate('checkout')}
      />

      <PolicyModal policy={activePolicy} onClose={() => setActivePolicy(null)} />
    </div>
  );
}

export default function App() {
  return (
    <StoreProvider>
      <AppShell />
    </StoreProvider>
  );
}
