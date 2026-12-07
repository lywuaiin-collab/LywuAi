import React, { useState, useEffect } from 'react';
import type { User, Site, SiteContent, Subscription, TrialStatus } from '@lywuai/shared';
import { fetchMe, fetchUserSites, fetchSite, deleteSite, logoutUser, getSubscriptionStatus } from './api';
import { Navbar } from './components/Navbar';
import { Dashboard } from './components/Dashboard';
import { TemplatePicker } from './components/TemplatePicker';
import { Editor } from './components/Editor';
import { AuthModal } from './components/AuthModal';
import { SubmissionsModal } from './components/SubmissionsModal';
import { UserGuideModal } from './components/UserGuideModal';
import { TemplateShowcase } from './components/TemplateShowcase';
import { BuilderAiAssistant } from './components/BuilderAiAssistant';
import { PolicyModal, type PolicyTab } from './components/PolicyModal';

export const App: React.FC = () => {
  const [user, setUser] = useState<User | null>(null);
  const [sites, setSites] = useState<Site[]>([]);
  const [loading, setLoading] = useState(true);

  // View state: 'dashboard' | 'template_picker' | 'editor'
  const [view, setView] = useState<'dashboard' | 'template_picker' | 'editor'>('dashboard');
  const [activeSite, setActiveSite] = useState<(Site & { content: SiteContent }) | null>(null);

  // Modal states
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [submissionsSite, setSubmissionsSite] = useState<Site | null>(null);
  const [guideModalOpen, setGuideModalOpen] = useState(false);
  const [policyModalOpen, setPolicyModalOpen] = useState(false);
  const [policyTab, setPolicyTab] = useState<PolicyTab>('terms');
  const [subscription, setSubscription] = useState<Subscription | null>(null);
  const [trial, setTrial] = useState<TrialStatus | null>(null);

  useEffect(() => {
    initApp();

    // Check for deep-linked policy URLs (e.g. /terms, /privacy, /refund, /contact)
    const path = window.location.pathname.toLowerCase().replace(/^\/+|\/+$/g, '');
    if (path === 'terms' || path === 'terms-and-conditions') {
      setPolicyTab('terms');
      setPolicyModalOpen(true);
    } else if (path === 'privacy' || path === 'privacy-policy') {
      setPolicyTab('privacy');
      setPolicyModalOpen(true);
    } else if (path === 'refund' || path === 'refund-policy' || path === 'cancellation-policy') {
      setPolicyTab('refund');
      setPolicyModalOpen(true);
    } else if (path === 'contact' || path === 'contact-us') {
      setPolicyTab('contact');
      setPolicyModalOpen(true);
    } else if (path === 'shipping' || path === 'delivery') {
      setPolicyTab('shipping');
      setPolicyModalOpen(true);
    } else if (path === 'pricing') {
      // Open pricing modal or scroll to pricing section
    }
  }, []);

  const initApp = async () => {
    setLoading(true);
    const currentUser = await fetchMe();
    setUser(currentUser);
    if (currentUser) {
      const userSites = await fetchUserSites();
      setSites(userSites);
      const subResult = await getSubscriptionStatus();
      setSubscription(subResult.subscription);
      if (subResult.trial) setTrial(subResult.trial);
    }
    setLoading(false);
  };

  const handleEditSite = async (siteId: string) => {
    const res = await fetchSite(siteId);
    if (res.site) {
      setActiveSite(res.site);
      setView('editor');
    } else {
      alert('Could not load site');
    }
  };

  const handleSiteCreated = async (siteId: string) => {
    const res = await fetchSite(siteId);
    if (res.site) {
      setActiveSite(res.site);
      setView('editor');
      const updatedSites = await fetchUserSites();
      setSites(updatedSites);
    }
  };

  const handleDeleteSite = async (siteId: string) => {
    const ok = await deleteSite(siteId);
    if (ok) {
      setSites((prev) => prev.filter((s) => s.id !== s.id));
    } else {
      alert('Failed to delete site');
    }
  };

  const handleLogout = async () => {
    await logoutUser();
    setUser(null);
    setSites([]);
    setSubscription(null);
    setView('dashboard');
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <div className="flex flex-col items-center space-y-3">
          <div className="w-10 h-10 rounded-2xl bg-blue-600 text-white flex items-center justify-center font-black animate-pulse">
            L
          </div>
          <span className="text-xs font-bold text-slate-500">Loading LywuAi...</span>
        </div>
      </div>
    );
  }

  // If in Editor view, render full-screen editor
  if (view === 'editor' && activeSite) {
    return (
      <Editor
        initialSite={activeSite}
        subscription={subscription}
        trial={trial}
        onBack={() => {
          setView('dashboard');
          fetchUserSites().then(setSites);
        }}
        onSiteUpdated={(updated) => {
          setSites((prev) => prev.map((s) => (s.id === updated.id ? { ...s, ...updated } : s)));
        }}
      />
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      <Navbar
        user={user}
        subscription={subscription}
        trial={trial}
        onOpenAuth={() => setAuthModalOpen(true)}
        onLogout={handleLogout}
        onNewSite={() => {
          if (!user) {
            setAuthModalOpen(true);
          } else {
            setView('template_picker');
          }
        }}
        onGoHome={() => setView('dashboard')}
        onOpenGuide={() => setGuideModalOpen(true)}
      />

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {!user ? (
          // Landing View for Visitors â€” public, no login needed to browse
          <div>
            {/* â”€â”€ Hero â”€â”€ */}
            <div className="text-center py-16 sm:py-24 max-w-3xl mx-auto space-y-6">
              {/* Hero Badge */}
              <div className="inline-flex items-center px-3.5 py-1 rounded-full text-xs font-bold bg-emerald-50 text-emerald-700 border border-emerald-200 shadow-xs">
                âš¡ Just $1/Month â€¢ Custom Domain &amp; 24/7 AI Receptionist Included
              </div>

              <h1 className="text-4xl sm:text-6xl font-black text-slate-900 tracking-tight leading-none">
                Launch Your Business Website in 60 Seconds.
              </h1>
              <p className="text-base sm:text-lg text-slate-600 leading-relaxed max-w-2xl mx-auto">
                Everything your business needs to get customers online â€” all for just <strong className="text-slate-900">$1/month</strong>:
              </p>

              <ul className="flex flex-wrap items-center justify-center gap-2.5 max-w-2xl mx-auto pt-1 text-xs font-bold">
                <li className="px-3.5 py-1.5 rounded-full bg-blue-50 text-blue-700 border border-blue-200">
                  ðŸŽ¨ Responsive Templates
                </li>
                <li className="px-3.5 py-1.5 rounded-full bg-purple-50 text-purple-700 border border-purple-200">
                  âœ¨ Smart AI Copy Generation
                </li>
                <li className="px-3.5 py-1.5 rounded-full bg-amber-50 text-amber-700 border border-amber-200">
                  âš¡ Instant Live Preview
                </li>
                <li className="px-3.5 py-1.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                  ðŸ’¬ 1-Click WhatsApp Chat
                </li>
                <li className="px-3.5 py-1.5 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-200">
                  ðŸ¤– 24/7 AI Receptionist
                </li>
                <li className="px-3.5 py-1.5 rounded-full bg-rose-50 text-rose-700 border border-rose-200">
                  ðŸŒ Your Own Custom Domain (+$1/mo extra)
                </li>
              </ul>
              
              <div className="flex flex-col sm:flex-row items-center justify-center gap-4 pt-4">
                <button
                  onClick={() => setAuthModalOpen(true)}
                  className="w-full sm:w-auto px-8 py-3.5 rounded-2xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-sm shadow-xl shadow-blue-500/25 transition transform hover:-translate-y-0.5"
                >
                  Get Started Free
                </button>
                <a
                  href="#templates"
                  className="w-full sm:w-auto px-6 py-3.5 rounded-2xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 font-bold text-sm transition"
                >
                  Browse Templates â†“
                </a>
              </div>

              {/* Simple 3-Step Setup */}
              <div className="pt-12">
                <div className="bg-white rounded-3xl border border-slate-200/90 p-6 sm:p-8 shadow-xs">
                  <div className="text-xs font-extrabold uppercase tracking-wider text-blue-600 mb-1">
                    Simple 3-Step Setup
                  </div>
                  <h2 className="text-xl sm:text-2xl font-black text-slate-900 mb-6">
                    No Coding. No Designers. Live in Minutes.
                  </h2>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 text-left">
                    <div className="flex items-start space-x-3">
                      <div className="w-8 h-8 rounded-xl bg-blue-600 text-white font-black text-sm flex items-center justify-center shrink-0">
                        1
                      </div>
                      <div>
                        <h3 className="font-bold text-sm text-slate-900">Pick Your Business Style</h3>
                        <p className="text-xs text-slate-500 mt-0.5 leading-relaxed">
                          Choose from 10 ready-made designs for local services, clinics, salons, restaurants, and more.
                        </p>
                      </div>
                    </div>
                    <div className="flex items-start space-x-3">
                      <div className="w-8 h-8 rounded-xl bg-blue-600 text-white font-black text-sm flex items-center justify-center shrink-0">
                        2
                      </div>
                      <div>
                        <h3 className="font-bold text-sm text-slate-900">Describe Your Business</h3>
                        <p className="text-xs text-slate-500 mt-0.5 leading-relaxed">
                          Tell our AI what you do in one sentence and it writes your headlines, services, and contact info.
                        </p>
                      </div>
                    </div>
                    <div className="flex items-start space-x-3">
                      <div className="w-8 h-8 rounded-xl bg-emerald-600 text-white font-black text-sm flex items-center justify-center shrink-0">
                        3
                      </div>
                      <div>
                        <h3 className="font-bold text-sm text-slate-900">Publish &amp; Get Leads</h3>
                        <p className="text-xs text-slate-500 mt-0.5 leading-relaxed">
                          Go live in 1 click, connect your own domain, and start receiving WhatsApp messages.
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Pricing Overview (Above Template Showcase) */}
            <section id="templates" className="py-16">
              <h2 className="text-3xl sm:text-4xl font-black text-slate-900 text-center mb-12">
                Browse Templates â†“
              </h2>
              
              <div className="max-w-xl mx-auto bg-gradient-to-br from-blue-600 via-indigo-600 to-purple-700 rounded-3xl p-8 sm:p-12 text-white text-center shadow-2xl shadow-blue-500/25">
                <div className="text-2xl sm:text-3xl font-black mb-4">âš¡ AI Business Website</div>
                
                <div className="flex items-baseline justify-center gap-2 mb-6">
                  <span className="text-7xl sm:text-8xl font-extrabold leading-none">$1</span>
                  <span className="text-3xl opacity-90">/month</span>
                </div>

                <div className="bg-white/10 px-6 py-4 rounded-2xl mb-8 max-w-md mx-auto">
                  <h4 className="text-lg font-bold mb-2">ðŸ’³ Pricing Details</h4>
                  <p className="text-sm opacity-90">Only $3/year additional for your custom domain (optional but recommended)</p>
                </div>

                <ul className="list-none text-left max-w-md mx-auto mb-8 space-y-3">
                  <li className="flex items-center gap-3 py-2 border-b border-white/10">
                    <span className="text-lg">âœ“</span>
                    <span className="font-medium">All Features Included</span>
                  </li>
                  <li className="flex items-center gap-3 py-2 border-b border-white/10">
                    <span className="text-lg">âœ“</span>
                    <span className="font-medium">Mobile-responsive design</span>
                  </li>
                  <li className="flex items-center gap-3 py-2 border-b border-white/10">
                    <span className="text-lg">âœ“</span>
                    <span className="font-medium">WhatsApp chat widget</span>
                  </li>
                  <li className="flex items-center gap-3 py-2 border-b border-white/10">
                    <span className="text-lg">âœ“</span>
                    <span className="font-medium">24/7 AI Receptionist</span>
                  </li>
                  <li className="flex items-center gap-3 py-2 border-b border-white/10">
                    <span className="text-lg">âœ“</span>
                    <span className="font-medium">Smart contact forms</span>
                  </li>
                  <li className="flex items-center gap-3 py-2 border-b border-white/10">
                    <span className="text-lg">âœ“</span>
                    <span className="font-medium">Social media integration</span>
                  </li>
                  <li className="flex items-center gap-3 py-2 border-b border-white/10">
                    <span className="text-lg">âœ“</span>
                    <span className="font-medium">Email &amp; phone CTAs</span>
                  </li>
                  <li className="flex items-center gap-3 py-2 border-t-0">
                    <span className="text-lg">âœ“</span>
                    <span className="font-medium">Instant loading speed</span>
                  </li>
                </ul>

                <button
                  onClick={() => setAuthModalOpen(true)}
                  className="inline-flex items-center gap-2 px-8 py-4 rounded-full bg-emerald-500 hover:bg-emerald-400 text-white font-black text-base shadow-xl shadow-emerald-500/30 transition-transform hover:-translate-y-0.5"
                >
                  Start Building â†’
                </button>
                
                <p className="mt-4 text-xs opacity-80">
                  No credit card required â€¢ Cancel anytime
                </p>
              </div>
            </section>

            {/* â”€â”€ Template Showcase â”€â”€ */}
            <TemplateShowcase onUseTemplate={() => setAuthModalOpen(true)} />
          </div>
        ) : view === 'template_picker' ? (
          <TemplatePicker
            onCancel={() => setView('dashboard')}
            onSiteCreated={handleSiteCreated}
          />
        ) : (
          <Dashboard
            user={user}
            sites={sites}
            subscription={subscription}
            trial={trial}
            onNewSite={() => setView('template_picker')}
            onEditSite={handleEditSite}
            onViewSubmissions={(s) => setSubmissionsSite(s)}
            onDeleteSite={handleDeleteSite}
            onUpgrade={() => {}}
          />
        )}
      </main>

      <footer className="border-t border-slate-200 bg-white py-8">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-4">
          <div className="flex flex-wrap items-center justify-center sm:justify-start gap-x-6 gap-y-2 text-xs font-semibold text-slate-600">
            <button
              onClick={() => { setPolicyTab('terms'); setPolicyModalOpen(true); }}
              className="hover:text-blue-600 transition"
            >
              Terms of Service
            </button>
            <button
              onClick={() => { setPolicyTab('privacy'); setPolicyModalOpen(true); }}
              className="hover:text-blue-600 transition"
            >
              Privacy Policy
            </button>
            <button
              onClick={() => { setPolicyTab('refund'); setPolicyModalOpen(true); }}
              className="hover:text-blue-600 transition"
            >
              Refund Policy
            </button>
            <button
              onClick={() => { setPolicyTab('contact'); setPolicyModalOpen(true); }}
              className="hover:text-blue-600 transition"
            >
              Contact Us
            </button>
          </div>

          <div className="flex flex-col sm:flex-row items-center justify-between text-xs text-slate-500 pt-4 border-t border-slate-100 space-y-3 sm:space-y-0">
            <div>Â© {new Date().getFullYear()} LywuAi â€” Launch Your Website Using AI. All rights reserved.</div>

            <div className="studio-credit inline-flex items-center gap-2.5 rounded-full border border-slate-200/90 px-4 py-1.5 bg-white/90">
              <span className="studio-credit__pulse h-2 w-2 shrink-0 rounded-full bg-amber-400" aria-hidden="true"></span>
              <span className="text-[10px] uppercase tracking-[0.15em] text-slate-400 font-bold">Designed by</span>
              <a
                href="https://growthmachinestudio.com/"
                target="_blank"
                rel="noopener noreferrer"
                className="relative z-10 font-bold text-slate-800 transition-colors hover:text-amber-600"
                aria-label="Designed by GrowthMachine Studio"
              >
                GrowthMachine Studio
              </a>
            </div>
          </div>
        </div>
      </footer>

      {/* Auth Modal */}
      <AuthModal
        isOpen={authModalOpen}
        onClose={() => setAuthModalOpen(false)}
        onSuccess={(loggedUser) => {
          setUser(loggedUser);
          fetchUserSites().then(setSites);
          getSubscriptionStatus().then((r) => {
            setSubscription(r.subscription);
            if (r.trial) setTrial(r.trial);
          });
        }}
      />

      {/* Submissions Inquiries Modal */}
      <SubmissionsModal
        site={submissionsSite}
        onClose={() => setSubmissionsSite(null)}
      />

      {/* User Quick Guide Modal */}
      <UserGuideModal
        isOpen={guideModalOpen}
        onClose={() => setGuideModalOpen(false)}
      />

      {/* Floating AI Builder Assistant Copilot */}
      <BuilderAiAssistant
        userEmail={user?.email}
        userName={user?.name || undefined}
      />

      {/* Compliance & Policy Modal */}
      <PolicyModal
        isOpen={policyModalOpen}
        initialTab={policyTab}
        onClose={() => setPolicyModalOpen(false)}
      />
    </div>
  );
};

