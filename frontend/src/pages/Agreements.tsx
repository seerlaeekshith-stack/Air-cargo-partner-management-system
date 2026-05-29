import React, { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { 
  FileSignature, Search, Plus, Edit3, Trash2, ShieldAlert, DollarSign, 
  MapPin, Calendar, Clock, RefreshCw, X, ArrowUpDown, BrainCircuit, Sparkles, AlertTriangle
} from 'lucide-react';

export const Agreements: React.FC = () => {
  const { hasRole } = useAuth();
  const [searchParams] = useSearchParams();
  const highlightId = searchParams.get('id');

  const [agreements, setAgreements] = useState<any[]>([]);
  const [airlines, setAirlines] = useState<any[]>([]);
  const [vendors, setVendors] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  // Filter & Search states
  const [searchRoute, setSearchRoute] = useState('');
  const [searchStatus, setSearchStatus] = useState('');

  // Rate Comparison Tool states
  const [compareRoute, setCompareRoute] = useState('DXB-FRA');
  const [compareCargo, setCompareCargo] = useState('General Cargo');
  const [comparisonResults, setComparisonResults] = useState<any[]>([]);
  const [compareLoading, setCompareLoading] = useState(false);

  // AI Pricing Assistant states
  const [aiTarget, setAiTarget] = useState<any>(null);
  const [aiResult, setAiResult] = useState<any>(null);
  const [aiLoading, setAiLoading] = useState(false);

  // Modals state
  const [showAddModal, setShowAddModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [editTarget, setEditTarget] = useState<any>(null);
  const [formError, setFormError] = useState<string | null>(null);

  // Form inputs
  const [formData, setFormData] = useState<any>({
    agreement_number: '',
    partner_id: '',
    partner_type: 'airline',
    route: '',
    cargo_type: 'General Cargo',
    base_rate: 0,
    fuel_surcharge: 0,
    security_charges: 0,
    effective_date: '',
    expiry_date: '',
    status: 'Active',
    weight_slabs: { min: 4.5, '100kg': 4.0, '300kg': 3.5, '500kg': 3.2, '1000kg': 3.0 }
  });

  const loadData = async () => {
    setLoading(true);
    try {
      const data = await api.agreements.list();
      setAgreements(data);

      const airList = await api.partners.getAirlines();
      setAirlines(airList);

      const venList = await api.partners.getVendors();
      setVendors(venList);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleSearchFilter = async () => {
    setLoading(true);
    try {
      const data = await api.agreements.list({
        route: searchRoute,
        status: searchStatus
      });
      setAgreements(data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleClearFilters = () => {
    setSearchRoute('');
    setSearchStatus('');
    loadData();
  };

  // Compare rates action
  const handleCompare = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!compareRoute) return;
    setCompareLoading(true);
    try {
      const results = await api.agreements.compare(compareRoute, compareCargo);
      setComparisonResults(results);
    } catch (err) {
      console.error(err);
    } finally {
      setCompareLoading(false);
    }
  };

  // Pricing Optimization suggest action
  const handleRunAiAssistant = async (agr: any) => {
    setAiTarget(agr);
    setAiResult(null);
    setAiLoading(true);
    try {
      const data = await api.ai.suggestPricing({
        route: agr.route || agr.description, // handle list or compare structure
        currentRate: agr.base_rate || agr.total_rate_per_kg
      });
      setAiResult(data);
    } catch (err) {
      console.error(err);
    } finally {
      setAiLoading(false);
    }
  };

  // CRUD Actions
  const handleOpenAdd = () => {
    setFormError(null);
    setFormData({
      agreement_number: `AGR-2026-N-${Math.floor(100 + Math.random() * 900)}`,
      partner_id: airlines[0]?.id || '',
      partner_type: 'airline',
      route: '',
      cargo_type: 'General Cargo',
      base_rate: 3.50,
      fuel_surcharge: 0.50,
      security_charges: 0.15,
      effective_date: new Date().toISOString().split('T')[0],
      expiry_date: new Date(Date.now() + 180 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
      status: 'Active',
      weight_slabs: { min: 4.5, '100kg': 4.0, '300kg': 3.5, '500kg': 3.2, '1000kg': 3.0 }
    });
    setShowAddModal(true);
  };

  const handleAddSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    if (!formData.partner_id || !formData.route) {
      setFormError('Partner and Route are required');
      return;
    }
    try {
      await api.agreements.create(formData);
      setShowAddModal(false);
      loadData();
    } catch (err: any) {
      setFormError(err.message || 'Failed to create agreement');
    }
  };

  const handleOpenEdit = (agr: any) => {
    setFormError(null);
    setEditTarget(agr);
    let slabs = { min: 4.5, '100kg': 4.0, '300kg': 3.5, '500kg': 3.2, '1000kg': 3.0 };
    try {
      slabs = typeof agr.weight_slabs === 'string' ? JSON.parse(agr.weight_slabs) : agr.weight_slabs;
    } catch (e) {
      console.warn(e);
    }
    setFormData({ ...agr, weight_slabs: slabs });
    setShowEditModal(true);
  };

  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    try {
      await api.agreements.update(editTarget.id, formData);
      setShowEditModal(false);
      loadData();
    } catch (err: any) {
      setFormError(err.message || 'Failed to update agreement');
    }
  };

  const handleDelete = async (id: number) => {
    if (!window.confirm('Delete this rate agreement? Historical records will remain but pricing slots will disable.')) return;
    try {
      await api.agreements.delete(id);
      loadData();
    } catch (err: any) {
      alert(err.message || 'Failed to delete agreement');
    }
  };

  const updateSlabValue = (key: string, value: number) => {
    setFormData({
      ...formData,
      weight_slabs: {
        ...formData.weight_slabs,
        [key]: value
      }
    });
  };

  const canWrite = hasRole(['Super Admin', 'Operations Manager', 'Regional Manager']);

  return (
    <div className="space-y-8 animate-fade-in">
      
      {/* Header section */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-extrabold text-silver-950 tracking-tight">Rate Agreements</h1>
          <p className="text-silver-500 mt-1">Manage corporate rate agreements, weight brackets, and access the rate comparison engine.</p>
        </div>
        {canWrite && (
          <button
            onClick={handleOpenAdd}
            className="flex items-center space-x-2 bg-aviation-950 text-white px-4 py-2.5 rounded-xl text-sm font-semibold hover:bg-aviation-900 transition-colors shadow-premium self-start sm:self-auto"
          >
            <Plus className="w-5 h-5" />
            <span>Create Rate Agreement</span>
          </button>
        )}
      </div>

      {/* Grid container: Compare tool on right, listings on left */}
      <div className="grid lg:grid-cols-12 gap-8 items-start">
        
        {/* LEFT COLUMN: LISTING */}
        <div className="lg:col-span-7 space-y-6">
          <div className="bg-white rounded-2xl border border-silver-200 shadow-premium overflow-hidden">
            
            {/* Filter header */}
            <div className="p-4 border-b border-silver-200 bg-silver-50 flex flex-wrap gap-3 items-center">
              <input
                type="text"
                placeholder="Route (e.g. FRA-SIN)"
                value={searchRoute}
                onChange={(e) => setSearchRoute(e.target.value)}
                className="bg-white border border-silver-200 rounded-xl px-3 py-1.5 text-xs font-medium w-40 focus:outline-none"
              />
              <select
                value={searchStatus}
                onChange={(e) => setSearchStatus(e.target.value)}
                className="bg-white border border-silver-200 rounded-xl px-3 py-1.5 text-xs font-medium focus:outline-none"
              >
                <option value="">All Statuses</option>
                <option value="Active">Active</option>
                <option value="Expired">Expired</option>
                <option value="Pending">Pending</option>
              </select>
              
              <button onClick={handleSearchFilter} className="bg-aviation-950 text-white px-3 py-1.5 rounded-xl text-xs font-semibold hover:bg-aviation-900 transition-colors">Apply</button>
              {(searchRoute || searchStatus) && (
                <button onClick={handleClearFilters} className="text-silver-500 hover:text-silver-800 text-xs font-bold">Clear</button>
              )}
            </div>

            {/* List Table */}
            <div className="overflow-x-auto">
              {loading ? (
                <div className="py-20 text-center text-silver-500 flex flex-col items-center justify-center">
                  <RefreshCw className="w-8 h-8 animate-spin text-aviation-600 mb-2" />
                  <span>Loading rate schedules...</span>
                </div>
              ) : (
                <table className="w-full text-left">
                  <thead>
                    <tr className="bg-silver-50 border-b border-silver-200 text-xs font-bold text-silver-500 uppercase tracking-wider">
                      <th className="px-5 py-4">Agreement No</th>
                      <th className="px-5 py-4">Carrier / Route</th>
                      <th className="px-5 py-4">Base + Fuel</th>
                      <th className="px-5 py-4">Validity</th>
                      <th className="px-5 py-4 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-silver-100 text-xs">
                    {agreements.length === 0 ? (
                      <tr><td colSpan={5} className="p-8 text-center text-silver-400">No rate agreements logged</td></tr>
                    ) : (
                      agreements.map((agr) => {
                        const total = Number(agr.base_rate) + Number(agr.fuel_surcharge || 0) + Number(agr.security_charges || 0);
                        const isExpired = new Date(agr.expiry_date) < new Date();
                        const isExpiringSoon = !isExpired && new Date(agr.expiry_date) < new Date(Date.now() + 60 * 24 * 60 * 60 * 1000);
                        const isHighlight = highlightId && Number(highlightId) === agr.id;

                        return (
                          <tr 
                            key={agr.id} 
                            className={`
                              hover:bg-silver-50/50 transition-colors
                              ${isHighlight ? 'bg-aviation-50 border-l-4 border-l-aviation-500' : ''}
                            `}
                          >
                            <td className="px-5 py-4 font-bold text-silver-900">
                              <div className="flex flex-col">
                                <span>{agr.agreement_number}</span>
                                <span className="text-[10px] text-silver-400 capitalize mt-0.5">{agr.cargo_type}</span>
                              </div>
                            </td>
                            <td className="px-5 py-4">
                              <div className="flex flex-col">
                                <span className="font-semibold text-silver-800">{agr.partner_name}</span>
                                <span className="text-[10px] font-bold text-aviation-600 font-mono mt-0.5">{agr.route}</span>
                              </div>
                            </td>
                            <td className="px-5 py-4">
                              <div className="flex flex-col">
                                <span className="font-bold text-silver-900 font-mono">${total.toFixed(2)}/kg</span>
                                <span className="text-[10px] text-silver-400 mt-0.5 font-mono">Base: ${agr.base_rate} | Surch: ${agr.fuel_surcharge}</span>
                              </div>
                            </td>
                            <td className="px-5 py-4">
                              <div className="flex flex-col">
                                <span className="text-silver-600 font-mono">{agr.effective_date} to {agr.expiry_date}</span>
                                {isExpired && <span className="text-[9px] font-bold text-red-500 mt-0.5">Expired</span>}
                                {isExpiringSoon && <span className="text-[9px] font-bold text-amber-600 mt-0.5 flex items-center"><AlertTriangle className="w-3 h-3 mr-1" /> Expiring Soon</span>}
                              </div>
                            </td>
                            <td className="px-5 py-4 text-right space-x-1">
                              <button onClick={() => handleRunAiAssistant(agr)} className="p-1.5 rounded-lg hover:bg-aviation-50 text-aviation-600" title="Run AI Audit"><BrainCircuit className="w-4 h-4" /></button>
                              {canWrite && <button onClick={() => handleOpenEdit(agr)} className="p-1.5 rounded-lg hover:bg-silver-100 text-silver-500" title="Edit"><Edit3 className="w-4 h-4" /></button>}
                              {hasRole(['Super Admin', 'Operations Manager']) && <button onClick={() => handleDelete(agr.id)} className="p-1.5 rounded-lg hover:bg-red-50 text-red-500" title="Delete"><Trash2 className="w-4 h-4" /></button>}
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              )}
            </div>
          </div>
        </div>

        {/* RIGHT COLUMN: INTERACTIVE COMPARISON ENGINE */}
        <div className="lg:col-span-5 space-y-6">
          
          <div className="bg-white rounded-2xl border border-silver-200 p-6 shadow-premium">
            <div className="flex items-center space-x-2.5 mb-4">
              <ArrowUpDown className="w-5 h-5 text-aviation-600" />
              <h3 className="text-lg font-bold text-silver-900">Rate Comparison Tool</h3>
            </div>
            
            <form onSubmit={handleCompare} className="space-y-4 text-xs bg-silver-50 p-4 rounded-xl border border-silver-200">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-silver-500 mb-1">Shipping Route</label>
                  <input
                    type="text"
                    required
                    value={compareRoute}
                    onChange={(e) => setCompareRoute(e.target.value.toUpperCase())}
                    placeholder="e.g. DXB-FRA"
                    className="w-full bg-white border border-silver-200 rounded-lg p-2 font-mono font-semibold"
                  />
                </div>
                <div>
                  <label className="block text-silver-500 mb-1">Cargo Type</label>
                  <select
                    value={compareCargo}
                    onChange={(e) => setCompareCargo(e.target.value)}
                    className="w-full bg-white border border-silver-200 rounded-lg p-2"
                  >
                    <option>General Cargo</option>
                    <option>Pharma / Temperature Controlled</option>
                    <option>Dangerous Goods</option>
                    <option>Valuables</option>
                  </select>
                </div>
              </div>

              <button
                type="submit"
                disabled={compareLoading}
                className="w-full bg-aviation-950 text-white font-bold py-2 rounded-lg hover:bg-aviation-900 transition-colors shadow-sm"
              >
                {compareLoading ? 'Evaluating pricing models...' : 'Run Pricing Query'}
              </button>
            </form>

            {/* Results output */}
            <div className="mt-6 space-y-3">
              <span className="text-xs font-bold text-silver-500 uppercase tracking-wider block">Comparison Results ({comparisonResults.length})</span>
              
              <div className="space-y-3 max-h-80 overflow-y-auto pr-1">
                {comparisonResults.length === 0 ? (
                  <div className="text-center text-xs text-silver-400 py-8 border border-dashed border-silver-200 rounded-xl">
                    Query a route (e.g. DXB-FRA) to evaluate competitive pricing slabs side-by-side.
                  </div>
                ) : (
                  comparisonResults.map((res, i) => (
                    <div 
                      key={res.id} 
                      className={`
                        p-4 border rounded-xl bg-white shadow-xs space-y-2 relative
                        ${i === 0 ? 'border-emerald-200 bg-emerald-50/20' : 'border-silver-200'}
                      `}
                    >
                      {i === 0 && (
                        <span className="absolute top-3 right-3 bg-emerald-500 text-white text-[9px] font-black uppercase tracking-wider px-2 py-0.5 rounded-full shadow-xs">
                          Best Offer
                        </span>
                      )}

                      <div>
                        <span className="text-xs font-bold text-silver-900">{res.partner_name}</span>
                        <span className="text-[10px] text-silver-400 block font-mono mt-0.5">{res.agreement_number} &bull; Rating: ★ {res.rating.toFixed(1)}</span>
                      </div>

                      <div className="flex items-baseline space-x-2">
                        <span className="text-lg font-black text-silver-900 font-mono">${res.total_rate_per_kg.toFixed(2)}/kg</span>
                        <span className="text-[10px] text-silver-400 font-mono">(Base: ${res.base_rate} | Surcharges: ${(res.fuel_surcharge + res.security_charges).toFixed(2)})</span>
                      </div>

                      {/* Weight brackets display */}
                      <div className="bg-silver-100/50 p-2 rounded-lg text-[10px] grid grid-cols-5 gap-1 text-center font-mono">
                        {Object.entries(res.weight_slabs).map(([slab, rate]: any) => (
                          <div key={slab} className="flex flex-col border-r border-silver-200 last:border-0">
                            <span className="text-silver-400 uppercase text-[8px]">{slab}</span>
                            <span className="font-bold text-silver-800">${rate}/kg</span>
                          </div>
                        ))}
                      </div>

                      <button
                        onClick={() => handleRunAiAssistant(res)}
                        className="w-full mt-1 bg-white hover:bg-silver-50 border border-silver-200 text-silver-700 py-1 rounded-lg text-[11px] font-semibold transition-colors flex items-center justify-center space-x-1.5"
                      >
                        <BrainCircuit className="w-3.5 h-3.5 text-aviation-600" />
                        <span>Run AI Pricing Optimization</span>
                      </button>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>

          {/* AI PRICING ASSISTANT RESULTS DRAWER */}
          {aiTarget && (
            <div className="bg-aviation-950 text-white rounded-2xl p-6 shadow-premium border border-aviation-900 relative space-y-4 animate-scale-in">
              <button 
                onClick={() => setAiTarget(null)} 
                className="absolute top-4 right-4 p-1 rounded-lg hover:bg-aviation-900 text-aviation-400 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>

              <div className="flex items-center space-x-2.5">
                <Sparkles className="w-5 h-5 text-aviation-400 animate-pulse" />
                <h3 className="text-lg font-bold text-white">AI Pricing Assistant</h3>
              </div>

              <div className="text-xs space-y-3 pt-3 border-t border-aviation-900">
                <div>
                  <span className="text-aviation-400 font-bold block uppercase tracking-wider text-[10px]">Analyzing Target</span>
                  <span className="font-semibold text-silver-300">{aiTarget.partner_name || aiTarget.agreement_number} ({aiTarget.route})</span>
                </div>

                {aiLoading ? (
                  <div className="py-8 text-center text-aviation-400 flex flex-col items-center">
                    <RefreshCw className="w-6 h-6 animate-spin text-aviation-400 mb-2" />
                    <span>Crunching freight index models...</span>
                  </div>
                ) : (
                  aiResult && (
                    <div className="space-y-4">
                      
                      {/* Price Matrix comparison */}
                      <div className="grid grid-cols-3 gap-3 text-center bg-aviation-900/50 p-3 rounded-xl border border-aviation-800">
                        <div className="flex flex-col border-r border-aviation-800">
                          <span className="text-[8px] text-aviation-400 font-bold uppercase tracking-wider">Current Base</span>
                          <span className="text-base font-black text-white font-mono">${(aiTarget.base_rate || aiTarget.total_rate_per_kg).toFixed(2)}</span>
                        </div>
                        <div className="flex flex-col border-r border-aviation-800">
                          <span className="text-[8px] text-aviation-400 font-bold uppercase tracking-wider">Market Median</span>
                          <span className="text-base font-black text-aviation-300 font-mono">${aiResult.market_median_rate.toFixed(2)}</span>
                        </div>
                        <div className="flex flex-col">
                          <span className="text-[8px] text-emerald-400 font-bold uppercase tracking-wider">AI Target Base</span>
                          <span className="text-base font-black text-emerald-400 font-mono">${aiResult.recommended_base_rate.toFixed(2)}</span>
                        </div>
                      </div>

                      {/* Saving Opportunities */}
                      <div>
                        <span className="text-aviation-400 font-bold block uppercase tracking-wider text-[10px] mb-1.5">Optimization Channels</span>
                        <ul className="space-y-1.5">
                          {aiResult.opportunities.map((o: string, idx: number) => (
                            <li key={idx} className="text-silver-300 pl-4 relative leading-relaxed">
                              <span className="absolute left-0 text-aviation-400 font-black">&bull;</span>
                              {o}
                            </li>
                          ))}
                        </ul>
                      </div>

                      {/* Negotiation tips */}
                      <div>
                        <span className="text-aviation-400 font-bold block uppercase tracking-wider text-[10px] mb-1.5">Negotiation Directives</span>
                        <ul className="space-y-1.5">
                          {aiResult.negotiation_points.map((p: string, idx: number) => (
                            <li key={idx} className="text-silver-300 pl-4 relative leading-relaxed">
                              <span className="absolute left-0 text-aviation-400 font-black">&bull;</span>
                              {p}
                            </li>
                          ))}
                        </ul>
                      </div>

                    </div>
                  )
                )}
              </div>
            </div>
          )}

        </div>

      </div>

      {/* ==========================================
          ADD RATE AGREEMENT MODAL
      ========================================== */}
      {showAddModal && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4 backdrop-blur-xs">
          <div className="bg-white rounded-2xl shadow-glass border border-silver-200 max-w-lg w-full max-h-[95vh] overflow-y-auto p-6 md:p-8 animate-scale-in">
            <div className="flex justify-between items-center mb-6">
              <h3 className="text-xl font-bold text-silver-900">Add Rate Agreement</h3>
              <button onClick={() => setShowAddModal(false)} className="p-1 rounded-lg hover:bg-silver-100 text-silver-400"><X className="w-5 h-5" /></button>
            </div>

            {formError && <div className="mb-4 p-3 bg-red-50 text-red-700 rounded-lg text-xs font-semibold">{formError}</div>}

            <form onSubmit={handleAddSubmit} className="space-y-4 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-silver-700 mb-1">Agreement Serial No</label>
                  <input type="text" required value={formData.agreement_number} onChange={(e) => setFormData({...formData, agreement_number: e.target.value})} className="w-full bg-silver-50 border border-silver-200 rounded-lg p-2 font-mono font-bold" />
                </div>
                <div>
                  <label className="block font-bold text-silver-700 mb-1">Shipping Route</label>
                  <input type="text" required value={formData.route} onChange={(e) => setFormData({...formData, route: e.target.value.toUpperCase()})} placeholder="e.g. FRA-SIN" className="w-full bg-silver-50 border border-silver-200 rounded-lg p-2 font-mono font-bold" />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-silver-700 mb-1">Partner Type</label>
                  <select value={formData.partner_type} onChange={(e) => setFormData({...formData, partner_type: e.target.value, partner_id: e.target.value === 'airline' ? airlines[0]?.id : vendors[0]?.id})} className="w-full bg-silver-50 border border-silver-200 rounded-lg p-2">
                    <option value="airline">Airline Carrier</option>
                    <option value="vendor">Trucking Vendor</option>
                  </select>
                </div>
                <div>
                  <label className="block font-bold text-silver-700 mb-1">Select Partner</label>
                  <select value={formData.partner_id} onChange={(e) => setFormData({...formData, partner_id: Number(e.target.value)})} className="w-full bg-silver-50 border border-silver-200 rounded-lg p-2">
                    {formData.partner_type === 'airline' 
                      ? airlines.map(x => <option key={x.id} value={x.id}>{x.name} ({x.iata_code})</option>)
                      : vendors.map(x => <option key={x.id} value={x.id}>{x.company_name}</option>)
                    }
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label className="block font-bold text-silver-700 mb-1">Base Rate ($/kg)</label>
                  <input type="number" step="0.01" required value={formData.base_rate} onChange={(e) => setFormData({...formData, base_rate: Number(e.target.value)})} className="w-full bg-silver-50 border border-silver-200 rounded-lg p-2 font-mono" />
                </div>
                <div>
                  <label className="block font-bold text-silver-700 mb-1">Fuel Surcharge</label>
                  <input type="number" step="0.01" value={formData.fuel_surcharge} onChange={(e) => setFormData({...formData, fuel_surcharge: Number(e.target.value)})} className="w-full bg-silver-50 border border-silver-200 rounded-lg p-2 font-mono" />
                </div>
                <div>
                  <label className="block font-bold text-silver-700 mb-1">Security Surcharge</label>
                  <input type="number" step="0.01" value={formData.security_charges} onChange={(e) => setFormData({...formData, security_charges: Number(e.target.value)})} className="w-full bg-silver-50 border border-silver-200 rounded-lg p-2 font-mono" />
                </div>
              </div>

              {/* Weight brackets editor */}
              <div className="border border-silver-200 p-4 rounded-xl space-y-3">
                <span className="font-bold text-silver-600 block">Weight Slabs Tariff Table ($/kg)</span>
                <div className="grid grid-cols-5 gap-2 font-mono text-center">
                  <div>
                    <label className="block text-[9px] text-silver-400 uppercase">Min</label>
                    <input type="number" step="0.1" value={formData.weight_slabs.min} onChange={(e) => updateSlabValue('min', Number(e.target.value))} className="w-full bg-silver-50 border border-silver-200 rounded-lg p-1 text-center font-bold" />
                  </div>
                  <div>
                    <label className="block text-[9px] text-silver-400 uppercase">+100kg</label>
                    <input type="number" step="0.1" value={formData.weight_slabs['100kg']} onChange={(e) => updateSlabValue('100kg', Number(e.target.value))} className="w-full bg-silver-50 border border-silver-200 rounded-lg p-1 text-center font-bold" />
                  </div>
                  <div>
                    <label className="block text-[9px] text-silver-400 uppercase">+300kg</label>
                    <input type="number" step="0.1" value={formData.weight_slabs['300kg']} onChange={(e) => updateSlabValue('300kg', Number(e.target.value))} className="w-full bg-silver-50 border border-silver-200 rounded-lg p-1 text-center font-bold" />
                  </div>
                  <div>
                    <label className="block text-[9px] text-silver-400 uppercase">+500kg</label>
                    <input type="number" step="0.1" value={formData.weight_slabs['500kg']} onChange={(e) => updateSlabValue('500kg', Number(e.target.value))} className="w-full bg-silver-50 border border-silver-200 rounded-lg p-1 text-center font-bold" />
                  </div>
                  <div>
                    <label className="block text-[9px] text-silver-400 uppercase">+1000kg</label>
                    <input type="number" step="0.1" value={formData.weight_slabs['1000kg']} onChange={(e) => updateSlabValue('1000kg', Number(e.target.value))} className="w-full bg-silver-50 border border-silver-200 rounded-lg p-1 text-center font-bold" />
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-silver-700 mb-1">Effective Date</label>
                  <input type="date" required value={formData.effective_date} onChange={(e) => setFormData({...formData, effective_date: e.target.value})} className="w-full bg-silver-50 border border-silver-200 rounded-lg p-2 font-mono" />
                </div>
                <div>
                  <label className="block font-bold text-silver-700 mb-1">Expiry Date</label>
                  <input type="date" required value={formData.expiry_date} onChange={(e) => setFormData({...formData, expiry_date: e.target.value})} className="w-full bg-silver-50 border border-silver-200 rounded-lg p-2 font-mono" />
                </div>
              </div>

              <button
                type="submit"
                className="w-full bg-aviation-950 text-white font-bold py-2.5 rounded-xl hover:bg-aviation-900 transition-colors shadow-premium text-sm"
              >
                Create Agreement
              </button>
            </form>
          </div>
        </div>
      )}

      {/* ==========================================
          EDIT RATE AGREEMENT MODAL
      ========================================== */}
      {showEditModal && editTarget && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4 backdrop-blur-xs">
          <div className="bg-white rounded-2xl shadow-glass border border-silver-200 max-w-lg w-full max-h-[95vh] overflow-y-auto p-6 md:p-8 animate-scale-in">
            <div className="flex justify-between items-center mb-6">
              <h3 className="text-xl font-bold text-silver-900">Edit Rate Agreement</h3>
              <button onClick={() => setShowEditModal(false)} className="p-1 rounded-lg hover:bg-silver-100 text-silver-400"><X className="w-5 h-5" /></button>
            </div>

            {formError && <div className="mb-4 p-3 bg-red-50 text-red-700 rounded-lg text-xs font-semibold">{formError}</div>}

            <form onSubmit={handleEditSubmit} className="space-y-4 text-xs">
              <div className="grid grid-cols-2 gap-3 bg-silver-50 p-3 rounded-lg border border-silver-100 font-mono">
                <div><span className="text-silver-400 block">Serial No</span><span className="font-bold text-silver-900">{formData.agreement_number}</span></div>
                <div><span className="text-silver-400 block">Partner Name</span><span className="font-bold text-silver-900 truncate block">{formData.partner_name}</span></div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-silver-700 mb-1">Shipping Route</label>
                  <input type="text" required value={formData.route} onChange={(e) => setFormData({...formData, route: e.target.value.toUpperCase()})} className="w-full bg-silver-50 border border-silver-200 rounded-lg p-2 font-mono font-bold" />
                </div>
                <div>
                  <label className="block font-bold text-silver-700 mb-1">Agreement Status</label>
                  <select value={formData.status} onChange={(e) => setFormData({...formData, status: e.target.value})} className="w-full bg-silver-50 border border-silver-200 rounded-lg p-2">
                    <option>Active</option>
                    <option>Expired</option>
                    <option>Pending</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label className="block font-bold text-silver-700 mb-1">Base Rate ($/kg)</label>
                  <input type="number" step="0.01" required value={formData.base_rate} onChange={(e) => setFormData({...formData, base_rate: Number(e.target.value)})} className="w-full bg-silver-50 border border-silver-200 rounded-lg p-2 font-mono" />
                </div>
                <div>
                  <label className="block font-bold text-silver-700 mb-1">Fuel Surcharge</label>
                  <input type="number" step="0.01" value={formData.fuel_surcharge} onChange={(e) => setFormData({...formData, fuel_surcharge: Number(e.target.value)})} className="w-full bg-silver-50 border border-silver-200 rounded-lg p-2 font-mono" />
                </div>
                <div>
                  <label className="block font-bold text-silver-700 mb-1">Security Surcharge</label>
                  <input type="number" step="0.01" value={formData.security_charges} onChange={(e) => setFormData({...formData, security_charges: Number(e.target.value)})} className="w-full bg-silver-50 border border-silver-200 rounded-lg p-2 font-mono" />
                </div>
              </div>

              {/* Weight brackets editor */}
              <div className="border border-silver-200 p-4 rounded-xl space-y-3">
                <span className="font-bold text-silver-600 block">Weight Slabs Tariff Table ($/kg)</span>
                <div className="grid grid-cols-5 gap-2 font-mono text-center">
                  <div>
                    <label className="block text-[9px] text-silver-400 uppercase">Min</label>
                    <input type="number" step="0.1" value={formData.weight_slabs.min} onChange={(e) => updateSlabValue('min', Number(e.target.value))} className="w-full bg-silver-50 border border-silver-200 rounded-lg p-1 text-center font-bold" />
                  </div>
                  <div>
                    <label className="block text-[9px] text-silver-400 uppercase">+100kg</label>
                    <input type="number" step="0.1" value={formData.weight_slabs['100kg']} onChange={(e) => updateSlabValue('100kg', Number(e.target.value))} className="w-full bg-silver-50 border border-silver-200 rounded-lg p-1 text-center font-bold" />
                  </div>
                  <div>
                    <label className="block text-[9px] text-silver-400 uppercase">+300kg</label>
                    <input type="number" step="0.1" value={formData.weight_slabs['300kg']} onChange={(e) => updateSlabValue('300kg', Number(e.target.value))} className="w-full bg-silver-50 border border-silver-200 rounded-lg p-1 text-center font-bold" />
                  </div>
                  <div>
                    <label className="block text-[9px] text-silver-400 uppercase">+500kg</label>
                    <input type="number" step="0.1" value={formData.weight_slabs['500kg']} onChange={(e) => updateSlabValue('500kg', Number(e.target.value))} className="w-full bg-silver-50 border border-silver-200 rounded-lg p-1 text-center font-bold" />
                  </div>
                  <div>
                    <label className="block text-[9px] text-silver-400 uppercase">+1000kg</label>
                    <input type="number" step="0.1" value={formData.weight_slabs['1000kg']} onChange={(e) => updateSlabValue('1000kg', Number(e.target.value))} className="w-full bg-silver-50 border border-silver-200 rounded-lg p-1 text-center font-bold" />
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-silver-700 mb-1">Effective Date</label>
                  <input type="date" required value={formData.effective_date} onChange={(e) => setFormData({...formData, effective_date: e.target.value})} className="w-full bg-silver-50 border border-silver-200 rounded-lg p-2 font-mono" />
                </div>
                <div>
                  <label className="block font-bold text-silver-700 mb-1">Expiry Date</label>
                  <input type="date" required value={formData.expiry_date} onChange={(e) => setFormData({...formData, expiry_date: e.target.value})} className="w-full bg-silver-50 border border-silver-200 rounded-lg p-2 font-mono" />
                </div>
              </div>

              <button
                type="submit"
                className="w-full bg-aviation-950 text-white font-bold py-2.5 rounded-xl hover:bg-aviation-900 transition-colors shadow-premium text-sm"
              >
                Save Rate Schedule
              </button>
            </form>
          </div>
        </div>
      )}

    </div>
  );
};
