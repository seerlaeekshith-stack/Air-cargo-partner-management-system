import React, { useState, useEffect } from 'react';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { 
  Map, Plus, Edit3, Trash2, MapPin, Globe, CheckCircle2, 
  RefreshCw, X, ShieldAlert, Navigation
} from 'lucide-react';

export const Regions: React.FC = () => {
  const { hasRole } = useAuth();
  
  const [regions, setRegions] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  // Modals state
  const [showAddModal, setShowAddModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [editTarget, setEditTarget] = useState<any>(null);
  const [formError, setFormError] = useState<string | null>(null);

  // Form inputs
  const [formData, setFormData] = useState<any>({
    region_name: '',
    country: '',
    state: '',
    city: '',
    airport_codes: '',
    coverage_zones: ''
  });

  const loadData = async () => {
    setLoading(true);
    try {
      const data = await api.regions.list();
      setRegions(data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  // CRUD Actions
  const handleOpenAdd = () => {
    setFormError(null);
    setFormData({ region_name: '', country: '', state: '', city: '', airport_codes: '', coverage_zones: '' });
    setShowAddModal(true);
  };

  const handleAddSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    try {
      await api.regions.create(formData);
      setShowAddModal(false);
      loadData();
    } catch (err: any) {
      setFormError(err.message || 'Failed to create region');
    }
  };

  const handleOpenEdit = (reg: any) => {
    setFormError(null);
    setEditTarget(reg);
    setFormData({ ...reg });
    setShowEditModal(true);
  };

  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    try {
      await api.regions.update(editTarget.id, formData);
      setShowEditModal(false);
      loadData();
    } catch (err: any) {
      setFormError(err.message || 'Failed to update region');
    }
  };

  const handleDelete = async (id: number) => {
    if (!window.confirm('Delete this service region area?')) return;
    try {
      await api.regions.delete(id);
      loadData();
    } catch (err: any) {
      alert(err.message || 'Failed to delete region');
    }
  };

  const canWrite = hasRole(['Super Admin', 'Operations Manager', 'Regional Manager']);

  return (
    <div className="space-y-6 animate-fade-in">
      
      {/* Upper header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-extrabold text-silver-950 tracking-tight">Service Regions</h1>
          <p className="text-silver-500 mt-1">Manage global air logistics coverage zones, airport hubs, and corridor codes.</p>
        </div>
        {canWrite && (
          <button
            onClick={handleOpenAdd}
            className="flex items-center space-x-2 bg-aviation-950 text-white px-4 py-2.5 rounded-xl text-sm font-semibold hover:bg-aviation-900 transition-colors shadow-premium self-start sm:self-auto"
          >
            <Plus className="w-5 h-5" />
            <span>Add Coverage Area</span>
          </button>
        )}
      </div>

      {/* Grid listing */}
      <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
        
        {loading ? (
          <div className="col-span-full py-20 text-center text-silver-500 flex flex-col items-center justify-center">
            <RefreshCw className="w-8 h-8 animate-spin text-aviation-600 mb-2" />
            <span>Loading geographic databases...</span>
          </div>
        ) : (
          regions.map((reg) => (
            <div key={reg.id} className="bg-white rounded-2xl border border-silver-200 p-6 shadow-premium hover-scale flex flex-col justify-between relative overflow-hidden">
              
              {/* Background badge icon */}
              <div className="absolute -right-8 -bottom-8 text-silver-100/50">
                <Map className="w-32 h-32" />
              </div>

              <div className="space-y-4 z-10 relative">
                <div className="flex items-start justify-between">
                  <div className="flex flex-col">
                    <span className="font-bold text-lg text-silver-900">{reg.region_name}</span>
                    <span className="text-xs text-silver-400 font-semibold uppercase tracking-wider mt-0.5">{reg.city}, {reg.country}</span>
                  </div>
                  <div className="p-2.5 rounded-xl border text-aviation-600 bg-aviation-50 border-aviation-100">
                    <Navigation className="w-5 h-5" />
                  </div>
                </div>

                <div className="space-y-2 text-xs border-t border-silver-100 pt-4">
                  <div>
                    <span className="text-silver-400 block font-medium">Corridor Airports</span>
                    <span className="font-bold text-silver-800 font-mono tracking-wide">{reg.airport_codes || 'N/A'}</span>
                  </div>
                  <div>
                    <span className="text-silver-400 block font-medium">Coverage Scope</span>
                    <span className="font-semibold text-silver-700 leading-normal block mt-0.5">{reg.coverage_zones || 'N/A'}</span>
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-end space-x-1 mt-6 pt-3 border-t border-silver-100 z-10 relative">
                {canWrite && <button onClick={() => handleOpenEdit(reg)} className="p-2 rounded-lg hover:bg-silver-100 text-silver-500 text-xs font-bold flex items-center space-x-1"><Edit3 className="w-4 h-4" /> <span>Edit</span></button>}
                {hasRole(['Super Admin', 'Operations Manager']) && <button onClick={() => handleDelete(reg.id)} className="p-2 rounded-lg hover:bg-red-50 text-red-500 text-xs font-bold flex items-center space-x-1"><Trash2 className="w-4 h-4" /> <span>Delete</span></button>}
              </div>

            </div>
          ))
        )}

      </div>

      {/* ==========================================
          ADD REGION MODAL
      ========================================== */}
      {showAddModal && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4 backdrop-blur-xs">
          <div className="bg-white rounded-2xl shadow-glass border border-silver-200 max-w-md w-full p-6 md:p-8 animate-scale-in">
            <div className="flex justify-between items-center mb-6">
              <h3 className="text-xl font-bold text-silver-900">Add Coverage Area</h3>
              <button onClick={() => setShowAddModal(false)} className="p-1 rounded-lg hover:bg-silver-100 text-silver-400"><X className="w-5 h-5" /></button>
            </div>

            {formError && <div className="mb-4 p-3 bg-red-50 text-red-700 rounded-lg text-xs font-semibold">{formError}</div>}

            <form onSubmit={handleAddSubmit} className="space-y-4 text-xs">
              <div>
                <label className="block font-bold text-silver-700 mb-1">Region/Hub Name</label>
                <input type="text" required value={formData.region_name} onChange={(e) => setFormData({...formData, region_name: e.target.value})} placeholder="e.g. Western Europe Hub" className="w-full bg-silver-50 border border-silver-200 rounded-lg p-2" />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-silver-700 mb-1">Country</label>
                  <input type="text" required value={formData.country} onChange={(e) => setFormData({...formData, country: e.target.value})} placeholder="Germany" className="w-full bg-silver-50 border border-silver-200 rounded-lg p-2" />
                </div>
                <div>
                  <label className="block font-bold text-silver-700 mb-1">City</label>
                  <input type="text" value={formData.city} onChange={(e) => setFormData({...formData, city: e.target.value})} placeholder="Frankfurt" className="w-full bg-silver-50 border border-silver-200 rounded-lg p-2" />
                </div>
              </div>

              <div>
                <label className="block font-bold text-silver-700 mb-1">Airport Codes (Comma-separated)</label>
                <input type="text" value={formData.airport_codes} onChange={(e) => setFormData({...formData, airport_codes: e.target.value.toUpperCase()})} placeholder="e.g. FRA, MUC, DUS" className="w-full bg-silver-50 border border-silver-200 rounded-lg p-2 font-mono font-bold" />
              </div>

              <div>
                <label className="block font-bold text-silver-700 mb-1">Coverage Scope Zones</label>
                <textarea value={formData.coverage_zones} onChange={(e) => setFormData({...formData, coverage_zones: e.target.value})} placeholder="Frankfurt Rhine-Main Metropoli..." className="w-full bg-silver-50 border border-silver-200 rounded-lg p-2 h-20 resize-none" />
              </div>

              <button
                type="submit"
                className="w-full bg-aviation-950 text-white font-bold py-2.5 rounded-xl hover:bg-aviation-900 transition-colors shadow-premium text-sm"
              >
                Create Coverage Area
              </button>
            </form>
          </div>
        </div>
      )}

      {/* ==========================================
          EDIT REGION MODAL
      ========================================== */}
      {showEditModal && editTarget && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4 backdrop-blur-xs">
          <div className="bg-white rounded-2xl shadow-glass border border-silver-200 max-w-md w-full p-6 md:p-8 animate-scale-in">
            <div className="flex justify-between items-center mb-6">
              <h3 className="text-xl font-bold text-silver-900">Modify Coverage Area</h3>
              <button onClick={() => setShowEditModal(false)} className="p-1 rounded-lg hover:bg-silver-100 text-silver-400"><X className="w-5 h-5" /></button>
            </div>

            {formError && <div className="mb-4 p-3 bg-red-50 text-red-700 rounded-lg text-xs font-semibold">{formError}</div>}

            <form onSubmit={handleEditSubmit} className="space-y-4 text-xs">
              <div>
                <label className="block font-bold text-silver-700 mb-1">Region/Hub Name</label>
                <input type="text" required value={formData.region_name} onChange={(e) => setFormData({...formData, region_name: e.target.value})} className="w-full bg-silver-50 border border-silver-200 rounded-lg p-2" />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-silver-700 mb-1">Country</label>
                  <input type="text" required value={formData.country} onChange={(e) => setFormData({...formData, country: e.target.value})} className="w-full bg-silver-50 border border-silver-200 rounded-lg p-2" />
                </div>
                <div>
                  <label className="block font-bold text-silver-700 mb-1">City</label>
                  <input type="text" value={formData.city} onChange={(e) => setFormData({...formData, city: e.target.value})} className="w-full bg-silver-50 border border-silver-200 rounded-lg p-2" />
                </div>
              </div>

              <div>
                <label className="block font-bold text-silver-700 mb-1">Airport Codes</label>
                <input type="text" value={formData.airport_codes} onChange={(e) => setFormData({...formData, airport_codes: e.target.value.toUpperCase()})} className="w-full bg-silver-50 border border-silver-200 rounded-lg p-2 font-mono font-bold" />
              </div>

              <div>
                <label className="block font-bold text-silver-700 mb-1">Coverage Scope Zones</label>
                <textarea value={formData.coverage_zones} onChange={(e) => setFormData({...formData, coverage_zones: e.target.value})} className="w-full bg-silver-50 border border-silver-200 rounded-lg p-2 h-20 resize-none" />
              </div>

              <button
                type="submit"
                className="w-full bg-aviation-950 text-white font-bold py-2.5 rounded-xl hover:bg-aviation-900 transition-colors shadow-premium text-sm"
              >
                Save Changes
              </button>
            </form>
          </div>
        </div>
      )}

    </div>
  );
};
