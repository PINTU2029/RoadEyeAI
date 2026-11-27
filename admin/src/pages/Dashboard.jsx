import React from 'react';
import Navbar from '../components/Navbar';
import HeroControl from '../components/HeroControl';
import LiveMonitoring from '../components/LiveMonitoring';
import SmartSignal from '../components/SmartSignal';
import EmergencyAlert from '../components/EmergencyAlert';
import ViolationTable from '../components/ViolationTable';
import PredictionChart from '../components/PredictionChart';
import WeatherWidget from '../components/WeatherWidget';
import CitizenPanel from '../components/CitizenPanel';
import SourceSelector from '../components/SourceSelector';

export default function Dashboard() {
  return (
    <div className="min-h-screen bg-black text-white font-sans overflow-x-hidden selection:bg-blue-500/30">
      <Navbar />
      
      <main className="max-w-400 mx-auto pt-24 pb-12">
        <HeroControl />

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mt-6 px-6 relative z-10 items-start">
          {/* Main Column - Live Feeds */}
          <div className="lg:col-span-2 space-y-6">
            <LiveMonitoring />
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <SmartSignal />
              <PredictionChart />
            </div>
          </div>

          {/* Right Column - Side Panel */}
          <div className="flex flex-col gap-6">
            <SourceSelector />
            <EmergencyAlert />
            <ViolationTable />
            <WeatherWidget />
            <CitizenPanel />
          </div>
        </div>
      </main>

      {/* Grid Background Effect */}
      <div className="fixed inset-0 z-0 bg-[linear-gradient(rgba(255,255,255,0.02)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,0.02)_1px,transparent_1px)] bg-size-[50px_50px] pointer-events-none" />
      <div className="fixed inset-0 z-0 bg-[radial-gradient(circle_800px_at_50%_-100px,#0f172a,transparent)] pointer-events-none" />
    </div>
  );
}
