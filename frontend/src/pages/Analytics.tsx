import React, { useState, useEffect } from 'react';
import { api } from '../services/api';
import { 
  BarChart, Bar, LineChart, Line, XAxis, YAxis, CartesianGrid, 
  Tooltip, Legend, ResponsiveContainer, PieChart, Pie, Cell, AreaChart, Area
} from 'recharts';
import { RefreshCw, TrendingUp, BarChart2, ShieldCheck, MapPin } from 'lucide-react';

export const Analytics: React.FC = () => {
  const [stats, setStats] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchAnalytics = async () => {
    setLoading(true);
    try {
      const res = await api.analytics.getStats();
      setStats(res);
    } catch (err: any) {
      setError(err.message || 'Failed to retrieve analytics metrics.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAnalytics();
  }, []);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-[60vh]">
        <RefreshCw className="w-8 h-8 text-aviation-600 animate-spin" />
        <span className="ml-3 text-silver-600 font-medium">Crunching cargo metrics database...</span>
      </div>
    );
  }

  if (error || !stats) {
    return (
      <div className="bg-red-50 text-red-700 p-6 rounded-xl border border-red-100 font-medium">
        Error loading analytics: {error}
      </div>
    );
  }

  const { charts } = stats;

  return (
    <div className="space-y-8 animate-fade-in">
      
      {/* Header */}
      <div className="flex items-center justify-between border-b border-silver-200 pb-4">
        <div>
          <h1 className="text-3xl font-extrabold text-silver-950 tracking-tight">Analytics Board</h1>
          <p className="text-silver-500 mt-1">Deep-dive charts illustrating carrier capacities, route loads, SLA ratings, and yield values.</p>
        </div>
        <button
          onClick={fetchAnalytics}
          className="flex items-center space-x-2 bg-white border border-silver-200 text-silver-700 px-4 py-2 rounded-xl text-sm font-semibold hover:bg-silver-50 transition-colors"
        >
          <RefreshCw className="w-4 h-4" />
          <span>Reload Metrics</span>
        </button>
      </div>

      <div className="grid lg:grid-cols-12 gap-8">
        
        {/* Line Chart: Cargo Volume over time */}
        <div className="lg:col-span-8 bg-white rounded-2xl border border-silver-200 p-6 shadow-premium">
          <h3 className="text-lg font-bold text-silver-900 mb-4 flex items-center space-x-2">
            <TrendingUp className="w-5 h-5 text-aviation-600" />
            <span>Monthly Cargo Freight Tonnage (kg)</span>
          </h3>
          <div className="h-80 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={charts.monthlyCargoVolume} margin={{ top: 10, right: 10, left: -10, bottom: 0 }}>
                <defs>
                  <linearGradient id="colorVolume" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#4672B3" stopOpacity={0.2}/>
                    <stop offset="95%" stopColor="#4672B3" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E9ECEF" />
                <XAxis dataKey="month" stroke="#868E96" fontSize={11} tickLine={false} />
                <YAxis stroke="#868E96" fontSize={11} tickLine={false} />
                <Tooltip formatter={(v) => [`${v.toLocaleString()} kg`, 'Payload Tonnage']} />
                <Area type="monotone" dataKey="volume" stroke="#4672B3" strokeWidth={2.5} fillOpacity={1} fill="url(#colorVolume)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Pie Chart: Carrier Utilization */}
        <div className="lg:col-span-4 bg-white rounded-2xl border border-silver-200 p-6 shadow-premium flex flex-col justify-between">
          <h3 className="text-lg font-bold text-silver-900 mb-2 flex items-center space-x-2">
            <BarChart2 className="w-5 h-5 text-aviation-600" />
            <span>BSA Share Split</span>
          </h3>
          <div className="h-64 w-full flex items-center justify-center">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={charts.carrierShare}
                  cx="50%"
                  cy="50%"
                  outerRadius={80}
                  innerRadius={50}
                  dataKey="value"
                  label={({ name, percent }) => `${name.substring(0, 8)}... (${(percent * 100).toFixed(0)}%)`}
                  labelLine={false}
                >
                  {charts.carrierShare.map((entry: any, index: number) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="space-y-1 mt-4">
            {charts.carrierShare.map((entry: any, index: number) => (
              <div key={index} className="flex justify-between items-center text-xs">
                <span className="text-silver-500 font-medium flex items-center">
                  <span className="w-2.5 h-2.5 rounded-full mr-2" style={{ backgroundColor: entry.color }} />
                  {entry.name}
                </span>
                <span className="font-bold text-silver-800">{entry.value}%</span>
              </div>
            ))}
          </div>
        </div>

        {/* Bar Chart: Revenue yields */}
        <div className="lg:col-span-6 bg-white rounded-2xl border border-silver-200 p-6 shadow-premium">
          <h3 className="text-lg font-bold text-silver-900 mb-4 flex items-center space-x-2">
            <DollarSignIcon className="w-5 h-5 text-aviation-600" />
            <span>Monthly Invoiced Yield Revenues ($ USD)</span>
          </h3>
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={charts.monthlyCargoVolume} margin={{ top: 10, right: 10, left: -10, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E9ECEF" />
                <XAxis dataKey="month" stroke="#868E96" fontSize={11} tickLine={false} />
                <YAxis stroke="#868E96" fontSize={11} tickLine={false} />
                <Tooltip formatter={(v) => [`$${v.toLocaleString()}`, 'Yield Invoice Revenue']} />
                <Bar dataKey="revenue" fill="#34558F" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Regional performance bar metrics */}
        <div className="lg:col-span-6 bg-white rounded-2xl border border-silver-200 p-6 shadow-premium">
          <h3 className="text-lg font-bold text-silver-900 mb-4 flex items-center space-x-2">
            <MapPin className="w-5 h-5 text-aviation-600" />
            <span>Regional SLA Performance & volume Metrics</span>
          </h3>
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={charts.regionMetrics} layout="vertical" margin={{ top: 10, right: 10, left: 10, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#E9ECEF" />
                <XAxis type="number" stroke="#868E96" fontSize={11} tickLine={false} />
                <YAxis dataKey="name" type="category" stroke="#868E96" fontSize={11} tickLine={false} />
                <Tooltip formatter={(v) => [`${v}%`, 'SLA Fulfillment Rate']} />
                <Bar dataKey="performance" fill="#4672B3" radius={[0, 4, 4, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

      </div>

    </div>
  );
};

// Quick helper icon since lucide DollarSign is renamed
const DollarSignIcon: React.FC<{ className?: string }> = ({ className }) => (
  <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}>
    <line x1="12" y1="1" x2="12" y2="23"></line>
    <path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"></path>
  </svg>
);
