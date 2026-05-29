import React, { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { 
  Search, Plus, Filter, Trash2, Edit3, Eye, ShieldAlert, Phone, Mail, 
  MapPin, Globe, HelpCircle, HardHat, Truck, Anchor, CheckCircle, RefreshCw, X, MessageSquare
} from 'lucide-react';

export const Partners: React.FC = () => {
  const { hasRole, user } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  
  // Tabs: 'airlines' | 'agents' | 'vendors'
  const activeTab = searchParams.get('tab') || 'airlines';
  const selectedPartnerId = searchParams.get('id');

  const [airlines, setAirlines] = useState<any[]>([]);
  const [agents, setAgents] = useState<any[]>([]);
  const [vendors, setVendors] = useState<any[]>([]);

  // Search & Filter state
  const [searchQuery, setSearchQuery] = useState('');
  const [countryFilter, setCountryFilter] = useState('');

  // Modals state
  const [showAddModal, setShowAddModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [activePartnerDetails, setActivePartnerDetails] = useState<any>(null);
  const [editTarget, setEditTarget] = useState<any>(null);

  // Form states
  const [formData, setFormData] = useState<any>({});
  const [loading, setLoading] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  // Communications states
  const [comms, setComms] = useState<any[]>([]);
  const [commType, setCommType] = useState('Call');
  const [commSummary, setCommSummary] = useState('');
  const [commContact, setCommContact] = useState('');
  const [commFollowUp, setCommFollowUp] = useState('');

  const loadData = async () => {
    setLoading(true);
    try {
      if (activeTab === 'airlines') {
        const data = await api.partners.getAirlines(searchQuery, countryFilter);
        setAirlines(data);
      } else if (activeTab === 'agents') {
        const data = await api.partners.getAgents(searchQuery);
        setAgents(data);
      } else if (activeTab === 'vendors') {
        const data = await api.partners.getVendors(searchQuery);
        setVendors(data);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  // Sync tab loading
  useEffect(() => {
    loadData();
    // Clear detail selection when switching tabs unless a specific query id was passed
    if (!selectedPartnerId) {
      setActivePartnerDetails(null);
    }
  }, [activeTab, searchQuery, countryFilter]);

  // Load details and communications if a specific partner is selected
  const fetchPartnerDetails = async (id: number) => {
    try {
      if (activeTab === 'airlines') {
        const det = await api.partners.getAirlineById(id);
        setActivePartnerDetails(det);
        setComms(det.communications || []);
      } else if (activeTab === 'agents') {
        const det = await api.partners.getAgentById(id);
        setActivePartnerDetails(det);
        const log = await api.communications.list(id, 'agent');
        setComms(log);
      } else if (activeTab === 'vendors') {
        const det = await api.partners.getVendorById(id);
        setActivePartnerDetails(det);
        const log = await api.communications.list(id, 'vendor');
        setComms(log);
      }
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    if (selectedPartnerId) {
      fetchPartnerDetails(Number(selectedPartnerId));
    }
  }, [selectedPartnerId, activeTab]);

  const handleTabChange = (tabName: string) => {
    setSearchParams({ tab: tabName });
    setActivePartnerDetails(null);
    setSearchQuery('');
    setCountryFilter('');
  };

  const handleViewDetails = (id: number) => {
    setSearchParams({ tab: activeTab, id: id.toString() });
  };

  const handleCloseDetails = () => {
    setSearchParams({ tab: activeTab });
    setActivePartnerDetails(null);
  };

  // CRUD Actions
  const handleOpenAdd = () => {
    setFormError(null);
    // Initialize default attributes
    if (activeTab === 'airlines') {
      setFormData({ name: '', iata_code: '', icao_code: '', country: '', headquarters: '', fleet_details: '', cargo_capacity: 0, contact_name: '', email: '', phone: '', website: '' });
    } else if (activeTab === 'agents') {
      setFormData({ agent_name: '', airport_name: '', airport_code: '', city: '', country: '', services_offered: '', operating_hours: '24/7', contact_info: '' });
    } else if (activeTab === 'vendors') {
      setFormData({ company_name: '', fleet_size: 0, vehicle_types: '', regions_covered: '', certifications: '', insurance_details: '', rating: 5.0, contact_details: '' });
    }
    setShowAddModal(true);
  };

  const handleAddSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    try {
      if (activeTab === 'airlines') {
        await api.partners.createAirline(formData);
      } else if (activeTab === 'agents') {
        await api.partners.createAgent(formData);
      } else if (activeTab === 'vendors') {
        await api.partners.createVendor(formData);
      }
      setShowAddModal(false);
      loadData();
    } catch (err: any) {
      setFormError(err.message || 'Failed to create partner');
    }
  };

  const handleOpenEdit = (partner: any) => {
    setFormError(null);
    setEditTarget(partner);
    setFormData({ ...partner });
    setShowEditModal(true);
  };

  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    try {
      if (activeTab === 'airlines') {
        await api.partners.updateAirline(editTarget.id, formData);
      } else if (activeTab === 'agents') {
        await api.partners.updateAgent(editTarget.id, formData);
      } else if (activeTab === 'vendors') {
        await api.partners.updateVendor(editTarget.id, formData);
      }
      setShowEditModal(false);
      loadData();
      if (selectedPartnerId && Number(selectedPartnerId) === editTarget.id) {
        fetchPartnerDetails(editTarget.id);
      }
    } catch (err: any) {
      setFormError(err.message || 'Failed to update partner');
    }
  };

  const handleDelete = async (id: number) => {
    if (!window.confirm('Are you absolutely sure you want to delete this partner profile? All related records will be removed.')) return;
    try {
      if (activeTab === 'airlines') {
        await api.partners.deleteAirline(id);
      } else if (activeTab === 'agents') {
        await api.partners.deleteAgent(id);
      } else if (activeTab === 'vendors') {
        await api.partners.deleteVendor(id);
      }
      loadData();
      if (selectedPartnerId && Number(selectedPartnerId) === id) {
        handleCloseDetails();
      }
    } catch (err: any) {
      alert(err.message || 'Failed to delete partner');
    }
  };

  // Timeline logger action
  const handleLogComm = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!commSummary || !selectedPartnerId) return;

    try {
      await api.communications.create({
        partner_id: Number(selectedPartnerId),
        partner_type: activeTab === 'airlines' ? 'airline' : activeTab === 'agents' ? 'agent' : 'vendor',
        type: commType,
        summary: commSummary,
        contact_person: commContact,
        follow_up_date: commFollowUp || null
      });

      setCommSummary('');
      setCommContact('');
      setCommFollowUp('');
      fetchPartnerDetails(Number(selectedPartnerId));
    } catch (err: any) {
      alert(err.message || 'Failed to log communication');
    }
  };

  const canWrite = hasRole(['Super Admin', 'Operations Manager', 'Regional Manager']);

  return (
    <div className="space-y-6 animate-fade-in">
      
      {/* Upper header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-extrabold text-silver-950 tracking-tight">Partners Directory</h1>
          <p className="text-silver-500 mt-1">Manage global carrier profiles, airport operations agents, and freight trucking partners.</p>
        </div>
        {canWrite && (
          <button
            onClick={handleOpenAdd}
            className="flex items-center space-x-2 bg-aviation-950 text-white px-4 py-2.5 rounded-xl text-sm font-semibold hover:bg-aviation-900 transition-colors shadow-premium self-start sm:self-auto"
          >
            <Plus className="w-5 h-5" />
            <span>Add New Partner</span>
          </button>
        )}
      </div>

      {/* Tabs list container */}
      <div className="flex space-x-2 border-b border-silver-200">
        {[
          { id: 'airlines', name: 'Airlines Network', icon: Globe },
          { id: 'agents', name: 'Airport Agents', icon: HardHat },
          { id: 'vendors', name: 'Transport Vendors', icon: Truck }
        ].map((t) => {
          const Icon = t.icon;
          const isActive = activeTab === t.id;
          return (
            <button
              key={t.id}
              onClick={() => handleTabChange(t.id)}
              className={`
                flex items-center space-x-2 px-6 py-3 border-b-2 text-sm font-semibold transition-all duration-150
                ${isActive 
                  ? 'border-aviation-500 text-aviation-600' 
                  : 'border-transparent text-silver-500 hover:text-silver-800'}
              `}
            >
              <Icon className="w-4 h-4" />
              <span>{t.name}</span>
            </button>
          );
        })}
      </div>

      {/* MAIN CONTENT SPLIT GRID: Directory on left (full/split), Details Drawer on right (if open) */}
      <div className="grid lg:grid-cols-12 gap-8 items-start">
        
        {/* Left Side: Directory Table */}
        <div className={`${activePartnerDetails ? 'lg:col-span-7' : 'lg:col-span-12'} bg-white rounded-2xl border border-silver-200 shadow-premium overflow-hidden transition-all duration-300`}>
          
          {/* Controls bar */}
          <div className="p-4 border-b border-silver-200 bg-silver-50 flex flex-col sm:flex-row gap-4 items-center justify-between">
            <div className="relative w-full sm:max-w-xs">
              <Search className="absolute inset-y-0 left-3 w-5 h-5 text-silver-400 self-center top-2.5" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search by name or code..."
                className="w-full bg-white border border-silver-200 rounded-xl pl-10 pr-4 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-aviation-500"
              />
            </div>
            
            {activeTab === 'airlines' && (
              <div className="flex items-center space-x-2 w-full sm:w-auto">
                <Filter className="w-4 h-4 text-silver-500" />
                <input
                  type="text"
                  value={countryFilter}
                  onChange={(e) => setCountryFilter(e.target.value)}
                  placeholder="Filter country..."
                  className="bg-white border border-silver-200 rounded-xl px-3 py-1.5 text-xs focus:outline-none focus:ring-1 focus:ring-aviation-500"
                />
              </div>
            )}
          </div>

          {/* Directory Listings Table */}
          <div className="overflow-x-auto">
            {loading ? (
              <div className="py-20 text-center text-silver-500 flex flex-col items-center justify-center">
                <RefreshCw className="w-8 h-8 animate-spin text-aviation-600 mb-2" />
                <span>Loading registry...</span>
              </div>
            ) : (
              <>
                {/* AIRLINES TAB VIEW */}
                {activeTab === 'airlines' && (
                  <table className="w-full text-left">
                    <thead>
                      <tr className="bg-silver-50 border-b border-silver-200 text-xs font-bold text-silver-500 uppercase tracking-wider">
                        <th className="px-6 py-4">Airline / IATA Code</th>
                        <th className="px-6 py-4">Headquarters</th>
                        <th className="px-6 py-4">Max Capacity (kg)</th>
                        <th className="px-6 py-4">Health</th>
                        <th className="px-6 py-4 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-silver-100 text-sm">
                      {airlines.length === 0 ? (
                        <tr><td colSpan={5} className="p-8 text-center text-silver-400">No airline carriers found</td></tr>
                      ) : (
                        airlines.map((row) => (
                          <tr key={row.id} className="hover:bg-silver-50/50 transition-colors">
                            <td className="px-6 py-4 font-semibold text-silver-900">
                              <div className="flex flex-col">
                                <span className="font-bold text-silver-900">{row.name}</span>
                                <span className="text-xs text-silver-400 font-mono font-bold mt-0.5">{row.iata_code} / {row.icao_code} &bull; {row.country}</span>
                              </div>
                            </td>
                            <td className="px-6 py-4 text-silver-600">{row.headquarters}</td>
                            <td className="px-6 py-4 font-medium text-silver-700 font-mono">{row.cargo_capacity ? row.cargo_capacity.toLocaleString() : '0'}</td>
                            <td className="px-6 py-4">
                              <span className={`px-2.5 py-1 rounded-full text-xs font-bold ${row.health_score >= 90 ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-700'}`}>
                                {row.health_score}%
                              </span>
                            </td>
                            <td className="px-6 py-4 text-right space-x-1 shrink-0">
                              <button onClick={() => handleViewDetails(row.id)} className="p-1.5 rounded-lg hover:bg-silver-100 text-silver-500 hover:text-silver-700" title="View Detail Profile"><Eye className="w-4 h-4" /></button>
                              {canWrite && <button onClick={() => handleOpenEdit(row)} className="p-1.5 rounded-lg hover:bg-silver-100 text-silver-500 hover:text-silver-700" title="Edit Profile"><Edit3 className="w-4 h-4" /></button>}
                              {hasRole(['Super Admin', 'Operations Manager']) && <button onClick={() => handleDelete(row.id)} className="p-1.5 rounded-lg hover:bg-red-50 text-red-500" title="Delete Profile"><Trash2 className="w-4 h-4" /></button>}
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                )}

                {/* AGENTS TAB VIEW */}
                {activeTab === 'agents' && (
                  <table className="w-full text-left">
                    <thead>
                      <tr className="bg-silver-50 border-b border-silver-200 text-xs font-bold text-silver-500 uppercase tracking-wider">
                        <th className="px-6 py-4">Agent Handling Name</th>
                        <th className="px-6 py-4">Airport Location</th>
                        <th className="px-6 py-4">Hours</th>
                        <th className="px-6 py-4">Services</th>
                        <th className="px-6 py-4 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-silver-100 text-sm">
                      {agents.length === 0 ? (
                        <tr><td colSpan={5} className="p-8 text-center text-silver-400">No airport agents found</td></tr>
                      ) : (
                        agents.map((row) => (
                          <tr key={row.id} className="hover:bg-silver-50/50 transition-colors">
                            <td className="px-6 py-4">
                              <div className="flex flex-col">
                                <span className="font-bold text-silver-900">{row.agent_name}</span>
                                <span className="text-xs text-silver-400 mt-0.5">{row.city}, {row.country}</span>
                              </div>
                            </td>
                            <td className="px-6 py-4">
                              <span className="font-bold text-silver-900 font-mono bg-aviation-50 text-aviation-700 px-2 py-0.5 rounded-md text-xs">{row.airport_code}</span>
                              <span className="text-xs text-silver-500 ml-2">{row.airport_name}</span>
                            </td>
                            <td className="px-6 py-4 text-silver-600 font-mono text-xs">{row.operating_hours}</td>
                            <td className="px-6 py-4 text-silver-500 text-xs truncate max-w-xs" title={row.services_offered}>{row.services_offered}</td>
                            <td className="px-6 py-4 text-right space-x-1">
                              <button onClick={() => handleViewDetails(row.id)} className="p-1.5 rounded-lg hover:bg-silver-100 text-silver-500" title="View Profiles"><Eye className="w-4 h-4" /></button>
                              {canWrite && <button onClick={() => handleOpenEdit(row)} className="p-1.5 rounded-lg hover:bg-silver-100 text-silver-500" title="Edit Profiles"><Edit3 className="w-4 h-4" /></button>}
                              {hasRole(['Super Admin', 'Operations Manager']) && <button onClick={() => handleDelete(row.id)} className="p-1.5 rounded-lg hover:bg-red-50 text-red-500" title="Delete Profiles"><Trash2 className="w-4 h-4" /></button>}
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                )}

                {/* TRANSPORT VENDORS TAB VIEW */}
                {activeTab === 'vendors' && (
                  <table className="w-full text-left">
                    <thead>
                      <tr className="bg-silver-50 border-b border-silver-200 text-xs font-bold text-silver-500 uppercase tracking-wider">
                        <th className="px-6 py-4">Trucking Company</th>
                        <th className="px-6 py-4">Fleet Size</th>
                        <th className="px-6 py-4">Coverage Scope</th>
                        <th className="px-6 py-4">Rating</th>
                        <th className="px-6 py-4 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-silver-100 text-sm">
                      {vendors.length === 0 ? (
                        <tr><td colSpan={5} className="p-8 text-center text-silver-400">No trucking partners found</td></tr>
                      ) : (
                        vendors.map((row) => (
                          <tr key={row.id} className="hover:bg-silver-50/50 transition-colors">
                            <td className="px-6 py-4">
                              <div className="flex flex-col">
                                <span className="font-bold text-silver-900">{row.company_name}</span>
                                <span className="text-xs text-silver-400 mt-0.5">{row.vehicle_types}</span>
                              </div>
                            </td>
                            <td className="px-6 py-4 font-mono font-medium text-silver-700">{row.fleet_size} Trucks</td>
                            <td className="px-6 py-4 text-silver-500 text-xs truncate max-w-xs">{row.regions_covered}</td>
                            <td className="px-6 py-4">
                              <span className="px-2 py-0.5 rounded-md text-xs font-bold bg-amber-50 text-amber-700 font-mono">
                                ★ {Number(row.rating).toFixed(1)}
                              </span>
                            </td>
                            <td className="px-6 py-4 text-right space-x-1">
                              <button onClick={() => handleViewDetails(row.id)} className="p-1.5 rounded-lg hover:bg-silver-100 text-silver-500" title="View Profiles"><Eye className="w-4 h-4" /></button>
                              {canWrite && <button onClick={() => handleOpenEdit(row)} className="p-1.5 rounded-lg hover:bg-silver-100 text-silver-500" title="Edit Profiles"><Edit3 className="w-4 h-4" /></button>}
                              {hasRole(['Super Admin', 'Operations Manager']) && <button onClick={() => handleDelete(row.id)} className="p-1.5 rounded-lg hover:bg-red-50 text-red-500" title="Delete Profiles"><Trash2 className="w-4 h-4" /></button>}
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                )}
              </>
            )}
          </div>
        </div>

        {/* Right Side: Details & Activity Logs Drawer */}
        {activePartnerDetails && (
          <div className="lg:col-span-5 space-y-6">
            
            {/* profile card */}
            <div className="bg-white rounded-2xl border border-silver-200 p-6 shadow-premium relative">
              <button 
                onClick={handleCloseDetails} 
                className="absolute top-4 right-4 p-1 rounded-lg hover:bg-silver-100 text-silver-400 hover:text-silver-700"
              >
                <X className="w-5 h-5" />
              </button>

              <div className="flex items-center space-x-3 mb-6">
                <div className="w-12 h-12 rounded-xl bg-aviation-950 text-white flex items-center justify-center font-bold text-xl uppercase shadow-md">
                  {activeTab === 'airlines' && 'AC'}
                  {activeTab === 'agents' && 'AG'}
                  {activeTab === 'vendors' && 'VC'}
                </div>
                <div>
                  <h3 className="text-xl font-bold text-silver-900 leading-tight">
                    {activePartnerDetails.name || activePartnerDetails.agent_name || activePartnerDetails.company_name}
                  </h3>
                  <span className="text-xs text-silver-400 font-bold uppercase tracking-wider mt-0.5 block">
                    {activeTab === 'airlines' && `Carrier (IATA: ${activePartnerDetails.iata_code})`}
                    {activeTab === 'agents' && `Ground Agent (Airport: ${activePartnerDetails.airport_code})`}
                    {activeTab === 'vendors' && 'Transport Vendor'}
                  </span>
                </div>
              </div>

              {/* Attributes breakdown grid */}
              <div className="space-y-4 text-xs border-t border-silver-100 pt-4">
                
                {/* Specifics for airlines */}
                {activeTab === 'airlines' && (
                  <>
                    <div className="grid grid-cols-2 gap-2">
                      <div><span className="text-silver-400 block font-medium">Headquarters</span><span className="font-semibold text-silver-800">{activePartnerDetails.headquarters}</span></div>
                      <div><span className="text-silver-400 block font-medium">Country Scope</span><span className="font-semibold text-silver-800">{activePartnerDetails.country}</span></div>
                    </div>
                    <div>
                      <span className="text-silver-400 block font-medium">Fleet Description</span>
                      <span className="font-semibold text-silver-700 block mt-0.5">{activePartnerDetails.fleet_details || 'N/A'}</span>
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <div><span className="text-silver-400 block font-medium">Key Contact</span><span className="font-semibold text-silver-800">{activePartnerDetails.contact_name}</span></div>
                      <div><span className="text-silver-400 block font-medium">Capacity (kg)</span><span className="font-bold text-silver-800 font-mono">{activePartnerDetails.cargo_capacity ? activePartnerDetails.cargo_capacity.toLocaleString() : '0'}</span></div>
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <div><span className="text-silver-400 block font-medium">Email</span><span className="font-semibold text-silver-800 truncate block">{activePartnerDetails.email}</span></div>
                      <div><span className="text-silver-400 block font-medium">Phone</span><span className="font-semibold text-silver-800 block">{activePartnerDetails.phone}</span></div>
                    </div>
                  </>
                )}

                {/* Specifics for agents */}
                {activeTab === 'agents' && (
                  <>
                    <div className="grid grid-cols-2 gap-2">
                      <div><span className="text-silver-400 block font-medium">Airport Hub</span><span className="font-semibold text-silver-800">{activePartnerDetails.airport_name} ({activePartnerDetails.airport_code})</span></div>
                      <div><span className="text-silver-400 block font-medium">City, Country</span><span className="font-semibold text-silver-800">{activePartnerDetails.city}, {activePartnerDetails.country}</span></div>
                    </div>
                    <div><span className="text-silver-400 block font-medium">Operating Hours</span><span className="font-semibold text-silver-800 font-mono">{activePartnerDetails.operating_hours}</span></div>
                    <div><span className="text-silver-400 block font-medium">Offered Ground Services</span><span className="font-semibold text-silver-700 leading-normal block mt-1">{activePartnerDetails.services_offered}</span></div>
                    <div><span className="text-silver-400 block font-medium">Airport Contact Dossier</span><span className="font-mono text-silver-700 leading-normal block mt-1">{activePartnerDetails.contact_info}</span></div>
                  </>
                )}

                {/* Specifics for vendors */}
                {activeTab === 'vendors' && (
                  <>
                    <div className="grid grid-cols-2 gap-2">
                      <div><span className="text-silver-400 block font-medium">Fleet Size</span><span className="font-semibold text-silver-800">{activePartnerDetails.fleet_size} Trucks</span></div>
                      <div><span className="text-silver-400 block font-medium">Rating Score</span><span className="font-bold text-amber-700">★ {Number(activePartnerDetails.rating).toFixed(1)}</span></div>
                    </div>
                    <div><span className="text-silver-400 block font-medium">Available Trucks</span><span className="font-semibold text-silver-800">{activePartnerDetails.vehicle_types}</span></div>
                    <div><span className="text-silver-400 block font-medium">Coverage Zones</span><span className="font-semibold text-silver-700 block mt-0.5">{activePartnerDetails.regions_covered}</span></div>
                    <div><span className="text-silver-400 block font-medium">Certifications</span><span className="font-semibold text-silver-700 block mt-0.5">{activePartnerDetails.certifications}</span></div>
                    <div><span className="text-silver-400 block font-medium">Insurance coverage Details</span><span className="font-semibold text-silver-700 block mt-0.5">{activePartnerDetails.insurance_details}</span></div>
                    <div><span className="text-silver-400 block font-medium">Contact Coordinates</span><span className="font-mono text-silver-700 block mt-0.5">{activePartnerDetails.contact_details}</span></div>
                  </>
                )}

              </div>
            </div>

            {/* TIMELINE LOGGER AND HISTORY DRAWER */}
            <div className="bg-white rounded-2xl border border-silver-200 p-6 shadow-premium space-y-4">
              <h3 className="text-md font-bold text-silver-900 flex items-center space-x-2">
                <MessageSquare className="w-5 h-5 text-aviation-600" />
                <span>Interaction Center</span>
              </h3>

              {/* Log new communication form */}
              {canWrite && (
                <form onSubmit={handleLogComm} className="space-y-3 bg-silver-50 p-4 rounded-xl border border-silver-200">
                  <span className="text-xs font-bold text-silver-600 block uppercase tracking-wider">Log Partner Interaction</span>
                  <div className="grid grid-cols-2 gap-2 text-xs">
                    <div>
                      <label className="block text-silver-500 mb-1">Type</label>
                      <select 
                        value={commType} 
                        onChange={(e) => setCommType(e.target.value)}
                        className="w-full bg-white border border-silver-200 rounded-lg p-1.5"
                      >
                        <option>Call</option>
                        <option>Email</option>
                        <option>Meeting</option>
                        <option>Note</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-silver-500 mb-1">Contact Person</label>
                      <input 
                        type="text" 
                        value={commContact}
                        onChange={(e) => setCommContact(e.target.value)}
                        placeholder="e.g. Sales Director"
                        className="w-full bg-white border border-silver-200 rounded-lg p-1.5"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs text-silver-500 mb-1">Notes / Summary</label>
                    <textarea 
                      required
                      value={commSummary}
                      onChange={(e) => setCommSummary(e.target.value)}
                      placeholder="Details of call or discussion..."
                      className="w-full bg-white border border-silver-200 rounded-lg p-2 text-xs h-16 resize-none focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-xs text-silver-500 mb-1">Follow-up Deadline</label>
                    <input 
                      type="date" 
                      value={commFollowUp}
                      onChange={(e) => setCommFollowUp(e.target.value)}
                      className="w-full bg-white border border-silver-200 rounded-lg p-1.5 text-xs"
                    />
                  </div>

                  <button 
                    type="submit"
                    className="w-full bg-aviation-950 text-white py-1.5 rounded-lg text-xs font-semibold hover:bg-aviation-900 transition-colors shadow-sm"
                  >
                    Log Interaction
                  </button>
                </form>
              )}

              {/* Interaction List Timeline */}
              <div className="space-y-3">
                <span className="text-xs font-bold text-silver-500 uppercase tracking-wider block">Communication Logs ({comms.length})</span>
                
                <div className="space-y-3 max-h-60 overflow-y-auto pr-1">
                  {comms.length === 0 ? (
                    <div className="text-center text-xs text-silver-400 py-6">No interactions logged yet for this partner</div>
                  ) : (
                    comms.map((c) => (
                      <div key={c.id} className="text-xs p-3 border border-silver-100 rounded-xl bg-white shadow-xs">
                        <div className="flex items-center justify-between mb-1.5">
                          <span className={`px-2 py-0.5 rounded-md font-bold text-[10px] uppercase font-mono ${
                            c.type === 'Call' ? 'bg-blue-50 text-blue-700' :
                            c.type === 'Email' ? 'bg-amber-50 text-amber-700' :
                            c.type === 'Meeting' ? 'bg-emerald-50 text-emerald-700' :
                            'bg-silver-100 text-silver-700'
                          }`}>
                            {c.type}
                          </span>
                          <span className="text-[10px] text-silver-400">{new Date(c.date).toLocaleDateString()}</span>
                        </div>
                        <p className="text-silver-700 leading-normal font-medium">{c.summary}</p>
                        {c.contact_person && (
                          <p className="text-[10px] text-silver-400 mt-1 font-semibold">Contact: {c.contact_person}</p>
                        )}
                        {c.follow_up_date && (
                          <div className="mt-1.5 pt-1.5 border-t border-silver-100 text-[10px] text-amber-700 flex items-center font-bold">
                            <span className="w-1.5 h-1.5 bg-amber-500 rounded-full mr-1.5" />
                            Follow Up due by {new Date(c.follow_up_date).toLocaleDateString()}
                          </div>
                        )}
                      </div>
                    ))
                  )}
                </div>
              </div>

            </div>

          </div>
        )}

      </div>

      {/* ==========================================
          ADD PARTNER MODAL
      ========================================== */}
      {showAddModal && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4 backdrop-blur-xs">
          <div className="bg-white rounded-2xl shadow-glass border border-silver-200 max-w-lg w-full max-h-[90vh] overflow-y-auto p-6 md:p-8 animate-scale-in">
            <div className="flex justify-between items-center mb-6">
              <h3 className="text-xl font-bold text-silver-900">Add New Partner Profile</h3>
              <button onClick={() => setShowAddModal(false)} className="p-1 rounded-lg hover:bg-silver-100 text-silver-400"><X className="w-5 h-5" /></button>
            </div>
            
            {formError && <div className="mb-4 p-3 bg-red-50 text-red-700 rounded-lg text-xs border border-red-100 font-semibold">{formError}</div>}

            <form onSubmit={handleAddSubmit} className="space-y-4 text-xs">
              
              {/* Form fields for Airlines */}
              {activeTab === 'airlines' && (
                <>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block font-bold text-silver-700 mb-1">Airline Company Name</label>
                      <input type="text" required value={formData.name} onChange={(e) => setFormData({...formData, name: e.target.value})} placeholder="e.g. Lufthansa Cargo" className="w-full bg-silver-50 border border-silver-200 rounded-lg p-2 focus:ring-1 focus:ring-aviation-500" />
                    </div>
                    <div>
                      <label className="block font-bold text-silver-700 mb-1">Country Scope</label>
                      <input type="text" required value={formData.country} onChange={(e) => setFormData({...formData, country: e.target.value})} placeholder="e.g. Germany" className="w-full bg-silver-50 border border-silver-200 rounded-lg p-2" />
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block font-bold text-silver-700 mb-1">IATA Carrier Code</label>
                      <input type="text" required maxLength={3} value={formData.iata_code} onChange={(e) => setFormData({...formData, iata_code: e.target.value.toUpperCase()})} placeholder="e.g. LH" className="w-full bg-silver-50 border border-silver-200 rounded-lg p-2 focus:ring-1 focus:ring-aviation-500 font-mono font-bold" />
                    </div>
                    <div>
                      <label className="block font-bold text-silver-700 mb-1">ICAO Carrier Code</label>
                      <input type="text" required maxLength={4} value={formData.icao_code} onChange={(e) => setFormData({...formData, icao_code: e.target.value.toUpperCase()})} placeholder="e.g. GEC" className="w-full bg-silver-50 border border-silver-200 rounded-lg p-2 font-mono" />
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block font-bold text-silver-700 mb-1">Headquarters City</label>
                      <input type="text" value={formData.headquarters} onChange={(e) => setFormData({...formData, headquarters: e.target.value})} placeholder="e.g. Frankfurt" className="w-full bg-silver-50 border border-silver-200 rounded-lg p-2" />
                    </div>
                    <div>
                      <label className="block font-bold text-silver-700 mb-1">Maximum Payload Capacity (kg)</label>
                      <input type="number" value={formData.cargo_capacity} onChange={(e) => setFormData({...formData, cargo_capacity: Number(e.target.value)})} placeholder="100000" className="w-full bg-silver-50 border border-silver-200 rounded-lg p-2 font-mono" />
                    </div>
                  </div>
                  <div>
                    <label className="block font-bold text-silver-700 mb-1">Fleet Description</label>
                    <textarea value={formData.fleet_details} onChange={(e) => setFormData({...formData, fleet_details: e.target.value})} placeholder="Boeing 777F freighters, passenger belly capacity..." className="w-full bg-silver-50 border border-silver-200 rounded-lg p-2 h-16 resize-none" />
                  </div>
                  <div className="border-t border-silver-100 pt-3">
                    <span className="font-bold text-silver-600 block mb-2">Key Contact Details</span>
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="block text-silver-500 mb-1">Contact Name</label>
                        <input type="text" value={formData.contact_name} onChange={(e) => setFormData({...formData, contact_name: e.target.value})} placeholder="Dieter Schmidt" className="w-full bg-silver-50 border border-silver-200 rounded-lg p-2" />
                      </div>
                      <div>
                        <label className="block text-silver-500 mb-1">Corporate Email</label>
                        <input type="email" value={formData.email} onChange={(e) => setFormData({...formData, email: e.target.value})} placeholder="ops@lufthansa.com" className="w-full bg-silver-50 border border-silver-200 rounded-lg p-2" />
                      </div>
                    </div>
                  </div>
                </>
              )}

              {/* Form fields for Agents */}
              {activeTab === 'agents' && (
                <>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block font-bold text-silver-700 mb-1">Agent Name</label>
                      <input type="text" required value={formData.agent_name} onChange={(e) => setFormData({...formData, agent_name: e.target.value})} placeholder="e.g. Frankfurt Cargo Services" className="w-full bg-silver-50 border border-silver-200 rounded-lg p-2" />
                    </div>
                    <div>
                      <label className="block font-bold text-silver-700 mb-1">Operating Hours</label>
                      <input type="text" required value={formData.operating_hours} onChange={(e) => setFormData({...formData, operating_hours: e.target.value})} placeholder="e.g. 24/7 or 06:00-22:00" className="w-full bg-silver-50 border border-silver-200 rounded-lg p-2" />
                    </div>
                  </div>
                  <div className="grid grid-cols-3 gap-2">
                    <div className="col-span-2">
                      <label className="block font-bold text-silver-700 mb-1">Airport Name</label>
                      <input type="text" required value={formData.airport_name} onChange={(e) => setFormData({...formData, airport_name: e.target.value})} placeholder="e.g. Frankfurt Airport" className="w-full bg-silver-50 border border-silver-200 rounded-lg p-2" />
                    </div>
                    <div>
                      <label className="block font-bold text-silver-700 mb-1">Airport Code</label>
                      <input type="text" required maxLength={3} value={formData.airport_code} onChange={(e) => setFormData({...formData, airport_code: e.target.value.toUpperCase()})} placeholder="e.g. FRA" className="w-full bg-silver-50 border border-silver-200 rounded-lg p-2 font-mono font-bold" />
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block font-bold text-silver-700 mb-1">City</label>
                      <input type="text" required value={formData.city} onChange={(e) => setFormData({...formData, city: e.target.value})} placeholder="Frankfurt" className="w-full bg-silver-50 border border-silver-200 rounded-lg p-2" />
                    </div>
                    <div>
                      <label className="block font-bold text-silver-700 mb-1">Country</label>
                      <input type="text" required value={formData.country} onChange={(e) => setFormData({...formData, country: e.target.value})} placeholder="Germany" className="w-full bg-silver-50 border border-silver-200 rounded-lg p-2" />
                    </div>
                  </div>
                  <div>
                    <label className="block font-bold text-silver-700 mb-1">Ground Handling Services Offered</label>
                    <textarea value={formData.services_offered} onChange={(e) => setFormData({...formData, services_offered: e.target.value})} placeholder="Perishables storage, customs handling, cold chain, dangerous goods..." className="w-full bg-silver-50 border border-silver-200 rounded-lg p-2 h-16 resize-none" />
                  </div>
                  <div>
                    <label className="block font-bold text-silver-700 mb-1">Contact & Dispatch Coordinates</label>
                    <input type="text" value={formData.contact_info} onChange={(e) => setFormData({...formData, contact_info: e.target.value})} placeholder="ops@fcs-handling.de | +49 69 690 1234" className="w-full bg-silver-50 border border-silver-200 rounded-lg p-2" />
                  </div>
                </>
              )}

              {/* Form fields for Vendors */}
              {activeTab === 'vendors' && (
                <>
                  <div className="grid grid-cols-3 gap-2">
                    <div className="col-span-2">
                      <label className="block font-bold text-silver-700 mb-1">Company Trucking Name</label>
                      <input type="text" required value={formData.company_name} onChange={(e) => setFormData({...formData, company_name: e.target.value})} placeholder="e.g. RoadFeeder Logistics" className="w-full bg-silver-50 border border-silver-200 rounded-lg p-2" />
                    </div>
                    <div>
                      <label className="block font-bold text-silver-700 mb-1">Fleet Truck Size</label>
                      <input type="number" required value={formData.fleet_size} onChange={(e) => setFormData({...formData, fleet_size: Number(e.target.value)})} placeholder="50" className="w-full bg-silver-50 border border-silver-200 rounded-lg p-2" />
                    </div>
                  </div>
                  <div>
                    <label className="block font-bold text-silver-700 mb-1">Vehicle Fleet Types</label>
                    <input type="text" value={formData.vehicle_types} onChange={(e) => setFormData({...formData, vehicle_types: e.target.value})} placeholder="e.g. Semi-Trailers, Perishable Reefer Trucks, Sprinter Vans" className="w-full bg-silver-50 border border-silver-200 rounded-lg p-2" />
                  </div>
                  <div>
                    <label className="block font-bold text-silver-700 mb-1">Coverage Regions / Routes</label>
                    <textarea value={formData.regions_covered} onChange={(e) => setFormData({...formData, regions_covered: e.target.value})} placeholder="Western Europe, Central Germany..." className="w-full bg-silver-50 border border-silver-200 rounded-lg p-2 h-12 resize-none" />
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block font-bold text-silver-700 mb-1">Company Certifications</label>
                      <input type="text" value={formData.certifications} onChange={(e) => setFormData({...formData, certifications: e.target.value})} placeholder="TAPA TSR 1, GDP Pharma..." className="w-full bg-silver-50 border border-silver-200 rounded-lg p-2" />
                    </div>
                    <div>
                      <label className="block font-bold text-silver-700 mb-1">Insurance details</label>
                      <input type="text" value={formData.insurance_details} onChange={(e) => setFormData({...formData, insurance_details: e.target.value})} placeholder="Cargo Liability EUR 10M..." className="w-full bg-silver-50 border border-silver-200 rounded-lg p-2" />
                    </div>
                  </div>
                  <div>
                    <label className="block font-bold text-silver-700 mb-1">Contact Coordinates</label>
                    <input type="text" value={formData.contact_details} onChange={(e) => setFormData({...formData, contact_details: e.target.value})} placeholder="dispatch@roadfeeder.eu | +49 89 12345" className="w-full bg-silver-50 border border-silver-200 rounded-lg p-2" />
                  </div>
                </>
              )}

              <button
                type="submit"
                className="w-full bg-aviation-950 text-white font-bold py-2.5 rounded-xl hover:bg-aviation-900 transition-colors shadow-premium text-sm"
              >
                Create Partner Registry
              </button>
            </form>
          </div>
        </div>
      )}

      {/* ==========================================
          EDIT PARTNER MODAL
      ========================================== */}
      {showEditModal && editTarget && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4 backdrop-blur-xs">
          <div className="bg-white rounded-2xl shadow-glass border border-silver-200 max-w-lg w-full max-h-[90vh] overflow-y-auto p-6 md:p-8 animate-scale-in">
            <div className="flex justify-between items-center mb-6">
              <h3 className="text-xl font-bold text-silver-900">Modify Partner Profile</h3>
              <button onClick={() => setShowEditModal(false)} className="p-1 rounded-lg hover:bg-silver-100 text-silver-400"><X className="w-5 h-5" /></button>
            </div>
            
            {formError && <div className="mb-4 p-3 bg-red-50 text-red-700 rounded-lg text-xs border border-red-100 font-semibold">{formError}</div>}

            <form onSubmit={handleEditSubmit} className="space-y-4 text-xs">
              
              {/* Form fields for Airlines Edit */}
              {activeTab === 'airlines' && (
                <>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block font-bold text-silver-700 mb-1">Airline Company Name</label>
                      <input type="text" required value={formData.name} onChange={(e) => setFormData({...formData, name: e.target.value})} className="w-full bg-silver-50 border border-silver-200 rounded-lg p-2 focus:ring-1 focus:ring-aviation-500" />
                    </div>
                    <div>
                      <label className="block font-bold text-silver-700 mb-1">Country Scope</label>
                      <input type="text" required value={formData.country} onChange={(e) => setFormData({...formData, country: e.target.value})} className="w-full bg-silver-50 border border-silver-200 rounded-lg p-2" />
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block font-bold text-silver-700 mb-1">IATA Carrier Code</label>
                      <input type="text" required maxLength={3} value={formData.iata_code} onChange={(e) => setFormData({...formData, iata_code: e.target.value.toUpperCase()})} className="w-full bg-silver-50 border border-silver-200 rounded-lg p-2 font-mono font-bold" />
                    </div>
                    <div>
                      <label className="block font-bold text-silver-700 mb-1">ICAO Carrier Code</label>
                      <input type="text" required maxLength={4} value={formData.icao_code} onChange={(e) => setFormData({...formData, icao_code: e.target.value.toUpperCase()})} className="w-full bg-silver-50 border border-silver-200 rounded-lg p-2 font-mono" />
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block font-bold text-silver-700 mb-1">Headquarters City</label>
                      <input type="text" value={formData.headquarters} onChange={(e) => setFormData({...formData, headquarters: e.target.value})} className="w-full bg-silver-50 border border-silver-200 rounded-lg p-2" />
                    </div>
                    <div>
                      <label className="block font-bold text-silver-700 mb-1">Maximum Payload Capacity (kg)</label>
                      <input type="number" value={formData.cargo_capacity} onChange={(e) => setFormData({...formData, cargo_capacity: Number(e.target.value)})} className="w-full bg-silver-50 border border-silver-200 rounded-lg p-2 font-mono" />
                    </div>
                  </div>
                  <div>
                    <label className="block font-bold text-silver-700 mb-1">Fleet Description</label>
                    <textarea value={formData.fleet_details} onChange={(e) => setFormData({...formData, fleet_details: e.target.value})} className="w-full bg-silver-50 border border-silver-200 rounded-lg p-2 h-16 resize-none" />
                  </div>
                  <div className="grid grid-cols-2 gap-3 border-t border-silver-100 pt-3">
                    <div>
                      <label className="block font-bold text-silver-700 mb-1">Health Score (0-100)</label>
                      <input type="number" min={0} max={100} value={formData.health_score} onChange={(e) => setFormData({...formData, health_score: Number(e.target.value)})} className="w-full bg-silver-50 border border-silver-200 rounded-lg p-2 font-mono" />
                    </div>
                    <div>
                      <label className="block font-bold text-silver-500 mb-1">Key Contact Person</label>
                      <input type="text" value={formData.contact_name} onChange={(e) => setFormData({...formData, contact_name: e.target.value})} className="w-full bg-silver-50 border border-silver-200 rounded-lg p-2" />
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-silver-500 mb-1">Corporate Email</label>
                      <input type="email" value={formData.email} onChange={(e) => setFormData({...formData, email: e.target.value})} className="w-full bg-silver-50 border border-silver-200 rounded-lg p-2" />
                    </div>
                    <div>
                      <label className="block text-silver-500 mb-1">Phone</label>
                      <input type="text" value={formData.phone} onChange={(e) => setFormData({...formData, phone: e.target.value})} className="w-full bg-silver-50 border border-silver-200 rounded-lg p-2" />
                    </div>
                  </div>
                </>
              )}

              {/* Form fields for Agents Edit */}
              {activeTab === 'agents' && (
                <>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block font-bold text-silver-700 mb-1">Agent Name</label>
                      <input type="text" required value={formData.agent_name} onChange={(e) => setFormData({...formData, agent_name: e.target.value})} className="w-full bg-silver-50 border border-silver-200 rounded-lg p-2" />
                    </div>
                    <div>
                      <label className="block font-bold text-silver-700 mb-1">Operating Hours</label>
                      <input type="text" required value={formData.operating_hours} onChange={(e) => setFormData({...formData, operating_hours: e.target.value})} className="w-full bg-silver-50 border border-silver-200 rounded-lg p-2" />
                    </div>
                  </div>
                  <div className="grid grid-cols-3 gap-2">
                    <div className="col-span-2">
                      <label className="block font-bold text-silver-700 mb-1">Airport Name</label>
                      <input type="text" required value={formData.airport_name} onChange={(e) => setFormData({...formData, airport_name: e.target.value})} className="w-full bg-silver-50 border border-silver-200 rounded-lg p-2" />
                    </div>
                    <div>
                      <label className="block font-bold text-silver-700 mb-1">Airport Code</label>
                      <input type="text" required maxLength={3} value={formData.airport_code} onChange={(e) => setFormData({...formData, airport_code: e.target.value.toUpperCase()})} className="w-full bg-silver-50 border border-silver-200 rounded-lg p-2 font-mono font-bold" />
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block font-bold text-silver-700 mb-1">City</label>
                      <input type="text" required value={formData.city} onChange={(e) => setFormData({...formData, city: e.target.value})} className="w-full bg-silver-50 border border-silver-200 rounded-lg p-2" />
                    </div>
                    <div>
                      <label className="block font-bold text-silver-700 mb-1">Country</label>
                      <input type="text" required value={formData.country} onChange={(e) => setFormData({...formData, country: e.target.value})} className="w-full bg-silver-50 border border-silver-200 rounded-lg p-2" />
                    </div>
                  </div>
                  <div>
                    <label className="block font-bold text-silver-700 mb-1">Ground Handling Services Offered</label>
                    <textarea value={formData.services_offered} onChange={(e) => setFormData({...formData, services_offered: e.target.value})} className="w-full bg-silver-50 border border-silver-200 rounded-lg p-2 h-16 resize-none" />
                  </div>
                  <div>
                    <label className="block font-bold text-silver-700 mb-1">Contact & Dispatch Coordinates</label>
                    <input type="text" value={formData.contact_info} onChange={(e) => setFormData({...formData, contact_info: e.target.value})} className="w-full bg-silver-50 border border-silver-200 rounded-lg p-2" />
                  </div>
                </>
              )}

              {/* Form fields for Vendors Edit */}
              {activeTab === 'vendors' && (
                <>
                  <div className="grid grid-cols-3 gap-2">
                    <div className="col-span-2">
                      <label className="block font-bold text-silver-700 mb-1">Company Trucking Name</label>
                      <input type="text" required value={formData.company_name} onChange={(e) => setFormData({...formData, company_name: e.target.value})} className="w-full bg-silver-50 border border-silver-200 rounded-lg p-2" />
                    </div>
                    <div>
                      <label className="block font-bold text-silver-700 mb-1">Fleet Truck Size</label>
                      <input type="number" required value={formData.fleet_size} onChange={(e) => setFormData({...formData, fleet_size: Number(e.target.value)})} className="w-full bg-silver-50 border border-silver-200 rounded-lg p-2" />
                    </div>
                  </div>
                  <div>
                    <label className="block font-bold text-silver-700 mb-1">Vehicle Fleet Types</label>
                    <input type="text" value={formData.vehicle_types} onChange={(e) => setFormData({...formData, vehicle_types: e.target.value})} className="w-full bg-silver-50 border border-silver-200 rounded-lg p-2" />
                  </div>
                  <div>
                    <label className="block font-bold text-silver-700 mb-1">Coverage Regions / Routes</label>
                    <textarea value={formData.regions_covered} onChange={(e) => setFormData({...formData, regions_covered: e.target.value})} className="w-full bg-silver-50 border border-silver-200 rounded-lg p-2 h-12 resize-none" />
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block font-bold text-silver-700 mb-1">Company Certifications</label>
                      <input type="text" value={formData.certifications} onChange={(e) => setFormData({...formData, certifications: e.target.value})} className="w-full bg-silver-50 border border-silver-200 rounded-lg p-2" />
                    </div>
                    <div>
                      <label className="block font-bold text-silver-700 mb-1">Insurance details</label>
                      <input type="text" value={formData.insurance_details} onChange={(e) => setFormData({...formData, insurance_details: e.target.value})} className="w-full bg-silver-50 border border-silver-200 rounded-lg p-2" />
                    </div>
                  </div>
                  <div>
                    <label className="block font-bold text-silver-700 mb-1">Contact Coordinates</label>
                    <input type="text" value={formData.contact_details} onChange={(e) => setFormData({...formData, contact_details: e.target.value})} className="w-full bg-silver-50 border border-silver-200 rounded-lg p-2" />
                  </div>
                </>
              )}

              <button
                type="submit"
                className="w-full bg-aviation-950 text-white font-bold py-2.5 rounded-xl hover:bg-aviation-900 transition-colors shadow-premium text-sm"
              >
                Save Profile Changes
              </button>
            </form>
          </div>
        </div>
      )}

    </div>
  );
};
