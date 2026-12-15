import { ChangeEvent, FormEvent, useEffect, useRef, useState } from 'react';
import {
  ArrowUpRight,
  BookOpen,
  Download,
  Film,
  Globe,
  Image as ImageIcon,
  Languages,
  Loader2,
  MapPin,
  Mic,
  MicOff,
  Search,
  Sparkles,
  Square,
  Upload,
} from 'lucide-react';
import { ROAMORA_IMAGES } from '../data/destinations';
import { useStore } from '../context/StoreContext';
import { TravelPackage } from '../types/roamora';
import { ResilientImage } from '../components/ResilientImage';

type StudioTab = 'smart-search' | 'translate' | 'grounding' | 'research' | 'video';

interface AiStudioPageProps {
  onSelectDestination: (id: string) => void;
  onSelectPackage: (pkg: TravelPackage) => void;
}

interface SmartMatchResult {
  kind: 'destination' | 'package';
  id: string;
  destinationId: string;
  title: string;
  subtitle: string;
  summary: string;
  image: string;
  meta: string;
  score: number;
}

const TARGET_LANGUAGES = [
  'Hindi',
  'Kannada',
  'Malayalam',
  'Tamil',
  'Telugu',
  'Bengali',
  'Indonesian',
  'Vietnamese',
  'English',
  'French',
  'Spanish',
  'Japanese',
  'German',
  'Arabic',
];

const VOICE_OPTIONS = [
  { value: 'mirror', label: 'Mirror speaker voice' },
  { value: 'Aoede', label: 'Aoede (Warm)' },
  { value: 'Kore', label: 'Kore (Clear)' },
  { value: 'Puck', label: 'Puck (Bright)' },
  { value: 'Charon', label: 'Charon (Deep)' },
  { value: 'Fenrir', label: 'Fenrir (Grounded)' },
];

const VIDEO_PRESETS = [
  { key: 'heroMountains', label: 'Himalayan Valley', src: ROAMORA_IMAGES.heroMountains },
  { key: 'teaPlantations', label: 'Tea Plantations', src: ROAMORA_IMAGES.teaPlantations },
  { key: 'coastalBeach', label: 'Coastal Cove', src: ROAMORA_IMAGES.coastalBeach },
  { key: 'baliTerraces', label: 'Bali Terraces', src: ROAMORA_IMAGES.baliTerraces },
  { key: 'boutiqueStay', label: 'Boutique Lodge', src: ROAMORA_IMAGES.boutiqueStay },
  { key: 'regionalCuisine', label: 'Regional Table', src: ROAMORA_IMAGES.regionalCuisine },
];

function fileToBase64(file: File): Promise<{ base64: string; mimeType: string; preview: string }> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = String(reader.result || '');
      const commaIdx = result.indexOf(',');
      const base64 = commaIdx >= 0 ? result.slice(commaIdx + 1) : result;
      resolve({ base64, mimeType: file.type || 'image/jpeg', preview: result });
    };
    reader.onerror = () => reject(new Error('Could not read the selected image file.'));
    reader.readAsDataURL(file);
  });
}

function float32ToPcm16Base64(input: Float32Array): string {
  const buffer = new ArrayBuffer(input.length * 2);
  const view = new DataView(buffer);
  for (let i = 0; i < input.length; i++) {
    const s = Math.max(-1, Math.min(1, input[i]));
    view.setInt16(i * 2, s < 0 ? s * 0x8000 : s * 0x7fff, true);
  }
  const bytes = new Uint8Array(buffer);
  let binary = '';
  const chunk = 0x8000;
  for (let i = 0; i < bytes.length; i += chunk) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunk));
  }
  return btoa(binary);
}

function pcm16Base64ToFloat32(base64: string): Float32Array {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  const view = new DataView(bytes.buffer);
  const samples = Math.floor(bytes.byteLength / 2);
  const float32 = new Float32Array(samples);
  for (let i = 0; i < samples; i++) {
    float32[i] = view.getInt16(i * 2, true) / 32768;
  }
  return float32;
}

export function AiStudioPage({ onSelectDestination, onSelectPackage }: AiStudioPageProps) {
  const { allPackages } = useStore();
  const [activeTab, setActiveTab] = useState<StudioTab>('smart-search');

  // 1. Smart Search & Match (gemini-embedding-2)
  const [matchQuery, setMatchQuery] = useState('');
  const [matchFilter, setMatchFilter] = useState<'all' | 'destination' | 'package'>('all');
  const [matchImage, setMatchImage] = useState<{
    base64: string;
    mimeType: string;
    preview: string;
    name: string;
  } | null>(null);
  const [matchLoading, setMatchLoading] = useState(false);
  const [matchError, setMatchError] = useState('');
  const [matchResults, setMatchResults] = useState<SmartMatchResult[]>([]);

  // 2. Live Translation (gemini-4-live-translate)
  const [targetLang, setTargetLang] = useState('Hindi');
  const [voiceChoice, setVoiceChoice] = useState('mirror');
  const [translateState, setTranslateState] = useState<'idle' | 'connecting' | 'live'>('idle');
  const [translateError, setTranslateError] = useState('');
  const [inputTranscript, setInputTranscript] = useState('');
  const [outputTranscript, setOutputTranscript] = useState('');
  const wsRef = useRef<WebSocket | null>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const micCtxRef = useRef<AudioContext | null>(null);
  const playCtxRef = useRef<AudioContext | null>(null);
  const processorRef = useRef<ScriptProcessorNode | null>(null);
  const nextPlayTimeRef = useRef<number>(0);

  // 3. Search & Maps Grounding (gemini-4-hydrogen)
  const [groundMode, setGroundMode] = useState<'search' | 'maps'>('search');
  const [groundQuery, setGroundQuery] = useState('');
  const [useLocation, setUseLocation] = useState(false);
  const [coords, setCoords] = useState<{ latitude: number; longitude: number } | null>(null);
  const [groundLoading, setGroundLoading] = useState(false);
  const [groundError, setGroundError] = useState('');
  const [groundText, setGroundText] = useState('');
  const [groundSources, setGroundSources] = useState<{ title: string; uri: string }[]>([]);
  const [groundPlaces, setGroundPlaces] = useState<{ title: string; uri: string }[]>([]);
  const [groundReviews, setGroundReviews] = useState<
    { text: string; uri: string; title?: string }[]
  >([]);

  // 4. Deep Research (deep-research-preview-04-2026)
  const [researchPrompt, setResearchPrompt] = useState('');
  const [researchId, setResearchId] = useState('');
  const [researchStatus, setResearchStatus] = useState<string>('');
  const [researchTimeline, setResearchTimeline] = useState<{ type: string; text: string }[]>([]);
  const [researchReport, setResearchReport] = useState('');
  const [researchError, setResearchError] = useState('');
  const [researchActive, setResearchActive] = useState(false);
  const pollTimerRef = useRef<number | null>(null);

  // 5. Image-to-Video (gemini-omni-1.2-flash)
  const [videoPreset, setVideoPreset] = useState<string>('heroMountains');
  const [videoUpload, setVideoUpload] = useState<{
    base64: string;
    mimeType: string;
    preview: string;
    name: string;
  } | null>(null);
  const [videoPrompt, setVideoPrompt] = useState(
    'Slow cinematic aerial glide forward with drifting valley mist and warm morning light.',
  );
  const [videoRatio, setVideoRatio] = useState<'16:9' | '9:16'>('16:9');
  const [videoLoading, setVideoLoading] = useState(false);
  const [videoError, setVideoError] = useState('');
  const [videoUrl, setVideoUrl] = useState('');

  const stopTranslation = () => {
    try {
      processorRef.current?.disconnect();
    } catch {
      // ignore
    }
    processorRef.current = null;
    mediaStreamRef.current?.getTracks().forEach((t) => t.stop());
    mediaStreamRef.current = null;
    if (micCtxRef.current) {
      void micCtxRef.current.close().catch(() => {});
      micCtxRef.current = null;
    }
    if (playCtxRef.current) {
      void playCtxRef.current.close().catch(() => {});
      playCtxRef.current = null;
    }
    if (wsRef.current) {
      try {
        wsRef.current.close();
      } catch {
        // ignore
      }
      wsRef.current = null;
    }
    nextPlayTimeRef.current = 0;
    setTranslateState('idle');
  };

  useEffect(() => {
    return () => {
      stopTranslation();
      if (pollTimerRef.current) window.clearTimeout(pollTimerRef.current);
    };
  }, []);

  // Handlers: Smart Search
  const handleMatchFile = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setMatchError('Please choose an image file (JPEG, PNG, or WebP).');
      return;
    }
    try {
      const encoded = await fileToBase64(file);
      setMatchImage({ ...encoded, name: file.name });
      setMatchError('');
    } catch (err) {
      setMatchError(err instanceof Error ? err.message : 'Failed to read image.');
    }
  };

  const runSmartSearch = async (e: FormEvent) => {
    e.preventDefault();
    if (!matchQuery.trim() && !matchImage) {
      setMatchError('Describe your ideal trip or upload a reference photograph.');
      return;
    }
    setMatchLoading(true);
    setMatchError('');
    try {
      const res = await fetch('/api/ai/smart-search', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          query: matchQuery.trim(),
          imageBase64: matchImage?.base64,
          imageMimeType: matchImage?.mimeType,
          filterKind: matchFilter,
        }),
      });
      const data = (await res.json()) as { results?: SmartMatchResult[]; error?: string };
      if (!res.ok) throw new Error(data.error || 'Smart search request failed.');
      setMatchResults(data.results ?? []);
    } catch (err) {
      setMatchError(err instanceof Error ? err.message : 'Unable to run smart search.');
    } finally {
      setMatchLoading(false);
    }
  };

  // Handlers: Live Translation
  const startTranslation = async () => {
    setTranslateError('');
    setInputTranscript('');
    setOutputTranscript('');
    setTranslateState('connecting');

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: { channelCount: 1, sampleRate: 16000, echoCancellation: true, noiseSuppression: true },
      });
      mediaStreamRef.current = stream;

      const micCtx = new AudioContext({ sampleRate: 16000 });
      const playCtx = new AudioContext({ sampleRate: 24000 });
      micCtxRef.current = micCtx;
      playCtxRef.current = playCtx;
      nextPlayTimeRef.current = playCtx.currentTime;

      const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      const qs = new URLSearchParams({
        targetLang,
        voice: voiceChoice,
      }).toString();
      const ws = new WebSocket(`${protocol}//${window.location.host}/api/ws/translate?${qs}`);
      wsRef.current = ws;

      ws.onmessage = (event) => {
        try {
          const msg = JSON.parse(String(event.data)) as {
            type: string;
            text?: string;
            data?: string;
            message?: string;
          };
          if (msg.type === 'ready') {
            setTranslateState('live');
          } else if (msg.type === 'inputTranscript' && msg.text) {
            setInputTranscript((prev) => `${prev}${msg.text}`);
          } else if (msg.type === 'outputTranscript' && msg.text) {
            setOutputTranscript((prev) => `${prev}${msg.text}`);
          } else if (msg.type === 'turnComplete') {
            setInputTranscript((prev) => (prev ? `${prev}\n` : ''));
            setOutputTranscript((prev) => (prev ? `${prev}\n` : ''));
          } else if (msg.type === 'audio' && msg.data && playCtxRef.current) {
            const float32 = pcm16Base64ToFloat32(msg.data);
            const ctx = playCtxRef.current;
            const audioBuf = ctx.createBuffer(1, float32.length, 24000);
            audioBuf.getChannelData(0).set(float32);
            const src = ctx.createBufferSource();
            src.buffer = audioBuf;
            src.connect(ctx.destination);
            const startAt = Math.max(ctx.currentTime + 0.015, nextPlayTimeRef.current);
            src.start(startAt);
            nextPlayTimeRef.current = startAt + audioBuf.duration;
          } else if (msg.type === 'error') {
            setTranslateError(msg.message || 'Live translation encountered an error.');
            stopTranslation();
          } else if (msg.type === 'closed') {
            stopTranslation();
          }
        } catch {
          // Ignore invalid JSON frames
        }
      };

      ws.onerror = () => {
        setTranslateError('WebSocket connection to translation server failed.');
        stopTranslation();
      };

      ws.onclose = () => {
        if (wsRef.current === ws) {
          stopTranslation();
        }
      };

      const source = micCtx.createMediaStreamSource(stream);
      const processor = micCtx.createScriptProcessor(4096, 1, 1);
      processorRef.current = processor;
      processor.onaudioprocess = (ev) => {
        if (ws.readyState !== WebSocket.OPEN) return;
        const inputData = ev.inputBuffer.getChannelData(0);
        const pcmB64 = float32ToPcm16Base64(inputData);
        ws.send(JSON.stringify({ type: 'audio', data: pcmB64 }));
      };
      source.connect(processor);
      processor.connect(micCtx.destination);
    } catch (err) {
      setTranslateError(
        err instanceof Error
          ? err.message
          : 'Microphone access or Live Translation session could not be started.',
      );
      stopTranslation();
    }
  };

  // Handlers: Grounding (Search & Maps)
  const handleToggleGeo = () => {
    if (useLocation) {
      setUseLocation(false);
      setCoords(null);
      return;
    }
    if (!navigator.geolocation) {
      setGroundError('Geolocation is not supported in this browser.');
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setCoords({ latitude: pos.coords.latitude, longitude: pos.coords.longitude });
        setUseLocation(true);
        setGroundError('');
      },
      () => {
        setGroundError('Location permission denied. You can still search by city or destination name.');
        setUseLocation(false);
      },
    );
  };

  const runGrounding = async (e: FormEvent) => {
    e.preventDefault();
    if (!groundQuery.trim()) {
      setGroundError('Enter a travel question or place to look up.');
      return;
    }
    setGroundLoading(true);
    setGroundError('');
    setGroundText('');
    setGroundSources([]);
    setGroundPlaces([]);
    setGroundReviews([]);

    try {
      const endpoint =
        groundMode === 'search' ? '/api/ai/grounding/search' : '/api/ai/grounding/maps';
      const body =
        groundMode === 'search'
          ? { query: groundQuery.trim() }
          : { query: groundQuery.trim(), latLng: useLocation ? coords : null };

      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
      const data = (await res.json()) as {
        text?: string;
        sources?: { title: string; uri: string }[];
        places?: { title: string; uri: string }[];
        reviews?: { text: string; uri: string; title?: string }[];
        error?: string;
      };
      if (!res.ok) throw new Error(data.error || 'Grounding request failed.');
      setGroundText(data.text || '');
      setGroundSources(data.sources ?? []);
      setGroundPlaces(data.places ?? []);
      setGroundReviews(data.reviews ?? []);
    } catch (err) {
      setGroundError(err instanceof Error ? err.message : 'Unable to fetch grounded results.');
    } finally {
      setGroundLoading(false);
    }
  };

  // Handlers: Deep Research
  const stopResearchPolling = () => {
    if (pollTimerRef.current) {
      window.clearTimeout(pollTimerRef.current);
      pollTimerRef.current = null;
    }
    setResearchActive(false);
  };

  const pollResearch = async (id: string) => {
    try {
      const res = await fetch(`/api/ai/research/${encodeURIComponent(id)}`);
      const data = (await res.json()) as {
        status?: string;
        timeline?: { type: string; text: string }[];
        reportText?: string;
        error?: string;
      };
      if (!res.ok) throw new Error(data.error || 'Failed to check research status.');

      setResearchStatus(data.status || 'in_progress');
      if (Array.isArray(data.timeline)) setResearchTimeline(data.timeline);
      if (data.reportText) setResearchReport(data.reportText);

      if (data.status === 'completed') {
        setResearchActive(false);
        return;
      }
      if (data.status === 'failed' || data.status === 'cancelled') {
        setResearchError(data.error || `Research ended with status: ${data.status}`);
        setResearchActive(false);
        return;
      }

      pollTimerRef.current = window.setTimeout(() => {
        void pollResearch(id);
      }, 4500);
    } catch (err) {
      setResearchError(err instanceof Error ? err.message : 'Polling failed.');
      setResearchActive(false);
    }
  };

  const startDeepResearch = async (e: FormEvent) => {
    e.preventDefault();
    if (!researchPrompt.trim()) {
      setResearchError('Enter a destination or travel topic to research.');
      return;
    }
    stopResearchPolling();
    setResearchError('');
    setResearchReport('');
    setResearchTimeline([]);
    setResearchStatus('starting');
    setResearchActive(true);

    try {
      const res = await fetch('/api/ai/research', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prompt: researchPrompt.trim() }),
      });
      const data = (await res.json()) as {
        id?: string;
        status?: string;
        timeline?: { type: string; text: string }[];
        reportText?: string;
        error?: string;
      };
      if (!res.ok) throw new Error(data.error || 'Could not start deep research.');
      setResearchId(data.id || '');
      setResearchStatus(data.status || 'in_progress');
      setResearchTimeline(data.timeline ?? []);
      if (data.reportText) setResearchReport(data.reportText);

      if (data.status === 'completed') {
        setResearchActive(false);
      } else if (data.id) {
        pollTimerRef.current = window.setTimeout(() => {
          void pollResearch(data.id!);
        }, 4000);
      } else {
        setResearchActive(false);
      }
    } catch (err) {
      setResearchError(err instanceof Error ? err.message : 'Unable to start deep research.');
      setResearchActive(false);
      setResearchStatus('');
    }
  };

  // Handlers: Image-to-Video
  const handleVideoFile = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setVideoError('Select a JPEG, PNG, or WebP photograph.');
      return;
    }
    try {
      const encoded = await fileToBase64(file);
      setVideoUpload({ ...encoded, name: file.name });
      setVideoError('');
    } catch (err) {
      setVideoError(err instanceof Error ? err.message : 'Could not read image.');
    }
  };

  const generateVideo = async (e: FormEvent) => {
    e.preventDefault();
    setVideoLoading(true);
    setVideoError('');
    setVideoUrl('');
    try {
      const res = await fetch('/api/ai/video', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          prompt: videoPrompt.trim(),
          aspectRatio: videoRatio,
          imageBase64: videoUpload?.base64,
          imageMimeType: videoUpload?.mimeType,
          presetKey: videoUpload ? undefined : videoPreset,
        }),
      });
      const data = (await res.json()) as { data?: string; mimeType?: string; error?: string };
      if (!res.ok) throw new Error(data.error || 'Video animation request failed.');
      if (data.data) {
        setVideoUrl(`data:${data.mimeType || 'video/mp4'};base64,${data.data}`);
      }
    } catch (err) {
      setVideoError(err instanceof Error ? err.message : 'Unable to animate image.');
    } finally {
      setVideoLoading(false);
    }
  };

  const tabs: { id: StudioTab; label: string; icon: typeof Sparkles; model: string }[] = [
    { id: 'smart-search', label: 'Smart Match', icon: Sparkles, model: 'gemini-embedding-2' },
    { id: 'translate', label: 'Live Translate', icon: Languages, model: 'gemini-4-live-translate' },
    { id: 'grounding', label: 'Search & Maps', icon: Globe, model: 'gemini-4-hydrogen' },
    { id: 'research', label: 'Deep Research', icon: BookOpen, model: 'deep-research' },
    { id: 'video', label: 'Photo to Video', icon: Film, model: 'gemini-omni-1.2-flash' },
  ];

  return (
    <div className="bg-[#F7F5EF] dark:bg-[#0E1715] min-h-[75vh]">
      <section className="bg-[#153C35] dark:bg-[#091210] text-[#F7F5EF] border-b border-white/10">
        <div className="max-w-7xl mx-auto px-5 sm:px-8 py-14 sm:py-16 space-y-4">
          <p className="text-sm font-medium text-[#D8C7A7]">ROAMORA AI Travel Studio</p>
          <h1 className="text-3xl sm:text-5xl font-semibold text-white max-w-3xl leading-tight">
            Intelligent tools for quieter, better-planned journeys.
          </h1>
          <p className="text-sm sm:text-base text-[#F7F5EF]/80 max-w-2xl leading-relaxed">
            Every tool runs securely through ROAMORA&apos;s server-side Gemini API backend—from
            multimodal photo matching and real-time voice translation to live Search &amp; Maps
            grounding, autonomous research briefs, and photo-to-video motion.
          </p>
        </div>
      </section>

      <div className="max-w-7xl mx-auto px-5 sm:px-8 py-8 sm:py-12 space-y-8">
        {/* Clean underlined tab bar */}
        <div
          role="tablist"
          aria-label="AI Studio tools"
          className="flex flex-wrap gap-2 border-b border-[#153C35]/14 dark:border-white/12 pb-3"
        >
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                role="tab"
                type="button"
                aria-selected={active}
                onClick={() => setActiveTab(tab.id)}
                className={`inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium rounded-lg transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#153C35] dark:bg-[#D98254] text-white'
                    : 'bg-white dark:bg-[#15221F] text-[#202522]/80 dark:text-[#EEF1ED]/80 border border-[#153C35]/12 dark:border-white/12 hover:border-[#153C35]/35 dark:hover:border-[#D8C7A7]/40'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        {/* TAB 1: Smart Search & Match */}
        {activeTab === 'smart-search' && (
          <div className="space-y-8">
            <form
              onSubmit={runSmartSearch}
              className="bg-white dark:bg-[#15221F] border border-[#153C35]/12 dark:border-white/12 rounded-xl p-6 sm:p-8 space-y-5"
            >
              <div className="space-y-1">
                <h2 className="text-2xl font-semibold text-[#153C35] dark:text-[#D8C7A7]">
                  Smart Search &amp; Multimodal Match
                </h2>
                <p className="text-sm text-[#202522]/70 dark:text-[#EEF1ED]/70">
                  Powered by <span className="font-medium">gemini-embedding-2</span>. Describe a
                  vibe, climate, food craving, or upload a travel photo to rank ROAMORA&apos;s
                  destinations and packages by semantic similarity.
                </p>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
                <div className="lg:col-span-8 space-y-3">
                  <label htmlFor="smart-match-input" className="block text-xs font-medium text-[#153C35] dark:text-[#D8C7A7]">
                    Describe your ideal escape
                  </label>
                  <input
                    id="smart-match-input"
                    type="text"
                    value={matchQuery}
                    onChange={(e) => setMatchQuery(e.target.value)}
                    placeholder="e.g. misty green coffee hills with quiet mornings, waterfalls, and warm breakfast"
                    className="w-full px-4 py-3 text-sm rounded-lg bg-[#F7F5EF] dark:bg-[#0E1715] border border-[#153C35]/18 dark:border-white/15 text-[#202522] dark:text-[#EEF1ED] placeholder:text-[#202522]/45 dark:placeholder:text-[#EEF1ED]/45"
                  />
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    {(['all', 'destination', 'package'] as const).map((kind) => (
                      <button
                        key={kind}
                        type="button"
                        onClick={() => setMatchFilter(kind)}
                        className={`px-3 py-1.5 rounded-md font-medium cursor-pointer transition-colors ${
                          matchFilter === kind
                            ? 'bg-[#153C35] text-white dark:bg-[#D8C7A7] dark:text-[#0E1715]'
                            : 'bg-[#F7F5EF] dark:bg-[#0E1715] text-[#202522]/75 dark:text-[#EEF1ED]/75'
                        }`}
                      >
                        {kind === 'all' ? 'All Items' : kind === 'destination' ? 'Destinations Only' : 'Packages Only'}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="lg:col-span-4 space-y-2">
                  <span className="block text-xs font-medium text-[#153C35] dark:text-[#D8C7A7]">
                    Optional reference photo
                  </span>
                  <label className="flex items-center justify-center gap-2 px-4 py-3 rounded-lg border border-dashed border-[#153C35]/30 dark:border-white/25 bg-[#F7F5EF] dark:bg-[#0E1715] text-xs font-medium text-[#153C35] dark:text-[#D8C7A7] hover:border-[#D98254] cursor-pointer transition-colors">
                    <Upload className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span className="truncate">{matchImage ? matchImage.name : 'Upload photo to match'}</span>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleMatchFile}
                      className="sr-only"
                    />
                  </label>
                  {matchImage && (
                    <div className="flex items-center justify-between gap-2 text-xs text-[#202522]/70 dark:text-[#EEF1ED]/70">
                      <img
                        src={matchImage.preview}
                        alt="Uploaded match preview"
                        className="w-10 h-10 rounded object-cover"
                      />
                      <button
                        type="button"
                        onClick={() => setMatchImage(null)}
                        className="text-[#D98254] hover:underline cursor-pointer"
                      >
                        Remove
                      </button>
                    </div>
                  )}
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <button
                  type="submit"
                  disabled={matchLoading}
                  className="inline-flex items-center gap-2 px-6 py-2.5 text-sm font-medium text-white bg-[#D98254] rounded-lg hover:bg-[#C57044] disabled:opacity-60 cursor-pointer"
                >
                  {matchLoading ? (
                    <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                  ) : (
                    <Search className="w-4 h-4" aria-hidden="true" />
                  )}
                  <span>{matchLoading ? 'Ranking matches...' : 'Find Best Matches'}</span>
                </button>
                <div className="flex flex-wrap gap-2 text-xs">
                  {[
                    'High-altitude mountain road trip',
                    'Quiet turquoise island with local culture',
                    'Lush rice terraces and slow retreat',
                  ].map((sample) => (
                    <button
                      key={sample}
                      type="button"
                      onClick={() => setMatchQuery(sample)}
                      className="text-[#153C35] dark:text-[#D8C7A7] underline underline-offset-4 hover:text-[#D98254] cursor-pointer"
                    >
                      {sample}
                    </button>
                  ))}
                </div>
              </div>

              {matchError && (
                <p className="text-sm text-[#991B1B] dark:text-[#FCA5A5] bg-[#991B1B]/8 dark:bg-[#991B1B]/20 px-4 py-3 rounded-lg">
                  {matchError}
                </p>
              )}
            </form>

            {matchResults.length > 0 && (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
                {matchResults.map((item) => {
                  const pct = Math.max(0, Math.min(99, Math.round(item.score * 100)));
                  return (
                    <article
                      key={`${item.kind}-${item.id}`}
                      className="bg-white dark:bg-[#15221F] border border-[#153C35]/12 dark:border-white/12 rounded-xl overflow-hidden flex flex-col justify-between"
                    >
                      <div>
                        <div className="aspect-[4/3] overflow-hidden bg-[#D8C7A7]/25">
                          <ResilientImage
                            src={item.image}
                            alt={item.title}
                            className="w-full h-full object-cover"
                          />
                        </div>
                        <div className="p-4 space-y-2">
                          <div className="flex items-center justify-between gap-2 text-xs">
                            <span className="text-[#D98254] font-medium capitalize">{item.kind}</span>
                            <span className="font-semibold text-[#153C35] dark:text-[#D8C7A7] tabular-nums">
                              {pct}% match
                            </span>
                          </div>
                          <h3 className="text-lg font-semibold text-[#153C35] dark:text-[#F7F5EF]">
                            {item.title}
                          </h3>
                          <p className="text-xs text-[#202522]/60 dark:text-[#EEF1ED]/60">
                            {item.subtitle}
                          </p>
                          <p className="text-xs text-[#202522]/80 dark:text-[#EEF1ED]/80 line-clamp-3 leading-relaxed">
                            {item.summary}
                          </p>
                        </div>
                      </div>
                      <div className="px-4 py-3 border-t border-[#153C35]/10 dark:border-white/10 flex items-center justify-between">
                        <span className="text-[11px] text-[#202522]/60 dark:text-[#EEF1ED]/60 truncate">
                          {item.meta}
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            if (item.kind === 'package') {
                              const found = allPackages.find((p) => p.id === item.id);
                              if (found) onSelectPackage(found);
                            } else {
                              onSelectDestination(item.destinationId);
                            }
                          }}
                          className="inline-flex items-center gap-1 text-xs font-medium text-[#153C35] dark:text-[#D8C7A7] hover:text-[#D98254] shrink-0 ml-2 cursor-pointer"
                        >
                          <span>Open</span>
                          <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
                        </button>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* TAB 2: Live Translation */}
        {activeTab === 'translate' && (
          <div className="bg-white dark:bg-[#15221F] border border-[#153C35]/12 dark:border-white/12 rounded-xl p-6 sm:p-8 space-y-6">
            <div className="space-y-1">
              <h2 className="text-2xl font-semibold text-[#153C35] dark:text-[#D8C7A7]">
                Live Speech-to-Speech Translation
              </h2>
              <p className="text-sm text-[#202522]/70 dark:text-[#EEF1ED]/70">
                Powered by <span className="font-medium">gemini-4-live-translate</span> over a
                real-time WebSocket audio bridge. Speak naturally in any language to hear and read
                the translated response aloud.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 items-end">
              <div className="space-y-1.5">
                <label htmlFor="target-lang" className="block text-xs font-medium text-[#153C35] dark:text-[#D8C7A7]">
                  Target Language
                </label>
                <select
                  id="target-lang"
                  value={targetLang}
                  disabled={translateState !== 'idle'}
                  onChange={(e) => setTargetLang(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm rounded-lg bg-[#F7F5EF] dark:bg-[#0E1715] border border-[#153C35]/18 dark:border-white/15 text-[#202522] dark:text-[#EEF1ED]"
                >
                  {TARGET_LANGUAGES.map((lang) => (
                    <option key={lang} value={lang}>
                      {lang}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5">
                <label htmlFor="voice-choice" className="block text-xs font-medium text-[#153C35] dark:text-[#D8C7A7]">
                  Output Voice
                </label>
                <select
                  id="voice-choice"
                  value={voiceChoice}
                  disabled={translateState !== 'idle'}
                  onChange={(e) => setVoiceChoice(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm rounded-lg bg-[#F7F5EF] dark:bg-[#0E1715] border border-[#153C35]/18 dark:border-white/15 text-[#202522] dark:text-[#EEF1ED]"
                >
                  {VOICE_OPTIONS.map((v) => (
                    <option key={v.value} value={v.value}>
                      {v.label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                {translateState === 'idle' ? (
                  <button
                    type="button"
                    onClick={() => void startTranslation()}
                    className="w-full inline-flex items-center justify-center gap-2 px-5 py-2.5 text-sm font-medium text-white bg-[#153C35] dark:bg-[#D98254] rounded-lg hover:bg-[#0F2C27] dark:hover:bg-[#C57044] cursor-pointer"
                  >
                    <Mic className="w-4 h-4" aria-hidden="true" />
                    <span>Start Microphone</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={stopTranslation}
                    className="w-full inline-flex items-center justify-center gap-2 px-5 py-2.5 text-sm font-medium text-white bg-[#991B1B] rounded-lg hover:bg-[#7F1D1D] cursor-pointer"
                  >
                    <MicOff className="w-4 h-4" aria-hidden="true" />
                    <span>{translateState === 'connecting' ? 'Connecting...' : 'Stop Session'}</span>
                  </button>
                )}
              </div>
            </div>

            {translateError && (
              <p className="text-sm text-[#991B1B] dark:text-[#FCA5A5] bg-[#991B1B]/8 dark:bg-[#991B1B]/20 px-4 py-3 rounded-lg">
                {translateError}
              </p>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <div className="p-5 rounded-xl bg-[#F7F5EF] dark:bg-[#0E1715] border border-[#153C35]/12 dark:border-white/10 min-h-[200px] space-y-2">
                <p className="text-xs font-semibold text-[#153C35] dark:text-[#D8C7A7]">
                  Heard (Original Speech)
                </p>
                <p className="text-sm text-[#202522]/85 dark:text-[#EEF1ED]/85 whitespace-pre-wrap leading-relaxed">
                  {inputTranscript || 'Press Start Microphone and speak a phrase such as “Where is the ferry to Fulidhoo?”'}
                </p>
              </div>
              <div className="p-5 rounded-xl bg-[#F7F5EF] dark:bg-[#0E1715] border border-[#153C35]/12 dark:border-white/10 min-h-[200px] space-y-2">
                <p className="text-xs font-semibold text-[#D98254]">
                  Translated ({targetLang})
                </p>
                <p className="text-sm text-[#202522]/90 dark:text-[#EEF1ED]/90 whitespace-pre-wrap leading-relaxed">
                  {outputTranscript || 'Live translated audio plays automatically and appears here as text.'}
                </p>
              </div>
            </div>
          </div>
        )}

        {/* TAB 3: Live Google Search & Maps Grounding */}
        {activeTab === 'grounding' && (
          <div className="space-y-6">
            <form
              onSubmit={runGrounding}
              className="bg-white dark:bg-[#15221F] border border-[#153C35]/12 dark:border-white/12 rounded-xl p-6 sm:p-8 space-y-5"
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="space-y-1">
                  <h2 className="text-2xl font-semibold text-[#153C35] dark:text-[#D8C7A7]">
                    Live Search &amp; Maps Travel Intelligence
                  </h2>
                  <p className="text-sm text-[#202522]/70 dark:text-[#EEF1ED]/70">
                    Choose Web Search for live permits, weather, and festivals, or Google Maps data
                    for real attractions, viewpoints, and cafes.
                  </p>
                </div>

                <div className="inline-flex rounded-lg border border-[#153C35]/18 dark:border-white/15 p-1 bg-[#F7F5EF] dark:bg-[#0E1715] self-start shrink-0">
                  <button
                    type="button"
                    onClick={() => setGroundMode('search')}
                    className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium rounded-md cursor-pointer ${
                      groundMode === 'search'
                        ? 'bg-[#153C35] text-white'
                        : 'text-[#202522]/75 dark:text-[#EEF1ED]/75'
                    }`}
                  >
                    <Globe className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Google Search</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setGroundMode('maps')}
                    className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium rounded-md cursor-pointer ${
                      groundMode === 'maps'
                        ? 'bg-[#153C35] text-white'
                        : 'text-[#202522]/75 dark:text-[#EEF1ED]/75'
                    }`}
                  >
                    <MapPin className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Google Maps</span>
                  </button>
                </div>
              </div>

              <div className="flex flex-col sm:flex-row gap-3">
                <input
                  type="text"
                  value={groundQuery}
                  onChange={(e) => setGroundQuery(e.target.value)}
                  placeholder={
                    groundMode === 'search'
                      ? 'e.g. Current Inner Line Permit requirements for Ziro Valley and Dzükou Valley'
                      : 'e.g. Scenic coffee estates and viewpoints near Madikeri, Coorg'
                  }
                  className="flex-1 px-4 py-3 text-sm rounded-lg bg-[#F7F5EF] dark:bg-[#0E1715] border border-[#153C35]/18 dark:border-white/15 text-[#202522] dark:text-[#EEF1ED] placeholder:text-[#202522]/45 dark:placeholder:text-[#EEF1ED]/45"
                />
                <button
                  type="submit"
                  disabled={groundLoading}
                  className="inline-flex items-center justify-center gap-2 px-6 py-3 text-sm font-medium text-white bg-[#D98254] rounded-lg hover:bg-[#C57044] disabled:opacity-60 whitespace-nowrap cursor-pointer"
                >
                  {groundLoading ? (
                    <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                  ) : (
                    <Search className="w-4 h-4" aria-hidden="true" />
                  )}
                  <span>{groundLoading ? 'Checking...' : 'Run Lookup'}</span>
                </button>
              </div>

              {groundMode === 'maps' && (
                <div className="flex items-center justify-between flex-wrap gap-3 text-xs">
                  <button
                    type="button"
                    onClick={handleToggleGeo}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border cursor-pointer ${
                      useLocation
                        ? 'border-[#153C35] bg-[#153C35]/10 text-[#153C35] dark:border-[#D8C7A7] dark:text-[#D8C7A7]'
                        : 'border-[#153C35]/20 dark:border-white/20 text-[#202522]/75 dark:text-[#EEF1ED]/75'
                    }`}
                  >
                    <MapPin className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>{useLocation ? 'Using my current location' : 'Bias near my location (optional)'}</span>
                  </button>
                </div>
              )}

              {groundError && (
                <p className="text-sm text-[#991B1B] dark:text-[#FCA5A5] bg-[#991B1B]/8 dark:bg-[#991B1B]/20 px-4 py-3 rounded-lg">
                  {groundError}
                </p>
              )}
            </form>

            {groundText && (
              <div className="bg-white dark:bg-[#15221F] border border-[#153C35]/12 dark:border-white/12 rounded-xl p-6 sm:p-8 space-y-6">
                <div className="text-sm sm:text-base text-[#202522]/90 dark:text-[#EEF1ED]/90 whitespace-pre-wrap leading-relaxed">
                  {groundText}
                </div>

                {groundSources.length > 0 && (
                  <div className="pt-5 border-t border-[#153C35]/12 dark:border-white/12 space-y-2.5">
                    <h3 className="font-sans text-xs font-semibold text-[#153C35] dark:text-[#D8C7A7]">
                      Web Sources
                    </h3>
                    <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {groundSources.map((src) => (
                        <li key={src.uri}>
                          <a
                            href={src.uri}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="flex items-center justify-between gap-2 px-3 py-2 text-xs rounded-lg bg-[#F7F5EF] dark:bg-[#0E1715] text-[#153C35] dark:text-[#D8C7A7] hover:underline"
                          >
                            <span className="truncate">{src.title}</span>
                            <ArrowUpRight className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                          </a>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {groundPlaces.length > 0 && (
                  <div className="pt-5 border-t border-[#153C35]/12 dark:border-white/12 space-y-2.5">
                    <h3 className="font-sans text-xs font-semibold text-[#153C35] dark:text-[#D8C7A7]">
                      Google Maps Places
                    </h3>
                    <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {groundPlaces.map((pl) => (
                        <li key={pl.uri}>
                          <a
                            href={pl.uri}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="flex items-center justify-between gap-2 px-3 py-2.5 text-xs font-medium rounded-lg bg-[#F7F5EF] dark:bg-[#0E1715] text-[#153C35] dark:text-[#D8C7A7] hover:border-[#D98254] border border-transparent"
                          >
                            <span className="truncate">{pl.title}</span>
                            <ArrowUpRight className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                          </a>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {groundReviews.length > 0 && (
                  <div className="pt-4 space-y-2">
                    <h3 className="font-sans text-xs font-semibold text-[#153C35] dark:text-[#D8C7A7]">
                      Maps Review Snippets
                    </h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                      {groundReviews.map((rev, idx) => (
                        <a
                          key={`${rev.uri}-${idx}`}
                          href={rev.uri}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="block p-3.5 rounded-lg bg-[#F7F5EF] dark:bg-[#0E1715] text-xs text-[#202522]/80 dark:text-[#EEF1ED]/80 hover:underline space-y-1"
                        >
                          {rev.title && (
                            <p className="font-medium text-[#153C35] dark:text-[#D8C7A7]">{rev.title}</p>
                          )}
                          <p className="line-clamp-3">{rev.text}</p>
                        </a>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {/* TAB 4: Deep Research */}
        {activeTab === 'research' && (
          <div className="space-y-6">
            <form
              onSubmit={startDeepResearch}
              className="bg-white dark:bg-[#15221F] border border-[#153C35]/12 dark:border-white/12 rounded-xl p-6 sm:p-8 space-y-5"
            >
              <div className="space-y-1">
                <h2 className="text-2xl font-semibold text-[#153C35] dark:text-[#D8C7A7]">
                  Autonomous Travel Deep Research
                </h2>
                <p className="text-sm text-[#202522]/70 dark:text-[#EEF1ED]/70">
                  Powered by <span className="font-medium">deep-research-preview-04-2026</span>.
                  Synthesizes multi-step web research covering weather windows, routes, permits,
                  cuisine, and responsible travel notes. May require a paid API key quota.
                </p>
              </div>

              <textarea
                rows={3}
                value={researchPrompt}
                onChange={(e) => setResearchPrompt(e.target.value)}
                placeholder="e.g. Compare a 7-day October itinerary between Spiti Valley and Ziro Valley including road conditions, permits, acclimatisation, and local homestay culture."
                className="w-full px-4 py-3 text-sm rounded-lg bg-[#F7F5EF] dark:bg-[#0E1715] border border-[#153C35]/18 dark:border-white/15 text-[#202522] dark:text-[#EEF1ED] placeholder:text-[#202522]/45 dark:placeholder:text-[#EEF1ED]/45"
              />

              <div className="flex flex-wrap items-center gap-3">
                <button
                  type="submit"
                  disabled={researchActive}
                  className="inline-flex items-center gap-2 px-6 py-2.5 text-sm font-medium text-white bg-[#153C35] dark:bg-[#D98254] rounded-lg hover:bg-[#0F2C27] dark:hover:bg-[#C57044] disabled:opacity-60 cursor-pointer"
                >
                  {researchActive ? (
                    <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                  ) : (
                    <BookOpen className="w-4 h-4" aria-hidden="true" />
                  )}
                  <span>{researchActive ? `Researching (${researchStatus})...` : 'Start Deep Research'}</span>
                </button>
                {researchActive && (
                  <button
                    type="button"
                    onClick={stopResearchPolling}
                    className="inline-flex items-center gap-1.5 px-4 py-2.5 text-xs font-medium rounded-lg border border-[#153C35]/20 dark:border-white/20 text-[#202522] dark:text-[#EEF1ED] cursor-pointer"
                  >
                    <Square className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Stop Checking</span>
                  </button>
                )}
              </div>

              {researchError && (
                <p className="text-sm text-[#991B1B] dark:text-[#FCA5A5] bg-[#991B1B]/8 dark:bg-[#991B1B]/20 px-4 py-3 rounded-lg">
                  {researchError}
                </p>
              )}
            </form>

            {(researchTimeline.length > 0 || researchReport) && (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                <div className="lg:col-span-4 bg-white dark:bg-[#15221F] border border-[#153C35]/12 dark:border-white/12 rounded-xl p-5 space-y-3 max-h-[540px] overflow-y-auto">
                  <div className="flex items-center justify-between text-xs">
                    <h3 className="font-sans font-semibold text-[#153C35] dark:text-[#D8C7A7]">
                      Research Steps
                    </h3>
                    {researchId && (
                      <span className="text-[#202522]/55 dark:text-[#EEF1ED]/55 capitalize">
                        {researchStatus}
                      </span>
                    )}
                  </div>
                  <ul className="space-y-2.5 text-xs">
                    {researchTimeline.map((step, i) => (
                      <li
                        key={i}
                        className="p-3 rounded-lg bg-[#F7F5EF] dark:bg-[#0E1715] text-[#202522]/80 dark:text-[#EEF1ED]/80 leading-relaxed"
                      >
                        <span className="block text-[10px] font-semibold uppercase tracking-wider text-[#D98254] mb-0.5">
                          {step.type === 'search' ? 'Web Search' : 'Analysis'}
                        </span>
                        {step.text}
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="lg:col-span-8 bg-white dark:bg-[#15221F] border border-[#153C35]/12 dark:border-white/12 rounded-xl p-6 sm:p-8 space-y-3">
                  <h3 className="text-xl font-semibold text-[#153C35] dark:text-[#D8C7A7]">
                    Research Brief
                  </h3>
                  <div className="text-sm text-[#202522]/90 dark:text-[#EEF1ED]/90 whitespace-pre-wrap leading-relaxed">
                    {researchReport || 'Gathering sources and synthesizing report...'}
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {/* TAB 5: Photo to Video */}
        {activeTab === 'video' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <form
              onSubmit={generateVideo}
              className="lg:col-span-6 bg-white dark:bg-[#15221F] border border-[#153C35]/12 dark:border-white/12 rounded-xl p-6 sm:p-8 space-y-5"
            >
              <div className="space-y-1">
                <h2 className="text-2xl font-semibold text-[#153C35] dark:text-[#D8C7A7]">
                  Animate Travel Photo into Video
                </h2>
                <p className="text-sm text-[#202522]/70 dark:text-[#EEF1ED]/70">
                  Powered by <span className="font-medium">gemini-omni-1.2-flash</span>. Upload your
                  own image or select a ROAMORA preset photograph. May require a paid API key quota.
                </p>
              </div>

              <div className="space-y-2">
                <span className="block text-xs font-medium text-[#153C35] dark:text-[#D8C7A7]">
                  Choose a ROAMORA preset
                </span>
                <div className="grid grid-cols-3 gap-2">
                  {VIDEO_PRESETS.map((preset) => (
                    <button
                      key={preset.key}
                      type="button"
                      onClick={() => {
                        setVideoUpload(null);
                        setVideoPreset(preset.key);
                      }}
                      className={`group rounded-lg overflow-hidden border-2 text-left cursor-pointer transition-colors ${
                        !videoUpload && videoPreset === preset.key
                          ? 'border-[#D98254]'
                          : 'border-transparent'
                      }`}
                    >
                      <img
                        src={preset.src}
                        alt={preset.label}
                        className="w-full aspect-[4/3] object-cover"
                      />
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg border border-dashed border-[#153C35]/30 dark:border-white/25 bg-[#F7F5EF] dark:bg-[#0E1715] text-xs font-medium text-[#153C35] dark:text-[#D8C7A7] cursor-pointer hover:border-[#D98254]">
                  <ImageIcon className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span className="truncate">
                    {videoUpload ? `Uploaded: ${videoUpload.name}` : 'Or upload your own travel photo'}
                  </span>
                  <input type="file" accept="image/*" onChange={handleVideoFile} className="sr-only" />
                </label>
              </div>

              <div className="space-y-1.5">
                <label htmlFor="video-motion-prompt" className="block text-xs font-medium text-[#153C35] dark:text-[#D8C7A7]">
                  Motion Prompt
                </label>
                <textarea
                  id="video-motion-prompt"
                  rows={2}
                  value={videoPrompt}
                  onChange={(e) => setVideoPrompt(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm rounded-lg bg-[#F7F5EF] dark:bg-[#0E1715] border border-[#153C35]/18 dark:border-white/15 text-[#202522] dark:text-[#EEF1ED]"
                />
              </div>

              <div className="flex items-center justify-between gap-4">
                <div className="flex items-center gap-2">
                  {(['16:9', '9:16'] as const).map((ratio) => (
                    <button
                      key={ratio}
                      type="button"
                      onClick={() => setVideoRatio(ratio)}
                      className={`px-3.5 py-1.5 text-xs font-medium rounded-lg cursor-pointer ${
                        videoRatio === ratio
                          ? 'bg-[#153C35] text-white dark:bg-[#D8C7A7] dark:text-[#0E1715]'
                          : 'bg-[#F7F5EF] dark:bg-[#0E1715] text-[#202522]/75 dark:text-[#EEF1ED]/75'
                      }`}
                    >
                      {ratio} {ratio === '16:9' ? 'Landscape' : 'Portrait'}
                    </button>
                  ))}
                </div>

                <button
                  type="submit"
                  disabled={videoLoading}
                  className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium text-white bg-[#D98254] rounded-lg hover:bg-[#C57044] disabled:opacity-60 cursor-pointer whitespace-nowrap"
                >
                  {videoLoading ? (
                    <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                  ) : (
                    <Film className="w-4 h-4" aria-hidden="true" />
                  )}
                  <span>{videoLoading ? 'Animating...' : 'Animate Photo'}</span>
                </button>
              </div>

              {videoError && (
                <p className="text-sm text-[#991B1B] dark:text-[#FCA5A5] bg-[#991B1B]/8 dark:bg-[#991B1B]/20 px-4 py-3 rounded-lg">
                  {videoError}
                </p>
              )}
            </form>

            <div className="lg:col-span-6 bg-white dark:bg-[#15221F] border border-[#153C35]/12 dark:border-white/12 rounded-xl p-6 sm:p-8 flex flex-col justify-between gap-4">
              <div className="space-y-3">
                <h3 className="text-lg font-semibold text-[#153C35] dark:text-[#D8C7A7]">
                  Preview &amp; Output
                </h3>
                {videoUrl ? (
                  <video
                    src={videoUrl}
                    controls
                    autoPlay
                    loop
                    playsInline
                    className="w-full rounded-lg bg-black max-h-[420px]"
                  />
                ) : (
                  <div className="relative rounded-lg overflow-hidden bg-[#F7F5EF] dark:bg-[#0E1715] border border-[#153C35]/10 dark:border-white/10 aspect-[16/10] flex items-center justify-center">
                    <img
                      src={
                        videoUpload?.preview ??
                        VIDEO_PRESETS.find((p) => p.key === videoPreset)?.src ??
                        ROAMORA_IMAGES.heroMountains
                      }
                      alt="Selected source frame"
                      className="w-full h-full object-cover opacity-85"
                    />
                    {videoLoading && (
                      <div className="absolute inset-0 bg-black/55 flex flex-col items-center justify-center text-white gap-2 p-4 text-center">
                        <Loader2 className="w-7 h-7 animate-spin" aria-hidden="true" />
                        <p className="text-sm font-medium">Generating video motion...</p>
                        <p className="text-xs text-white/75">This can take up to 1–3 minutes.</p>
                      </div>
                    )}
                  </div>
                )}
              </div>

              {videoUrl && (
                <a
                  href={videoUrl}
                  download={`roamora-motion-${videoRatio.replace(':', 'x')}.mp4`}
                  className="inline-flex items-center justify-center gap-2 px-5 py-2.5 text-sm font-medium text-white bg-[#153C35] rounded-lg hover:bg-[#0F2C27] self-start"
                >
                  <Download className="w-4 h-4" aria-hidden="true" />
                  <span>Download MP4</span>
                </a>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
