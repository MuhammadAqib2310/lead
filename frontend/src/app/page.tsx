import Link from "next/link";
import { LandingNav } from "@/components/landing-nav";

const features = [
  { icon: "🔍", title: "Smart Lead Search", desc: "Filter by industry, location, company size, revenue, and more with powerful AI-driven search." },
  { icon: "🤖", title: "AI Cold Emails", desc: "Generate personalized outreach with GPT-4. Tailored subject lines, hooks, and CTAs in seconds." },
  { icon: "🧠", title: "AI Lead Qualification", desc: "Describe your ideal customer — AI automatically scores and ranks matching leads for you." },
  { icon: "👥", title: "Team Collaboration", desc: "Invite teammates, assign leads, add notes, and track activity logs across your whole team." },
  { icon: "⚡", title: "Zapier & Slack Integrations", desc: "Connect to 5,000+ apps via Zapier. Auto-sync leads to HubSpot, Salesforce, or Slack." },
  { icon: "✅", title: "Email Verification", desc: "Bulk verify emails. Filter out invalid, disposable, and bounced addresses instantly." },
  { icon: "📊", title: "Weekly Reports", desc: "Every Monday, get a beautiful email report with searches, pipeline, and follow-up reminders." },
  { icon: "🔗", title: "Chrome Extension", desc: "On LinkedIn or any site — 1-click save any company as a lead directly into your account." },
  { icon: "✨", title: "Data Enrichment", desc: "Upload a CSV → missing emails, phones, and company data auto-filled from our database." },
  { icon: "🔀", title: "Duplicate Detection", desc: "Smart scan finds duplicate companies. Merge them with one click to keep data clean." },
  { icon: "📤", title: "Bulk Export", desc: "Export leads to CSV, Excel, JSON, or PDF with all contacts and AI scores included." },
  { icon: "🔑", title: "API Access", desc: "Full REST API with API keys. Integrate LeadGen directly into your own apps and workflows." },
];

const testimonials = [
  { name: "Sarah K.", role: "Head of Sales, TechFlow", quote: "We went from 20 to 200 qualified leads per week. The AI qualification alone is worth 10x the price.", avatar: "SK" },
  { name: "Marcus R.", role: "Founder, GrowthBase", quote: "The Chrome extension changed everything. I'm on LinkedIn and boom — lead saved. Takes 2 seconds.", avatar: "MR" },
  { name: "Priya M.", role: "BDR Manager, SaaScale", quote: "Weekly email reports keep my whole team on track. Everyone knows exactly where they stand.", avatar: "PM" },
];

const pricing = [
  { name: "Free", price: "$0", period: "/mo", searches: "50 searches/mo", ai: "5 AI credits", exports: "10 exports", features: ["Lead Search", "AI Email Generator", "CSV Export", "Chrome Extension"], highlight: false },
  { name: "Starter", price: "$49", period: "/mo", searches: "500 searches/mo", ai: "50 AI credits", exports: "100 exports", features: ["Everything in Free", "Email Verification", "Saved Lists", "Webhook Integrations"], highlight: false },
  { name: "Pro", price: "$149", period: "/mo", searches: "5,000 searches/mo", ai: "500 AI credits", exports: "Unlimited exports", features: ["Everything in Starter", "Team Collaboration", "AI Lead Qualification", "Weekly Reports", "Data Enrichment"], highlight: true },
  { name: "Enterprise", price: "$499", period: "/mo", searches: "Unlimited", ai: "Unlimited AI", exports: "Unlimited", features: ["Everything in Pro", "White Label", "API Access", "Duplicate Detection", "Priority Support", "Custom Integrations"], highlight: false },
];

export default function LandingPage() {
  return (
    <main className="min-h-screen bg-gradient-to-br from-blue-950 via-blue-900 to-indigo-900 text-white">
      {/* Nav */}
      <nav className="container mx-auto flex items-center justify-between py-5 px-6 sticky top-0 backdrop-blur-md bg-blue-950/70 z-10 border-b border-blue-800/50">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 bg-blue-400 rounded-lg flex items-center justify-center font-bold text-blue-950">L</div>
          <span className="font-bold text-xl">LeadGen SaaS</span>
        </div>
        <div className="hidden md:flex items-center gap-6 text-sm text-blue-300">
          <a href="#features" className="hover:text-white transition-colors">Features</a>
          <a href="#pricing" className="hover:text-white transition-colors">Pricing</a>
          <a href="#testimonials" className="hover:text-white transition-colors">Reviews</a>
        </div>
        <LandingNav />
      </nav>

      {/* Hero */}
      <section className="container mx-auto text-center py-28 px-6">
        <div className="inline-flex items-center gap-2 bg-blue-800/50 border border-blue-700 rounded-full px-4 py-1.5 text-sm mb-8">
          <span className="w-2 h-2 bg-green-400 rounded-full animate-pulse"></span>
          AI-Powered Lead Generation Platform
        </div>
        <h1 className="text-5xl md:text-7xl font-black mb-6 leading-tight tracking-tight">
          Find, Qualify &amp; Close<br />
          <span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-300 to-cyan-300">
            Your Best Leads
          </span>
        </h1>
        <p className="text-xl text-blue-200 max-w-2xl mx-auto mb-10 leading-relaxed">
          Search millions of verified B2B companies, score them with AI, sync to your CRM via Zapier,
          and close more deals — all in one platform.
        </p>
        <div className="flex gap-4 justify-center flex-wrap">
          <Link href="/register"
            className="px-8 py-4 bg-blue-400 text-blue-950 rounded-xl font-bold text-lg hover:bg-blue-300 transition-all hover:scale-105 shadow-lg shadow-blue-400/20">
            Start for Free →
          </Link>
          <Link href="/login"
            className="px-8 py-4 border border-blue-400 rounded-xl font-semibold text-lg hover:bg-blue-800/50 transition-colors">
            View Demo
          </Link>
        </div>
        {/* Trust badges */}
        <div className="flex items-center justify-center gap-6 mt-12 flex-wrap">
          {["✅ No credit card required", "🔒 SOC2 Compliant", "⚡ Setup in 2 minutes", "🌍 Trusted by 500+ teams"].map(b => (
            <span key={b} className="text-sm text-blue-300">{b}</span>
          ))}
        </div>
      </section>

      {/* Features */}
      <section id="features" className="container mx-auto py-24 px-6">
        <div className="text-center mb-14">
          <h2 className="text-4xl font-black mb-4">Everything You Need to Generate Leads</h2>
          <p className="text-blue-300 max-w-xl mx-auto">12 powerful features in one platform — from AI qualification to Chrome extension</p>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-4 gap-4">
          {features.map((f) => (
            <div key={f.title}
              className="bg-blue-800/20 border border-blue-700/50 rounded-2xl p-5 hover:bg-blue-800/40 hover:border-blue-600 transition-all group">
              <div className="text-3xl mb-3">{f.icon}</div>
              <h3 className="font-bold text-base mb-1.5 group-hover:text-blue-300 transition-colors">{f.title}</h3>
              <p className="text-blue-300 text-sm leading-relaxed">{f.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Demo Video Placeholder */}
      <section className="container mx-auto py-16 px-6">
        <div className="bg-blue-800/30 border border-blue-700 rounded-3xl p-12 text-center relative overflow-hidden">
          <div className="absolute inset-0 bg-gradient-to-r from-blue-600/10 to-indigo-600/10" />
          <div className="relative z-10">
            <div className="w-16 h-16 bg-blue-400 rounded-full flex items-center justify-center mx-auto mb-4 cursor-pointer hover:bg-blue-300 transition-colors">
              <svg className="w-7 h-7 text-blue-950 ml-1" fill="currentColor" viewBox="0 0 24 24">
                <path d="M8 5v14l11-7z"/>
              </svg>
            </div>
            <h3 className="text-2xl font-bold mb-2">See LeadGen in Action</h3>
            <p className="text-blue-300">Watch how to find 100 qualified leads in under 5 minutes</p>
          </div>
        </div>
      </section>

      {/* Testimonials */}
      <section id="testimonials" className="container mx-auto py-24 px-6">
        <h2 className="text-4xl font-black text-center mb-14">Loved by Sales Teams</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {testimonials.map((t) => (
            <div key={t.name} className="bg-blue-800/30 border border-blue-700 rounded-2xl p-6">
              <div className="flex gap-1 mb-4">
                {[...Array(5)].map((_, i) => (
                  <span key={i} className="text-yellow-400">★</span>
                ))}
              </div>
              <p className="text-blue-100 mb-5 leading-relaxed">&quot;{t.quote}&quot;</p>
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-blue-600 rounded-full flex items-center justify-center font-bold text-sm">
                  {t.avatar}
                </div>
                <div>
                  <p className="font-semibold text-sm">{t.name}</p>
                  <p className="text-blue-400 text-xs">{t.role}</p>
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Pricing */}
      <section id="pricing" className="container mx-auto py-24 px-6">
        <div className="text-center mb-14">
          <h2 className="text-4xl font-black mb-4">Simple, Transparent Pricing</h2>
          <p className="text-blue-300">Start free. Upgrade when you&apos;re ready. No hidden fees.</p>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5 max-w-6xl mx-auto">
          {pricing.map((p) => (
            <div key={p.name} className={`rounded-2xl p-6 border flex flex-col ${
              p.highlight
                ? "bg-blue-400 text-blue-950 border-blue-300 scale-105 shadow-2xl shadow-blue-400/30"
                : "bg-blue-800/30 border-blue-700/60"
            }`}>
              {p.highlight && (
                <div className="bg-blue-950 text-blue-300 text-xs font-bold px-3 py-1 rounded-full w-fit mb-3">
                  MOST POPULAR
                </div>
              )}
              <h3 className="font-black text-xl mb-1">{p.name}</h3>
              <div className="mb-1">
                <span className="text-4xl font-black">{p.price}</span>
                <span className={`text-sm ${p.highlight ? "text-blue-800" : "text-blue-400"}`}>{p.period}</span>
              </div>
              <p className={`text-sm mb-5 ${p.highlight ? "text-blue-800" : "text-blue-300"}`}>{p.searches}</p>
              <ul className="space-y-2 flex-1 mb-6">
                {p.features.map(f => (
                  <li key={f} className={`flex items-center gap-2 text-sm ${p.highlight ? "text-blue-900" : "text-blue-200"}`}>
                    <span className="text-green-500 font-bold">✓</span> {f}
                  </li>
                ))}
              </ul>
              <Link href="/register"
                className={`block text-center py-3 rounded-xl font-bold text-sm transition-all ${
                  p.highlight
                    ? "bg-blue-950 text-white hover:bg-blue-900"
                    : "bg-blue-600 hover:bg-blue-500 text-white"
                }`}>
                Get Started
              </Link>
            </div>
          ))}
        </div>
      </section>

      {/* CTA Banner */}
      <section className="container mx-auto py-16 px-6">
        <div className="bg-gradient-to-r from-blue-600 to-indigo-600 rounded-3xl p-12 text-center">
          <h2 className="text-4xl font-black mb-4">Ready to Find Your Next Customer?</h2>
          <p className="text-blue-100 mb-8 text-lg">Join 500+ sales teams generating leads with AI</p>
          <Link href="/register"
            className="px-10 py-4 bg-white text-blue-900 rounded-xl font-black text-lg hover:bg-blue-50 transition-all hover:scale-105 inline-block shadow-xl">
            Start Free Today →
          </Link>
        </div>
      </section>

      <footer className="text-center py-10 text-blue-400 text-sm border-t border-blue-800">
        <div className="flex items-center justify-center gap-2 mb-3">
          <div className="w-6 h-6 bg-blue-400 rounded flex items-center justify-center font-bold text-blue-950 text-xs">L</div>
          <span className="font-semibold text-blue-300">LeadGen SaaS</span>
        </div>
        <p>© 2024 LeadGen SaaS. All rights reserved. · <a href="#" className="hover:text-white">Privacy</a> · <a href="#" className="hover:text-white">Terms</a></p>
      </footer>
    </main>
  );
}
