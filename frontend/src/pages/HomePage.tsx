import React from 'react';
import { ArrowRight, CheckCircle2, Eye, Images, Radar, Search } from 'lucide-react';
import type { BackendHealthStatus, NavTab } from '../types/gpr';

interface HomePageProps {
  health: BackendHealthStatus;
  scanCount: number;
  onNavigate: (tab: NavTab) => void;
}

export const HomePage: React.FC<HomePageProps> = ({ health, scanCount, onNavigate }) => {
  const isReady = health.state === 'connected';

  return (
    <div className="space-y-10 pb-8">
      {/* Hero Section */}
      <section className="panel-surface overflow-hidden rounded-2xl p-6 sm:p-10">
        <div className="grid grid-cols-1 items-center gap-8 lg:grid-cols-12">
          <div className="space-y-5 lg:col-span-6">
            <div className="inline-flex items-center gap-2 rounded-full border border-teal-200 bg-teal-50 px-3.5 py-1 text-xs font-semibold text-teal-800">
              <span
                className={`h-2 w-2 rounded-full ${
                  isReady ? 'bg-emerald-500' : 'bg-amber-500'
                }`}
              />
              SubSurface AI · {isReady ? `${scanCount} Scans Ready` : 'Service Offline'}
            </div>

            <h2 className="text-3xl font-extrabold tracking-tight text-navy-900 sm:text-4xl lg:text-[42px] lg:leading-[1.15]">
              What&apos;s Beneath Your Ground?
            </h2>

            <p className="text-base leading-relaxed text-slate-600 sm:text-lg">
              Discover possible underground pipes and utilities before digging.
            </p>

            <p className="text-sm leading-relaxed text-slate-500">
              SubSurface AI is an intelligent underground scanning platform designed to help
              homeowners, builders, and city workers check ground-penetrating radar scans for
              possible buried pipes before excavation.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <button
                type="button"
                onClick={() => onNavigate('scan')}
                className="inline-flex items-center gap-2 rounded-xl bg-teal-600 px-6 py-3.5 text-sm font-semibold text-white shadow-sm transition hover:bg-teal-700"
              >
                <Radar className="h-4 w-4" />
                Start a Scan
                <ArrowRight className="h-4 w-4" />
              </button>

              <button
                type="button"
                onClick={() => onNavigate('gallery')}
                className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-5 py-3.5 text-sm font-semibold text-navy-900 transition hover:bg-slate-50"
              >
                <Images className="h-4 w-4 text-teal-600" />
                Browse Scan Gallery
              </button>
            </div>
          </div>

          {/* Clear Illustration of Underground Pipes Beneath Soil */}
          <div className="lg:col-span-6">
            <div className="overflow-hidden rounded-2xl border border-slate-200 bg-slate-50 p-4">
              <svg
                viewBox="0 0 640 380"
                className="h-auto w-full"
                role="img"
                aria-label="Illustration of underground scanning radar detecting buried water, gas, and power pipes beneath the soil"
              >
                {/* Sky */}
                <rect x="0" y="0" width="640" height="125" fill="#f0f9ff" rx="12" />

                {/* Rolling Radar Cart on Surface */}
                <g transform="translate(250, 58)">
                  {/* Handle */}
                  <line x1="20" y1="30" x2="6" y2="6" stroke="#0f172a" strokeWidth="4" strokeLinecap="round" />
                  <circle cx="6" cy="6" r="4" fill="#0d9488" />
                  {/* Cart body */}
                  <rect x="18" y="26" width="68" height="32" rx="8" fill="#0f172a" />
                  <rect x="28" y="34" width="48" height="14" rx="4" fill="#14b8a6" />
                  {/* Wheels */}
                  <circle cx="30" cy="62" r="9" fill="#334155" stroke="#0f172a" strokeWidth="2.5" />
                  <circle cx="74" cy="62" r="9" fill="#334155" stroke="#0f172a" strokeWidth="2.5" />
                </g>

                {/* Green Grass / Surface Layer */}
                <rect x="0" y="125" width="640" height="16" fill="#22c55e" />

                {/* Topsoil Layer */}
                <rect x="0" y="141" width="640" height="82" fill="#d6b48c" />
                {/* Deeper Subsoil Layer */}
                <rect x="0" y="223" width="640" height="157" fill="#b08968" rx="12" />

                {/* Radar Signal Waves */}
                <path
                  d="M 278 135 Q 302 152 326 135"
                  fill="none"
                  stroke="#0d9488"
                  strokeWidth="3"
                  strokeDasharray="5 4"
                />
                <path
                  d="M 255 160 Q 302 188 349 160"
                  fill="none"
                  stroke="#0d9488"
                  strokeWidth="3"
                  strokeDasharray="6 4"
                />
                <path
                  d="M 232 190 Q 302 228 372 190"
                  fill="none"
                  stroke="#0284c7"
                  strokeWidth="3"
                  strokeDasharray="6 4"
                />

                {/* Buried Utility 1: Water Pipe (Blue) */}
                <g>
                  <rect x="45" y="198" width="215" height="22" rx="11" fill="#2563eb" />
                  <circle cx="260" cy="209" r="14" fill="#1d4ed8" stroke="#ffffff" strokeWidth="3" />
                  <rect x="65" y="164" width="110" height="24" rx="6" fill="#ffffff" />
                  <text x="120" y="180" textAnchor="middle" fill="#0f172a" fontSize="12" fontWeight="700" fontFamily="Inter, sans-serif">
                    Water Pipe
                  </text>
                </g>

                {/* Buried Utility 2: Underground Pipe Target (Teal Highlight) */}
                <g>
                  <circle cx="302" cy="272" r="24" fill="#0d9488" fillOpacity="0.22" stroke="#0d9488" strokeWidth="3" strokeDasharray="5 4" />
                  <circle cx="302" cy="272" r="14" fill="#0f766e" stroke="#ffffff" strokeWidth="3" />
                  <rect x="234" y="308" width="136" height="26" rx="6" fill="#ffffff" />
                  <text x="302" y="325" textAnchor="middle" fill="#0f172a" fontSize="12" fontWeight="700" fontFamily="Inter, sans-serif">
                    Buried Metal Pipe
                  </text>
                </g>

                {/* Buried Utility 3: Power / Gas Line (Amber) */}
                <g>
                  <rect x="405" y="232" width="195" height="18" rx="9" fill="#d97706" />
                  <circle cx="405" cy="241" r="12" fill="#b45309" stroke="#ffffff" strokeWidth="3" />
                  <rect x="435" y="196" width="130" height="24" rx="6" fill="#ffffff" />
                  <text x="500" y="212" textAnchor="middle" fill="#0f172a" fontSize="12" fontWeight="700" fontFamily="Inter, sans-serif">
                    Utility Line
                  </text>
                </g>

                {/* Surface label */}
                <rect x="16" y="16" width="166" height="28" rx="8" fill="#ffffff" stroke="#e2e8f0" />
                <text x="99" y="34" textAnchor="middle" fill="#0f172a" fontSize="12" fontWeight="600" fontFamily="Inter, sans-serif">
                  Ground Radar Scanner
                </text>
              </svg>
            </div>
          </div>
        </div>
      </section>

      {/* Simple Three-Step Explanation */}
      <section className="space-y-4">
        <div className="text-center">
          <h3 className="text-2xl font-bold text-navy-900">How It Works in 3 Simple Steps</h3>
          <p className="mt-1 text-sm text-slate-600">
            No engineering background required—follow three clear steps from scan to safety check.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
          <div className="panel-surface rounded-2xl p-6">
            <div className="flex items-center justify-between">
              <span className="rounded-full bg-teal-50 px-3 py-1 text-xs font-bold tracking-wide text-teal-700">
                STEP 1: SCAN
              </span>
              <Radar className="h-5 w-5 text-teal-600" />
            </div>
            <h4 className="mt-4 text-lg font-bold text-navy-900">Collect Radar Scan</h4>
            <p className="mt-2 text-sm leading-relaxed text-slate-600">
              Collect underground radar information by picking an existing ground scan or uploading
              your own scan image.
            </p>
          </div>

          <div className="panel-surface rounded-2xl p-6">
            <div className="flex items-center justify-between">
              <span className="rounded-full bg-blue-50 px-3 py-1 text-xs font-bold tracking-wide text-blue-700">
                STEP 2: ANALYSE
              </span>
              <Search className="h-5 w-5 text-blue-600" />
            </div>
            <h4 className="mt-4 text-lg font-bold text-navy-900">Check Radar Signals</h4>
            <p className="mt-2 text-sm leading-relaxed text-slate-600">
              Study radar signals to identify possible underground objects and remove ground-surface
              glare.
            </p>
          </div>

          <div className="panel-surface rounded-2xl p-6">
            <div className="flex items-center justify-between">
              <span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-bold tracking-wide text-emerald-700">
                STEP 3: UNDERSTAND
              </span>
              <Eye className="h-5 w-5 text-emerald-600" />
            </div>
            <h4 className="mt-4 text-lg font-bold text-navy-900">Read Plain Results</h4>
            <p className="mt-2 text-sm leading-relaxed text-slate-600">
              View possible underground utility locations and clear, plain-English analysis results
              before you dig.
            </p>
          </div>
        </div>
      </section>

      {/* Reassuring Safety & Quick Links */}
      <section className="panel-surface flex flex-col items-start justify-between gap-4 rounded-2xl p-6 sm:flex-row sm:items-center">
        <div className="flex items-start gap-3">
          <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-teal-600" />
          <div>
            <h4 className="text-base font-bold text-navy-900">
              Ready to check a ground scan?
            </h4>
            <p className="mt-0.5 text-sm text-slate-600">
              Pick one of our {scanCount || 10} available pipe scans or upload your own scan image to
              begin.
            </p>
          </div>
        </div>
        <div className="flex flex-wrap gap-3">
          <button
            type="button"
            onClick={() => onNavigate('scan')}
            className="rounded-xl bg-navy-900 px-5 py-2.5 text-sm font-semibold text-white hover:bg-navy-800"
          >
            Start a Scan
          </button>
          <button
            type="button"
            onClick={() => onNavigate('find-pipes')}
            className="rounded-xl border border-slate-300 bg-white px-5 py-2.5 text-sm font-semibold text-navy-900 hover:bg-slate-50"
          >
            How Detection Works
          </button>
        </div>
      </section>
    </div>
  );
};
