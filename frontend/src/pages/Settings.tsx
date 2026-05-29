import React, { useState, useEffect } from 'react';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { 
  Settings as SettingsIcon, Shield, User as UserIcon, Globe, Lock, 
  Activity, RefreshCw, KeyRound, KeySquare
} from 'lucide-react';

export const Settings: React.FC = () => {
  const { user } = useAuth();
  
  const [auditLogs, setAuditLogs] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchAuditLogs = async () => {
    if (!user || (user.role !== 'Super Admin' && user.role !== 'Operations Manager')) {
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const logs = await api.analytics.getAuditLogs();
      setAuditLogs(logs);
    } catch (err: any) {
      setError(err.message || 'Failed to fetch security audit logs.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAuditLogs();
  }, [user]);

  const isAdmin = user && (user.role === 'Super Admin' || user.role === 'Operations Manager');

  return (
    <div className="space-y-8 animate-fade-in">
      
      {/* Upper header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-silver-200 pb-4">
        <div>
          <h1 className="text-3xl font-extrabold text-silver-950 tracking-tight">System Settings</h1>
          <p className="text-silver-500 mt-1">Review user roles, scope boundaries, and access security audit logs.</p>
        </div>
      </div>

      <div className="grid lg:grid-cols-12 gap-8">
        
        {/* LEFT COLUMN: USER INFORMATION CARD */}
        <div className="lg:col-span-4 bg-white rounded-2xl border border-silver-200 p-6 shadow-premium space-y-6">
          <div className="flex items-center space-x-2.5">
            <UserIcon className="w-5 h-5 text-aviation-600" />
            <h3 className="text-lg font-bold text-silver-900">User Profile</h3>
          </div>

          <div className="flex flex-col items-center justify-center p-6 bg-silver-50 rounded-2xl border border-silver-200">
            <div className="w-16 h-16 rounded-full bg-aviation-950 text-white flex items-center justify-center font-bold text-2xl shadow-inner mb-3 uppercase">
              {user?.name.substring(0,2)}
            </div>
            <h4 className="font-extrabold text-silver-900 text-lg leading-tight">{user?.name}</h4>
            <span className="text-xs font-semibold text-aviation-600 mt-1 uppercase tracking-wider">{user?.role}</span>
          </div>

          <div className="space-y-4 text-xs">
            <div>
              <span className="text-silver-400 block font-medium">Email Coordinates</span>
              <span className="font-semibold text-silver-800 font-mono mt-0.5 block">{user?.email}</span>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <span className="text-silver-400 block font-medium">Scope Region</span>
                <span className="font-bold text-silver-800 flex items-center mt-0.5">
                  <Globe className="w-3.5 h-3.5 mr-1 text-aviation-500" />
                  {user?.assigned_region || 'Global'}
                </span>
              </div>
              <div>
                <span className="text-silver-400 block font-medium">Security Clearance</span>
                <span className="font-bold text-silver-800 flex items-center mt-0.5">
                  <Shield className="w-3.5 h-3.5 mr-1 text-aviation-500" />
                  Level {user?.role === 'Super Admin' ? '1' : user?.role === 'Operations Manager' ? '2' : '3'}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* RIGHT COLUMN: SECURITY AUDIT TRAIL (RESTRICTED TO ADMINS/MANAGERS) */}
        <div className="lg:col-span-8 bg-white rounded-2xl border border-silver-200 p-6 shadow-premium space-y-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-2.5">
              <Shield className="w-5 h-5 text-aviation-600" />
              <h3 className="text-lg font-bold text-silver-900">Security Audit Trail</h3>
            </div>
            {isAdmin && (
              <button
                onClick={fetchAuditLogs}
                className="p-1.5 rounded-lg hover:bg-silver-100 text-silver-500"
                title="Refresh audit trail"
              >
                <RefreshCw className="w-4 h-4" />
              </button>
            )}
          </div>

          {!isAdmin ? (
            <div className="p-8 bg-silver-50 rounded-xl border border-silver-200 text-center text-xs text-silver-400 flex flex-col items-center">
              <Lock className="w-8 h-8 text-silver-300 mb-2" />
              <span>You do not have clearance level permissions to review the security transaction logs.</span>
            </div>
          ) : (
            <div className="space-y-4">
              <p className="text-xs text-silver-500 leading-normal">
                Verifies database CRUD audits, login operations, and contract document parser index logs.
              </p>

              <div className="divide-y divide-silver-100 max-h-96 overflow-y-auto pr-1">
                {loading ? (
                  <div className="py-12 text-center text-silver-400">
                    <RefreshCw className="w-6 h-6 animate-spin mb-2 mx-auto" />
                    <span>Retrieving log files...</span>
                  </div>
                ) : auditLogs.length === 0 ? (
                  <div className="py-12 text-center text-silver-400 text-xs">No audit logs recorded in database.</div>
                ) : (
                  auditLogs.map((log) => (
                    <div key={log.id} className="py-3.5 flex items-start justify-between text-xs hover:bg-silver-50/30 px-2 rounded-lg transition-colors">
                      <div className="flex-1 min-w-0 pr-4">
                        <p className="font-semibold text-silver-800 leading-normal">{log.action}</p>
                        <p className="text-[10px] text-silver-400 mt-1 font-mono">{log.user_email} &bull; {new Date(log.timestamp).toLocaleString()}</p>
                      </div>
                      <span className="text-[9px] font-mono font-bold uppercase tracking-wider text-aviation-700 bg-aviation-50 border border-aviation-100 px-2 py-0.5 rounded-md shrink-0">
                        {log.target_type}
                      </span>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}

        </div>

      </div>

    </div>
  );
};
