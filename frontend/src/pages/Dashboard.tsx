import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../services/api';
import { 
  Building2, HardHat, Truck, FileSignature, AlertCircle, 
  MapPin, Activity, HeartPulse, RefreshCw, ChevronRight, TrendingUp
} from 'lucide-react';
import { 
  LineChart, Line, BarChart, Bar, XAxis, YAxis, CartesianGrid, 
  Tooltip, ResponsiveContainer, PieChart, Pie, Cell, Legend 
} from 'recharts';

export const Dashboard: React.FC = () => {
  const navigate = useNavigate();
  const [stats, setStats] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchStats = async () => {
    setLoading(true);
    try {
      const res = await api.analytics.getStats();
      setStats(res);
    } catch (err: any) {
      setError(err.message || 'Failed to fetch dashboard statistics.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchStats();
  }, []);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-[60vh]">
        <RefreshCw className="w-8 h-8 text-aviation-600 animate-spin" />
        <span className="ml-3 text-silver-600 font-medium">Loading logistics operational data...</span>
      </div>
    );
  }

  if (error || !stats) {
    return (
      <div className="bg-red-50 text-red-700 p-6 rounded-xl border border-red-100 font-medium">
        Error loading dashboard: {error}
      </div>
    );
  }

  const { summary, charts, recentActivity } = stats;

  // KPIs definition list
  const kpis = [
    { name: 'Total Partners', value: summary.totalPartners, icon: Building2, color: 'text-blue-600 bg-blue-50 border-blue-100', desc: 'Active logistics contracts' },
    { name: 'Active Airlines', value: summary.activeAirlines, icon: Building2, desc: 'Direct belly & freighter carriers', color: 'text-indigo-600 bg-indigo-50 border-indigo-100' },
    { name: 'Airport Agents', value: summary.airportAgents, icon: HardHat, desc: 'Ground handlers & hubs', color: 'text-sky-600 bg-sky-50 border-sky-100' },
    { name: 'Transport Vendors', value: summary.transportVendors, icon: Truck, desc: 'First/Last mile trucking', color: 'text-amber-600 bg-amber-50 border-amber-100' },
    { name: 'Active Contracts', value: summary.activeContracts, icon: FileSignature, desc: 'Legally signed BSAs', color: 'text-emerald-600 bg-emerald-50 border-emerald-100' },
    { name: 'Expiring Contracts', value: summary.expiringContracts, icon: AlertCircle, desc: 'Expires in under 90 days', color: summary.expiringContracts > 0 ? 'text-rose-600 bg-rose-50 border-rose-100 font-bold' : 'text-silver-500 bg-silver-50 border-silver-100' },
    { name: 'Service Regions', value: summary.serviceRegions, icon: MapPin, desc: 'Monitored hub locations', color: 'text-purple-600 bg-purple-50 border-purple-100' },
  ];

  return (
    <div className="space-y-8 animate-fade-in">
      
      {/* Page Title Row */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-extrabold text-silver-950 tracking-tight">CargoLink Pro Overview</h1>
          <p className="text-silver-500 mt-1">Live metrics across airline partnerships, rate agreements, and contract health scores.</p>
        </div>
        <button
          onClick={fetchStats}
          className="flex items-center space-x-2 bg-white border border-silver-200 text-silver-700 px-4 py-2 rounded-xl text-sm font-semibold hover:bg-silver-50 transition-colors shadow-premium self-start md:self-auto"
        >
          <RefreshCw className="w-4 h-4" />
          <span>Refresh Data</span>
        </button>
      </div>

      {/* KPI GRID CONTAINER */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
        
        {kpis.map((kpi, idx) => {
          const Icon = kpi.icon;
          return (
            <div key={idx} className="bg-white rounded-2xl border border-silver-200 p-5 shadow-premium hover-scale flex flex-col justify-between">
              <div className="flex items-start justify-between">
                <div className="flex flex-col">
                  <span className="text-xs font-semibold text-silver-500 uppercase tracking-wider">{kpi.name}</span>
                  <span className="text-2xl md:text-3xl font-extrabold text-silver-900 mt-1">{kpi.value}</span>
                </div>
                <div className={`p-2.5 rounded-xl border ${kpi.color}`}>
                  <Icon className="w-5 h-5" />
                </div>
              </div>
              <span className="text-[11px] text-silver-400 mt-3 truncate">{kpi.desc}</span>
            </div>
          );
        })}

        {/* Partner Health Score Gauge */}
        <div className="bg-white rounded-2xl border border-silver-200 p-5 shadow-premium hover-scale flex flex-col justify-between col-span-2 md:col-span-1">
          <div className="flex items-start justify-between">
            <div className="flex flex-col">
              <span className="text-xs font-semibold text-silver-500 uppercase tracking-wider">Partner Health Score</span>
              <span className="text-2xl md:text-3xl font-extrabold text-silver-900 mt-1">{summary.partnerHealthScore}%</span>
            </div>
            <div className="p-2.5 rounded-xl border text-emerald-600 bg-emerald-50 border-emerald-100">
              <HeartPulse className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-3 flex items-center justify-between text-[11px]">
            <span className="text-silver-400">Compliance & SLAs: Optimal</span>
            <div className="w-16 bg-silver-200 h-1.5 rounded-full overflow-hidden">
              <div 
                className="bg-emerald-500 h-full rounded-full" 
                style={{ width: `${summary.partnerHealthScore}%` }} 
              />
            </div>
          </div>
        </div>

      </div>

      {/* CHARTS LAYER */}
      <div className="grid lg:grid-cols-12 gap-8">
        
        {/* Main Line-Bar volume chart */}
        <div className="lg:col-span-8 bg-white rounded-2xl border border-silver-200 p-6 shadow-premium">
          <div className="flex items-center justify-between mb-6">
            <div className="flex flex-col">
              <span className="text-lg font-bold text-silver-900 leading-none">Cargo Volume & Freight Revenue Trends</span>
              <span className="text-xs text-silver-500 mt-1">Consolidated monthly payload tonnage and invoicing metrics.</span>
            </div>
            <div className="flex items-center space-x-2 text-xs font-semibold text-silver-500 bg-silver-50 px-3 py-1.5 rounded-lg border border-silver-200">
              <TrendingUp className="w-4 h-4 text-aviation-500" />
              <span>+12.8% Y-o-Y Increase</span>
            </div>
          </div>

          <div className="h-80 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={charts.monthlyCargoVolume} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E9ECEF" />
                <XAxis dataKey="month" stroke="#868E96" fontSize={11} tickLine={false} />
                <YAxis stroke="#868E96" fontSize={11} tickLine={false} />
                <Tooltip 
                  contentStyle={{ background: '#FFFFFF', borderRadius: '12px', border: '1px solid #CED4DA', boxShadow: '0 4px 12px rgba(0,0,0,0.05)' }} 
                  formatter={(val: any) => [`${val.toLocaleString()} kg`, 'Cargo Volume']}
                />
                <Line type="monotone" dataKey="volume" stroke="#34558F" strokeWidth={3} dot={{ r: 4 }} activeDot={{ r: 6 }} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Carrier Capacity Shares Pie Chart */}
        <div className="lg:col-span-4 bg-white rounded-2xl border border-silver-200 p-6 shadow-premium flex flex-col justify-between">
          <div>
            <h3 className="text-lg font-bold text-silver-900 leading-none">Carrier Allocation Shares</h3>
            <p className="text-xs text-silver-500 mt-1">Cargo allocations percentage split by airline partner.</p>
          </div>

          <div className="h-56 w-full relative flex items-center justify-center">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={charts.carrierShare}
                  cx="50%"
                  cy="50%"
                  innerRadius={60}
                  outerRadius={80}
                  paddingAngle={3}
                  dataKey="value"
                >
                  {charts.carrierShare.map((entry: any, index: number) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip formatter={(v) => `${v}%`} />
              </PieChart>
            </ResponsiveContainer>
            <div className="absolute flex flex-col text-center">
              <span className="text-2xl font-black text-silver-900">BSA</span>
              <span className="text-[10px] text-silver-400 font-bold uppercase tracking-wider">Allotment</span>
            </div>
          </div>

          <div className="space-y-1.5 mt-2">
            {charts.carrierShare.map((entry: any, idx: number) => (
              <div key={idx} className="flex items-center justify-between text-xs">
                <div className="flex items-center space-x-2">
                  <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: entry.color }} />
                  <span className="text-silver-700 font-medium">{entry.name}</span>
                </div>
                <span className="font-bold text-silver-900">{entry.value}%</span>
              </div>
            ))}
          </div>
        </div>

      </div>

      {/* LOWER ROW: REGIONAL SCOPE & RECENT ACTIVITIES */}
      <div className="grid lg:grid-cols-12 gap-8">
        
        {/* Regional Coverage Metrics */}
        <div className="lg:col-span-5 bg-white rounded-2xl border border-silver-200 p-6 shadow-premium flex flex-col justify-between">
          <div>
            <h3 className="text-lg font-bold text-silver-900 leading-none">Regional Performance</h3>
            <p className="text-xs text-silver-500 mt-1">Cargo volume and transit SLA rates by operational hub region.</p>
          </div>

          <div className="space-y-4 my-6">
            {charts.regionMetrics.map((reg: any, idx: number) => (
              <div key={idx} className="space-y-1">
                <div className="flex justify-between text-xs">
                  <span className="font-bold text-silver-800">{reg.name}</span>
                  <span className="text-silver-500">{(reg.volume / 1000).toFixed(0)}k kg &bull; <span className="font-semibold text-emerald-600">{reg.performance}% SLA</span></span>
                </div>
                <div className="w-full bg-silver-200 h-2 rounded-full overflow-hidden">
                  <div 
                    className="bg-aviation-500 h-full rounded-full" 
                    style={{ width: `${reg.performance}%` }} 
                  />
                </div>
              </div>
            ))}
          </div>

          <button 
            onClick={() => navigate('/regions')} 
            className="w-full bg-silver-50 border border-silver-200 hover:bg-silver-100 text-silver-700 text-xs py-2.5 rounded-xl font-bold transition-colors flex items-center justify-center"
          >
            <span>Configure Scope Service Areas</span>
            <ChevronRight className="w-4 h-4 ml-1" />
          </button>
        </div>

        {/* Audit Log / Recent Activities */}
        <div className="lg:col-span-7 bg-white rounded-2xl border border-silver-200 p-6 shadow-premium flex flex-col justify-between">
          <div>
            <h3 className="text-lg font-bold text-silver-900 leading-none">Security & Operations Log</h3>
            <p className="text-xs text-silver-500 mt-1">Recent audit activities logged on partner registries and contracts.</p>
          </div>

          <div className="my-5 divide-y divide-silver-100 max-h-64 overflow-y-auto pr-1">
            {recentActivity.map((log: any) => (
              <div key={log.id} className="py-3 flex items-start space-x-3 text-xs last:pb-0">
                <div className="p-1.5 rounded-lg bg-aviation-50 border border-aviation-100 text-aviation-600 shrink-0">
                  <Activity className="w-4 h-4" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-semibold text-silver-800 leading-normal">{log.action}</p>
                  <p className="text-silver-400 mt-0.5">{log.user_email} &bull; {new Date(log.timestamp).toLocaleTimeString()}</p>
                </div>
                <span className="text-[9px] font-bold tracking-widest text-silver-400 uppercase bg-silver-100 px-2 py-0.5 rounded-md shrink-0 self-center">
                  {log.target_type}
                </span>
              </div>
            ))}
          </div>

          <button 
            onClick={() => navigate('/settings')} 
            className="w-full bg-silver-50 border border-silver-200 hover:bg-silver-100 text-silver-700 text-xs py-2.5 rounded-xl font-bold transition-colors flex items-center justify-center"
          >
            <span>Review Full System Security Trail</span>
            <ChevronRight className="w-4 h-4 ml-1" />
          </button>
        </div>

      </div>

    </div>
  );
};
