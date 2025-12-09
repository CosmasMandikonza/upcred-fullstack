'use client';

import { useState } from 'react';
import Link from 'next/link';
import { 
  Shield, 
  Zap, 
  BarChart3,
  Star,
  ArrowLeft,
  ExternalLink,
} from 'lucide-react';
import SetupWizard from '@/components/SetupWizard';
import ErrorInterpreter from '@/components/ErrorInterpreter';
import FacilitatorHealth from '@/components/FacilitatorHealth';

type TabId = 'setup' | 'errors' | 'health';

interface Tab {
  id: TabId;
  name: string;
  icon: typeof Shield;
  description: string;
}

const tabs: Tab[] = [
  {
    id: 'setup',
    name: 'Setup Wizard',
    icon: Shield,
    description: 'Validate your Fuji + x402 configuration',
  },
  {
    id: 'errors',
    name: 'Error Interpreter',
    icon: Zap,
    description: 'Decode x402 payment errors',
  },
  {
    id: 'health',
    name: 'Facilitator Health',
    icon: BarChart3,
    description: 'Monitor wallet balance & RPC status',
  },
];

export default function DashboardPage() {
  const [activeTab, setActiveTab] = useState<TabId>('setup');
  
  return (
    <div className="min-h-screen bg-upcred-bg">
      {/* Header */}
      <header className="border-b border-upcred-border bg-upcred-surface/50 backdrop-blur-sm sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-6 py-4">
          <div className="flex items-center justify-between">
            {/* Logo & back link */}
            <div className="flex items-center gap-4">
              <Link 
                href="/"
                className="flex items-center gap-2 text-gray-400 hover:text-white transition-colors"
              >
                <ArrowLeft className="w-4 h-4" />
                <span className="text-sm">Back</span>
              </Link>
              <div className="h-6 w-px bg-upcred-border" />
              <h1 className="text-xl font-bold">
                <span className="text-gradient">Upcred</span>
                <span className="text-gray-400 font-normal ml-2">Console</span>
              </h1>
            </div>
            
            {/* External links */}
            <div className="flex items-center gap-4">
              <a
                href="https://core.app/tools/testnet-faucet/"
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-1 text-sm text-gray-400 hover:text-white transition-colors"
              >
                Fuji Faucet
                <ExternalLink className="w-3 h-3" />
              </a>
              <a
                href="https://subnets-test.avax.network/"
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-1 text-sm text-gray-400 hover:text-white transition-colors"
              >
                Explorer
                <ExternalLink className="w-3 h-3" />
              </a>
            </div>
          </div>
        </div>
      </header>
      
      <div className="max-w-7xl mx-auto px-6 py-8">
        {/* Workflow Banner */}
        <div className="mb-6 rounded-xl border border-upcred-border bg-upcred-surface/50 p-4 text-sm flex flex-wrap gap-4 items-center">
          <span className="font-semibold text-white">Workflow:</span>
          <span className="flex items-center gap-2 text-gray-300">
            <span className="text-lg">1️⃣</span> Validate config (Setup Wizard)
          </span>
          <span className="text-gray-600">→</span>
          <span className="flex items-center gap-2 text-gray-300">
            <span className="text-lg">2️⃣</span> Paste error (Error Interpreter)
          </span>
          <span className="text-gray-600">→</span>
          <span className="flex items-center gap-2 text-gray-300">
            <span className="text-lg">3️⃣</span> Check facilitator &amp; trust (Health + Reap)
          </span>
        </div>
        
        <div className="flex flex-col lg:flex-row gap-8">
          {/* Sidebar / Tab Navigation */}
          <nav className="lg:w-64 flex-shrink-0">
            <div className="space-y-2">
              {tabs.map((tab) => {
                const Icon = tab.icon;
                const isActive = activeTab === tab.id;
                
                return (
                  <button
                    key={tab.id}
                    onClick={() => setActiveTab(tab.id)}
                    className={`w-full text-left p-4 rounded-xl border transition-all duration-200 ${
                      isActive
                        ? 'bg-upcred-accent/10 border-upcred-accent/50 text-white'
                        : 'bg-upcred-surface border-upcred-border text-gray-400 hover:text-white hover:border-upcred-border/80'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <Icon className={`w-5 h-5 ${isActive ? 'text-upcred-accent' : ''}`} />
                      <div>
                        <div className="font-medium">{tab.name}</div>
                        <div className="text-xs text-gray-500">{tab.description}</div>
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
            
            {/* Quick info card */}
            <div className="mt-8 p-4 bg-upcred-surface border border-upcred-border rounded-xl">
              <div className="flex items-center gap-2 mb-3">
                <Star className="w-4 h-4 text-purple-400" />
                <span className="text-sm font-medium text-white">Reap Protocol</span>
              </div>
              <p className="text-xs text-gray-400 mb-3">
                Agent trust metrics are powered by Reap Protocol (ERC-8004). 
                Enter an agent address in Setup Wizard to view trust data.
              </p>
              <a
                href="https://reap.network"
                target="_blank"
                rel="noopener noreferrer"
                className="text-xs text-upcred-accent hover:underline flex items-center gap-1"
              >
                Learn about Reap
                <ExternalLink className="w-3 h-3" />
              </a>
            </div>
            
            {/* Network indicator */}
            <div className="mt-4 p-4 bg-avalanche-dark/50 border border-avalanche-red/20 rounded-xl">
              <div className="flex items-center gap-2">
                <div className="w-2 h-2 rounded-full bg-avalanche-red animate-pulse" />
                <span className="text-sm text-gray-300">Avalanche Fuji</span>
              </div>
              <p className="text-xs text-gray-500 mt-2">
                Chain ID: 43113
              </p>
            </div>
          </nav>
          
          {/* Main Content */}
          <main className="flex-1 min-w-0">
            <div className="animate-fade-in">
              {activeTab === 'setup' && <SetupWizard />}
              {activeTab === 'errors' && <ErrorInterpreter />}
              {activeTab === 'health' && <FacilitatorHealth />}
            </div>
          </main>
        </div>
      </div>
    </div>
  );
}
