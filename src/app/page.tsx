'use client';

import Link from 'next/link';
import { 
  Shield, 
  Zap, 
  AlertTriangle, 
  BarChart3,
  ArrowRight,
  CheckCircle2,
  XCircle,
  Terminal,
  Wallet,
  Star,
} from 'lucide-react';

export default function HomePage() {
  return (
    <main className="min-h-screen bg-upcred-bg">
      {/* Hero Section */}
      <section className="relative overflow-hidden">
        {/* Background gradient */}
        <div className="absolute inset-0 bg-gradient-to-br from-upcred-accent/5 via-transparent to-avalanche-red/5" />
        
        {/* Grid pattern */}
        <div 
          className="absolute inset-0 opacity-5"
          style={{
            backgroundImage: `linear-gradient(rgba(255,255,255,0.1) 1px, transparent 1px),
                              linear-gradient(90deg, rgba(255,255,255,0.1) 1px, transparent 1px)`,
            backgroundSize: '50px 50px',
          }}
        />
        
        <div className="relative max-w-6xl mx-auto px-6 pt-20 pb-32">
          {/* Badge */}
          <div className="flex justify-center mb-8">
            <span className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-upcred-surface border border-upcred-border text-sm text-gray-300">
              <span className="w-2 h-2 rounded-full bg-upcred-accent animate-pulse" />
              Built for the Avalanche x402 Hackathon
            </span>
          </div>
          
          {/* Main heading */}
          <h1 className="text-5xl md:text-7xl font-bold text-center mb-6 tracking-tight">
            <span className="text-white">Debug </span>
            <span className="text-gradient">x402</span>
            <span className="text-white"> Payments</span>
            <br />
            <span className="text-white">In </span>
            <span className="text-gradient">Seconds</span>
            <span className="text-white">, Not Hours</span>
          </h1>
          
          {/* Subtitle */}
          <p className="text-xl text-gray-400 text-center max-w-3xl mx-auto mb-12">
            Upcred validates your <strong className="text-white">Thirdweb + x402 + ERC-4337</strong> setup on{' '}
            <strong className="text-avalanche-red">Avalanche Fuji</strong>, interprets cryptic payment errors, 
            and surfaces agent trust via <strong className="text-white">Reap Protocol (ERC-8004)</strong>.
          </p>
          
          {/* CTA Buttons */}
          <div className="flex flex-col sm:flex-row items-center justify-center gap-4 mb-16">
            <Link 
              href="/dashboard"
              className="group flex items-center gap-2 px-8 py-4 bg-upcred-accent text-black font-bold rounded-xl text-lg transition-all hover:bg-opacity-90 hover:shadow-lg hover:shadow-upcred-accent/20"
            >
              Open Console
              <ArrowRight className="w-5 h-5 transition-transform group-hover:translate-x-1" />
            </Link>
            <a 
              href="https://github.com/avalanche-x402/upcred"
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-2 px-8 py-4 border border-upcred-border text-white font-semibold rounded-xl text-lg transition-all hover:bg-upcred-surface hover:border-upcred-accent/50"
            >
              <Terminal className="w-5 h-5" />
              View Source
            </a>
          </div>
          
          {/* Problem statements */}
          <div className="grid md:grid-cols-3 gap-6 max-w-4xl mx-auto">
            {[
              {
                icon: XCircle,
                text: '"Chain does not support EIP-7702"',
                color: 'text-red-400',
              },
              {
                icon: AlertTriangle,
                text: '"BUNDLER_CALL_FAILED" on Fuji',
                color: 'text-yellow-400',
              },
              {
                icon: Wallet,
                text: 'Underfunded facilitator wallet',
                color: 'text-orange-400',
              },
            ].map((problem, i) => (
              <div 
                key={i}
                className="flex items-center gap-3 px-4 py-3 bg-upcred-surface/50 border border-upcred-border rounded-lg"
              >
                <problem.icon className={`w-5 h-5 ${problem.color} flex-shrink-0`} />
                <span className="text-sm text-gray-300 font-mono">{problem.text}</span>
              </div>
            ))}
          </div>
        </div>
      </section>
      
      {/* Features Section */}
      <section className="py-24 bg-upcred-surface/30 border-t border-b border-upcred-border">
        <div className="max-w-6xl mx-auto px-6">
          <h2 className="text-3xl font-bold text-center mb-4">
            Everything You Need to Ship Reliably
          </h2>
          <p className="text-gray-400 text-center mb-16 max-w-2xl mx-auto">
            Upcred solves the real problems hackathon builders face with x402 payments.
            No more days wasted on misconfigurations.
          </p>
          
          <div className="grid md:grid-cols-2 gap-8">
            {/* Feature 1: Setup Wizard */}
            <div className="p-8 bg-upcred-bg border border-upcred-border rounded-2xl card-hover">
              <div className="w-12 h-12 rounded-xl bg-upcred-accent/10 flex items-center justify-center mb-6">
                <Shield className="w-6 h-6 text-upcred-accent" />
              </div>
              <h3 className="text-xl font-semibold mb-3">Setup Wizard</h3>
              <p className="text-gray-400 mb-6">
                Validates your entire Fuji + Thirdweb + x402 configuration before you waste hours debugging.
                Catches the #1 error: using ERC-7702 on Fuji (not supported yet!).
              </p>
              <ul className="space-y-2">
                {[
                  'Chain ID validation (must be 43113)',
                  'ERC-4337 vs 7702 detection',
                  'RPC endpoint health check',
                  'Facilitator balance monitoring',
                ].map((item, i) => (
                  <li key={i} className="flex items-center gap-2 text-sm text-gray-300">
                    <CheckCircle2 className="w-4 h-4 text-upcred-accent" />
                    {item}
                  </li>
                ))}
              </ul>
            </div>
            
            {/* Feature 2: Error Interpreter */}
            <div className="p-8 bg-upcred-bg border border-upcred-border rounded-2xl card-hover">
              <div className="w-12 h-12 rounded-xl bg-yellow-500/10 flex items-center justify-center mb-6">
                <Zap className="w-6 h-6 text-yellow-500" />
              </div>
              <h3 className="text-xl font-semibold mb-3">Error Interpreter</h3>
              <p className="text-gray-400 mb-6">
                Paste any x402 error JSON and get human-readable explanations with step-by-step fixes.
                Trained on real errors from the hackathon Discord.
              </p>
              <ul className="space-y-2">
                {[
                  'Pattern matching for 7+ error types',
                  'Thirdweb bundler error decoding',
                  'RPC rate limit detection',
                  'Concrete fix recommendations',
                ].map((item, i) => (
                  <li key={i} className="flex items-center gap-2 text-sm text-gray-300">
                    <CheckCircle2 className="w-4 h-4 text-yellow-500" />
                    {item}
                  </li>
                ))}
              </ul>
            </div>
            
            {/* Feature 3: Facilitator Health */}
            <div className="p-8 bg-upcred-bg border border-upcred-border rounded-2xl card-hover">
              <div className="w-12 h-12 rounded-xl bg-blue-500/10 flex items-center justify-center mb-6">
                <BarChart3 className="w-6 h-6 text-blue-500" />
              </div>
              <h3 className="text-xl font-semibold mb-3">Facilitator Health</h3>
              <p className="text-gray-400 mb-6">
                Monitor your facilitator wallet balance and RPC health over time.
                Get warned before you run out of gas during a demo.
              </p>
              <ul className="space-y-2">
                {[
                  'Real-time AVAX balance tracking',
                  'Historical health check logs',
                  'RPC latency monitoring',
                  'Low balance alerts',
                ].map((item, i) => (
                  <li key={i} className="flex items-center gap-2 text-sm text-gray-300">
                    <CheckCircle2 className="w-4 h-4 text-blue-500" />
                    {item}
                  </li>
                ))}
              </ul>
            </div>
            
            {/* Feature 4: Trust Integration */}
            <div className="p-8 bg-upcred-bg border border-upcred-border rounded-2xl card-hover">
              <div className="w-12 h-12 rounded-xl bg-purple-500/10 flex items-center justify-center mb-6">
                <Star className="w-6 h-6 text-purple-500" />
              </div>
              <h3 className="text-xl font-semibold mb-3">Reap Trust Integration</h3>
              <p className="text-gray-400 mb-6">
                Surface your agent&apos;s reputation via Reap Protocol (ERC-8004).
                Show judges your agent is trustworthy with real metrics.
              </p>
              <ul className="space-y-2">
                {[
                  'Agent registration with Reap',
                  'Reputation score display',
                  'Job history and volume',
                  'Trust badge generation',
                ].map((item, i) => (
                  <li key={i} className="flex items-center gap-2 text-sm text-gray-300">
                    <CheckCircle2 className="w-4 h-4 text-purple-500" />
                    {item}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </section>
      
      {/* Tech Stack Section */}
      <section className="py-24">
        <div className="max-w-6xl mx-auto px-6">
          <h2 className="text-2xl font-bold text-center mb-12">Built With</h2>
          
          <div className="flex flex-wrap justify-center gap-4">
            {[
              'Avalanche Fuji',
              'x402 Protocol',
              'Thirdweb SDK',
              'ERC-4337',
              'Reap Protocol',
              'ERC-8004',
              'Next.js 15',
              'TypeScript',
              'Prisma',
              'viem',
              'Tailwind CSS',
            ].map((tech) => (
              <span 
                key={tech}
                className="px-4 py-2 bg-upcred-surface border border-upcred-border rounded-lg text-sm text-gray-300"
              >
                {tech}
              </span>
            ))}
          </div>
        </div>
      </section>
      
      {/* CTA Section */}
      <section className="py-24 border-t border-upcred-border">
        <div className="max-w-3xl mx-auto px-6 text-center">
          <h2 className="text-4xl font-bold mb-6">
            Ready to Debug Faster?
          </h2>
          <p className="text-xl text-gray-400 mb-8">
            Don&apos;t let x402 configuration errors derail your hackathon project.
            Get validated in minutes.
          </p>
          <Link 
            href="/dashboard"
            className="inline-flex items-center gap-2 px-8 py-4 bg-upcred-accent text-black font-bold rounded-xl text-lg transition-all hover:bg-opacity-90 hover:shadow-lg hover:shadow-upcred-accent/20"
          >
            Open Upcred Console
            <ArrowRight className="w-5 h-5" />
          </Link>
        </div>
      </section>
      
      {/* Footer */}
      <footer className="py-8 border-t border-upcred-border">
        <div className="max-w-6xl mx-auto px-6 text-center">
          <p className="text-sm text-gray-500">
            Built with 💚 for the Avalanche x402 Hackathon •{' '}
            <a href="#" className="text-gray-400 hover:text-white">
              Upcred Team
            </a>
          </p>
        </div>
      </footer>
    </main>
  );
}
