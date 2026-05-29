import React, { useState, useEffect } from 'react';
import { api } from '../services/api';
import { 
  Bell, Check, Trash, ShieldAlert, AlertTriangle, Info, Clock, 
  RefreshCw, CheckCircle2
} from 'lucide-react';

export const Notifications: React.FC = () => {
  const [notifications, setNotifications] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchNotifs = async () => {
    setLoading(true);
    try {
      const res = await api.notifications.list();
      setNotifications(res);
    } catch (err: any) {
      setError(err.message || 'Failed to load notifications.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchNotifs();
  }, []);

  const handleMarkRead = async (id: number) => {
    try {
      await api.notifications.read(id);
      fetchNotifs();
    } catch (err) {
      console.error(err);
    }
  };

  const handleMarkAllRead = async () => {
    try {
      await api.notifications.readAll();
      fetchNotifs();
    } catch (err) {
      console.error(err);
    }
  };

  const unread = notifications.filter(n => !n.read);
  const read = notifications.filter(n => n.read);

  return (
    <div className="space-y-6 animate-fade-in">
      
      {/* Upper Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-silver-200 pb-4">
        <div>
          <h1 className="text-3xl font-extrabold text-silver-950 tracking-tight">Compliance Alerts</h1>
          <p className="text-silver-500 mt-1">Review system alerts, active contract expirations, and missing validation files.</p>
        </div>
        
        <div className="flex items-center space-x-2 self-start sm:self-auto">
          {unread.length > 0 && (
            <button
              onClick={handleMarkAllRead}
              className="bg-aviation-950 hover:bg-aviation-900 text-white px-4 py-2 rounded-xl text-xs font-semibold shadow-sm flex items-center space-x-1.5"
            >
              <CheckCircle2 className="w-4 h-4" />
              <span>Mark all read</span>
            </button>
          )}
          <button
            onClick={fetchNotifs}
            className="bg-white border border-silver-200 text-silver-700 px-4 py-2 rounded-xl text-xs font-semibold hover:bg-silver-50"
          >
            <RefreshCw className="w-4 h-4" />
          </button>
        </div>
      </div>

      <div className="grid lg:grid-cols-12 gap-8">
        
        {/* Left Side: Unread warnings (Priority) */}
        <div className="lg:col-span-8 space-y-4">
          <div className="bg-white rounded-2xl border border-silver-200 p-6 shadow-premium">
            <h3 className="text-md font-bold text-silver-900 mb-4 flex items-center space-x-2">
              <AlertTriangle className="w-5 h-5 text-amber-500" />
              <span>Pending Action Items ({unread.length})</span>
            </h3>

            {loading ? (
              <div className="py-12 text-center text-silver-400 flex flex-col items-center">
                <RefreshCw className="w-6 h-6 animate-spin mb-2" />
                <span>Checking logs...</span>
              </div>
            ) : unread.length === 0 ? (
              <div className="py-12 text-center text-silver-400 text-sm">
                No pending alerts. All partner metrics are currently compliant.
              </div>
            ) : (
              <div className="space-y-3">
                {unread.map((n) => (
                  <div key={n.id} className="p-4 bg-amber-50/30 border border-amber-100 rounded-xl flex items-start justify-between gap-4 animate-scale-in">
                    <div className="flex items-start space-x-3 text-xs">
                      {n.type === 'warning' ? (
                        <AlertTriangle className="w-5 h-5 text-amber-500 shrink-0 mt-0.5" />
                      ) : (
                        <Info className="w-5 h-5 text-blue-500 shrink-0 mt-0.5" />
                      )}
                      <div>
                        <h4 className="font-bold text-silver-900 text-sm">{n.title}</h4>
                        <p className="text-silver-600 mt-1 leading-relaxed font-medium">{n.message}</p>
                        <span className="text-[10px] text-silver-400 block font-mono mt-2 font-semibold">
                          Logged: {new Date(n.created_at).toLocaleString()}
                        </span>
                      </div>
                    </div>
                    <button 
                      onClick={() => handleMarkRead(n.id)}
                      className="bg-white hover:bg-silver-50 border border-silver-200 text-silver-700 p-1.5 rounded-lg text-xs font-bold shrink-0 flex items-center space-x-1"
                      title="Acknowledge and clear"
                    >
                      <Check className="w-4 h-4 text-emerald-600" />
                      <span className="hidden sm:inline-block">Clear</span>
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Right Side: Acknowledged logs */}
        <div className="lg:col-span-4 bg-white rounded-2xl border border-silver-200 p-6 shadow-premium flex flex-col justify-between">
          <div>
            <h3 className="text-md font-bold text-silver-900 mb-4 flex items-center space-x-2">
              <Check className="w-5 h-5 text-emerald-600" />
              <span>Cleared Alerts ({read.length})</span>
            </h3>

            <div className="space-y-3 max-h-[60vh] overflow-y-auto pr-1">
              {read.length === 0 ? (
                <div className="text-center text-xs text-silver-400 py-12">No acknowledged alerts logged in history</div>
              ) : (
                read.map((n) => (
                  <div key={n.id} className="p-3 border border-silver-100 rounded-xl bg-silver-50/50 text-xs">
                    <h4 className="font-bold text-silver-800 leading-tight">{n.title}</h4>
                    <p className="text-silver-500 mt-1 leading-normal truncate">{n.message}</p>
                    <span className="text-[9px] text-silver-400 font-mono block mt-1.5">Cleared: {new Date(n.created_at).toLocaleDateString()}</span>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>

      </div>

    </div>
  );
};
