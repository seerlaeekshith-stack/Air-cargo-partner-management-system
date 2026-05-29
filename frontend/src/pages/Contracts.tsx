import React, { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { 
  FileText, Search, Plus, Edit3, Trash2, ShieldAlert, Calendar, 
  RefreshCw, X, Upload, CheckCircle2, AlertTriangle, AlertCircle, FileCheck, Info
} from 'lucide-react';

export const Contracts: React.FC = () => {
  const { hasRole } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const selectedContractId = searchParams.get('id');

  const [contracts, setContracts] = useState<any[]>([]);
  const [airlines, setAirlines] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  // Selected details state
  const [activeContract, setActiveContract] = useState<any>(null);
  const [activeAnalysis, setActiveAnalysis] = useState<any>(null);

  // File uploading states
  const [uploadFile, setUploadFile] = useState<File | null>(null);
  const [uploadLoading, setUploadLoading] = useState(false);
  const [uploadSuccess, setUploadSuccess] = useState(false);

  // Modal states
  const [showAddModal, setShowAddModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [editTarget, setEditTarget] = useState<any>(null);
  const [formError, setFormError] = useState<string | null>(null);

  // Form input states
  const [formData, setFormData] = useState<any>({
    contract_number: '',
    partner_name: '',
    partner_id: '',
    partner_type: 'airline',
    start_date: '',
    end_date: '',
    status: 'Draft',
    details_json: {}
  });

  const loadData = async () => {
    setLoading(true);
    try {
      const data = await api.contracts.list();
      setContracts(data);

      const airList = await api.partners.getAirlines();
      setAirlines(airList);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  // Sync details if selected in query
  const loadContractDetails = async (id: number) => {
    try {
      const contract = await api.contracts.getById(id);
      setActiveContract(contract);
      
      // Parse details json from DB
      if (contract.details_json) {
        try {
          const parsed = typeof contract.details_json === 'string' 
            ? JSON.parse(contract.details_json) 
            : contract.details_json;
          setActiveAnalysis(parsed);
        } catch (_) {
          setActiveAnalysis(null);
        }
      } else {
        setActiveAnalysis(null);
      }
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    if (selectedContractId) {
      loadContractDetails(Number(selectedContractId));
    } else {
      setActiveContract(null);
      setActiveAnalysis(null);
    }
  }, [selectedContractId]);

  const handleSelectContract = (id: number) => {
    setSearchParams({ id: id.toString() });
    setUploadFile(null);
    setUploadSuccess(false);
  };

  const handleCloseDetails = () => {
    setSearchParams({});
    setActiveContract(null);
    setActiveAnalysis(null);
  };

  // PDF Upload handler
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      if (file.type !== 'application/pdf') {
        alert('Only PDF documents can be analyzed by CargoLink AI');
        return;
      }
      setUploadFile(file);
      setUploadSuccess(false);
    }
  };

  const handleUploadSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!uploadFile || !activeContract) return;

    setUploadLoading(true);
    try {
      const res = await api.contracts.upload(activeContract.id, uploadFile);
      setUploadSuccess(true);
      setUploadFile(null);
      
      // Refresh current details & listings
      loadContractDetails(activeContract.id);
      loadData();
    } catch (err: any) {
      alert(err.message || 'File upload and AI indexing failed');
    } finally {
      setUploadLoading(false);
    }
  };

  // CRUD Actions
  const handleOpenAdd = () => {
    setFormError(null);
    setFormData({
      contract_number: `CON-2026-N-${Math.floor(1000 + Math.random() * 9000)}`,
      partner_id: airlines[0]?.id || '',
      partner_name: airlines[0]?.name || '',
      partner_type: 'airline',
      start_date: new Date().toISOString().split('T')[0],
      end_date: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
      status: 'Draft',
      details_json: {}
    });
    setShowAddModal(true);
  };

  const handleAddSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    
    // Resolve partner name from lists
    const airlineMatch = airlines.find(a => a.id === Number(formData.partner_id));
    const partnerName = airlineMatch ? airlineMatch.name : 'Unknown Partner';
    
    try {
      await api.contracts.create({
        ...formData,
        partner_name: partnerName,
        partner_id: Number(formData.partner_id)
      });
      setShowAddModal(false);
      loadData();
    } catch (err: any) {
      setFormError(err.message || 'Failed to create contract draft');
    }
  };

  const handleOpenEdit = (con: any) => {
    setFormError(null);
    setEditTarget(con);
    setFormData({ ...con });
    setShowEditModal(true);
  };

  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    try {
      await api.contracts.update(editTarget.id, formData);
      setShowEditModal(false);
      loadData();
      if (activeContract && activeContract.id === editTarget.id) {
        loadContractDetails(editTarget.id);
      }
    } catch (err: any) {
      setFormError(err.message || 'Failed to update contract');
    }
  };

  const handleDelete = async (id: number) => {
    if (!window.confirm('Are you sure you want to delete this contract record? PDF documents stored in Supabase/local will be deleted.')) return;
    try {
      await api.contracts.delete(id);
      loadData();
      if (activeContract && activeContract.id === id) {
        handleCloseDetails();
      }
    } catch (err: any) {
      alert(err.message || 'Failed to delete contract');
    }
  };

  const canWrite = hasRole(['Super Admin', 'Operations Manager', 'Regional Manager']);

  return (
    <div className="space-y-6 animate-fade-in">
      
      {/* Upper header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-extrabold text-silver-950 tracking-tight">Contract Hub</h1>
          <p className="text-silver-500 mt-1">Upload capacity contracts, run PDF clauses extraction audits, and trigger renewal checks.</p>
        </div>
        {canWrite && (
          <button
            onClick={handleOpenAdd}
            className="flex items-center space-x-2 bg-aviation-950 text-white px-4 py-2.5 rounded-xl text-sm font-semibold hover:bg-aviation-900 transition-colors shadow-premium self-start sm:self-auto"
          >
            <Plus className="w-5 h-5" />
            <span>Draft New Contract</span>
          </button>
        )}
      </div>

      {/* Main split view: Listings on left, AI Analysis drawer on right */}
      <div className="grid lg:grid-cols-12 gap-8 items-start">
        
        {/* LEFT COLUMN: LIST */}
        <div className={`${activeContract ? 'lg:col-span-7' : 'lg:col-span-12'} bg-white rounded-2xl border border-silver-200 shadow-premium overflow-hidden transition-all duration-300`}>
          <div className="p-4 border-b border-silver-200 bg-silver-50">
            <span className="text-xs font-bold text-silver-500 uppercase tracking-wider block">Contract Agreements Registry</span>
          </div>

          <div className="overflow-x-auto">
            {loading ? (
              <div className="py-20 text-center text-silver-500 flex flex-col items-center justify-center">
                <RefreshCw className="w-8 h-8 animate-spin text-aviation-600 mb-2" />
                <span>Loading contracts...</span>
              </div>
            ) : (
              <table className="w-full text-left">
                <thead>
                  <tr className="bg-silver-50 border-b border-silver-200 text-xs font-bold text-silver-500 uppercase tracking-wider">
                    <th className="px-6 py-4">Contract ID</th>
                    <th className="px-6 py-4">Partner Name</th>
                    <th className="px-6 py-4">Status</th>
                    <th className="px-6 py-4">Valid Period</th>
                    <th className="px-6 py-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-silver-100 text-sm">
                  {contracts.length === 0 ? (
                    <tr><td colSpan={5} className="p-8 text-center text-silver-400">No contracts drafted or uploaded</td></tr>
                  ) : (
                    contracts.map((con) => {
                      const isExpired = new Date(con.end_date) < new Date();
                      const isHighlighted = activeContract && activeContract.id === con.id;
                      return (
                        <tr 
                          key={con.id} 
                          className={`
                            hover:bg-silver-50/50 transition-colors cursor-pointer
                            ${isHighlighted ? 'bg-aviation-50 border-l-4 border-l-aviation-500' : ''}
                          `}
                          onClick={() => handleSelectContract(con.id)}
                        >
                          <td className="px-6 py-4 font-bold text-silver-900 font-mono">
                            {con.contract_number}
                          </td>
                          <td className="px-6 py-4">
                            <div className="flex flex-col">
                              <span className="font-semibold text-silver-800">{con.partner_name}</span>
                              <span className="text-[10px] text-silver-400 capitalize mt-0.5">{con.partner_type}</span>
                            </div>
                          </td>
                          <td className="px-6 py-4">
                            <span className={`px-2.5 py-1 rounded-full text-[10px] font-bold ${
                              con.status === 'Active' ? 'bg-emerald-50 text-emerald-700 border border-emerald-100' :
                              con.status === 'Draft' ? 'bg-blue-50 text-blue-700' :
                              'bg-rose-50 text-rose-700'
                            }`}>
                              {con.status}
                            </span>
                          </td>
                          <td className="px-6 py-4 font-mono text-xs text-silver-600">
                            {con.start_date} to {con.end_date}
                          </td>
                          <td className="px-6 py-4 text-right space-x-1" onClick={(e) => e.stopPropagation()}>
                            <button onClick={() => handleSelectContract(con.id)} className="p-1.5 rounded-lg hover:bg-silver-100 text-silver-500" title="AI Analyzer Details"><FileCheck className="w-4 h-4 text-aviation-600" /></button>
                            {canWrite && <button onClick={() => handleOpenEdit(con)} className="p-1.5 rounded-lg hover:bg-silver-100 text-silver-500" title="Edit Properties"><Edit3 className="w-4 h-4" /></button>}
                            {hasRole(['Super Admin', 'Operations Manager']) && <button onClick={() => handleDelete(con.id)} className="p-1.5 rounded-lg hover:bg-red-50 text-red-500" title="Delete"><Trash2 className="w-4 h-4" /></button>}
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

        {/* RIGHT COLUMN: AI ANALYSIS DRAWER & PDF UPLOADER */}
        {activeContract && (
          <div className="lg:col-span-5 space-y-6">
            
            {/* Master metadata & upload triggers */}
            <div className="bg-white rounded-2xl border border-silver-200 p-6 shadow-premium relative space-y-4">
              <button onClick={handleCloseDetails} className="absolute top-4 right-4 p-1 rounded-lg hover:bg-silver-100 text-silver-400"><X className="w-5 h-5" /></button>

              <div className="flex items-center space-x-3 mb-2">
                <FileText className="w-10 h-10 text-aviation-600 shrink-0" />
                <div>
                  <h3 className="text-lg font-bold text-silver-900 font-mono leading-none">{activeContract.contract_number}</h3>
                  <span className="text-xs text-silver-500 block mt-1">{activeContract.partner_name}</span>
                </div>
              </div>

              {/* Status information */}
              <div className="bg-silver-50 p-4 rounded-xl border border-silver-200 grid grid-cols-2 gap-3 text-xs">
                <div>
                  <span className="text-silver-400 block">Valid Period</span>
                  <span className="font-semibold text-silver-700 font-mono">{activeContract.start_date} to {activeContract.end_date}</span>
                </div>
                <div>
                  <span className="text-silver-400 block">Contract Status</span>
                  <span className="font-bold text-silver-800">{activeContract.status}</span>
                </div>
              </div>

              {/* Document upload box */}
              {canWrite && (
                <form onSubmit={handleUploadSubmit} className="border-t border-silver-100 pt-4 space-y-3">
                  <span className="text-xs font-bold text-silver-600 block uppercase tracking-wider">Upload PDF Contract Agreement</span>
                  
                  {activeContract.document_path ? (
                    <div className="bg-emerald-50 text-emerald-800 border border-emerald-100 p-3 rounded-xl text-xs flex items-center space-x-2">
                      <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                      <div className="flex-1 truncate">
                        <span className="font-bold">PDF indexed:</span> {activeContract.document_path}
                      </div>
                      <a 
                        href={`http://localhost:5000/${activeContract.document_path}`} 
                        target="_blank" 
                        rel="noreferrer"
                        className="text-aviation-600 font-black hover:underline"
                      >
                        Preview
                      </a>
                    </div>
                  ) : (
                    <div className="bg-amber-50 text-amber-800 border border-amber-100 p-3 rounded-xl text-xs flex items-start space-x-2">
                      <Info className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                      <span>No active PDF file attached to this metadata. Upload a PDF to trigger the AI contract analyzer scanning.</span>
                    </div>
                  )}

                  <div className="flex items-center space-x-2">
                    <input 
                      type="file" 
                      accept=".pdf"
                      id="contract-pdf"
                      onChange={handleFileChange}
                      className="hidden"
                    />
                    <label 
                      htmlFor="contract-pdf"
                      className="flex-1 bg-silver-100 hover:bg-silver-200 border border-silver-300 rounded-xl py-2 px-3 text-xs font-semibold cursor-pointer text-center text-silver-700 flex items-center justify-center space-x-1.5"
                    >
                      <Upload className="w-4 h-4" />
                      <span className="truncate">{uploadFile ? uploadFile.name : 'Select PDF File'}</span>
                    </label>

                    {uploadFile && (
                      <button
                        type="submit"
                        disabled={uploadLoading}
                        className="bg-aviation-950 hover:bg-aviation-900 text-white font-bold py-2 px-4 rounded-xl text-xs disabled:bg-silver-400"
                      >
                        {uploadLoading ? 'Running AI Analyzer...' : 'Analyze PDF'}
                      </button>
                    )}
                  </div>

                  {uploadSuccess && (
                    <p className="text-emerald-600 text-xs font-bold text-center">Contract uploaded and parsed successfully!</p>
                  )}
                </form>
              )}
            </div>

            {/* AI CONTRACT ANALYZER RESULTS */}
            {activeAnalysis ? (
              <div className="bg-white rounded-2xl border border-silver-200 p-6 shadow-premium space-y-5 animate-scale-in">
                <div className="flex items-center space-x-2.5 pb-3 border-b border-silver-100">
                  <div className="w-8 h-8 rounded-lg bg-aviation-50 border border-aviation-100 flex items-center justify-center text-aviation-600 shadow-sm">
                    <FileCheck className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="text-md font-bold text-silver-900 leading-none">AI Contract Audit Summary</h3>
                    <span className="text-[10px] text-silver-400 mt-1 block">Trained legal parser engine execution result</span>
                  </div>
                </div>

                {/* Executive Summary */}
                <div className="text-xs space-y-1.5">
                  <span className="text-aviation-600 font-bold block uppercase tracking-wider text-[10px]">Executive Summary</span>
                  <p className="text-silver-700 leading-relaxed font-medium bg-silver-50 p-3 rounded-xl border border-silver-200">{activeAnalysis.summary}</p>
                </div>

                {/* Clauses */}
                <div className="text-xs space-y-2">
                  <span className="text-aviation-600 font-bold block uppercase tracking-wider text-[10px]">Key Clauses Extracted</span>
                  <div className="space-y-2">
                    {activeAnalysis.clauses?.map((c: string, i: number) => (
                      <div key={i} className="p-3 border border-silver-100 rounded-xl bg-white flex items-start space-x-2.5 shadow-xs">
                        <span className="font-bold text-aviation-500 shrink-0">C{i+1}</span>
                        <p className="text-silver-700 leading-relaxed font-medium">{c}</p>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Risks */}
                <div className="text-xs space-y-2">
                  <span className="text-rose-600 font-bold block uppercase tracking-wider text-[10px]">Identified Risks & Service Limits</span>
                  <div className="space-y-2">
                    {activeAnalysis.risks?.map((r: string, i: number) => (
                      <div key={i} className="p-3 bg-rose-50/40 border border-rose-100 rounded-xl flex items-start space-x-2.5">
                        <AlertTriangle className="w-4 h-4 text-rose-500 shrink-0 mt-0.5" />
                        <p className="text-rose-900 leading-relaxed font-semibold">{r}</p>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Obligations */}
                <div className="text-xs space-y-2">
                  <span className="text-emerald-700 font-bold block uppercase tracking-wider text-[10px]">Operational Obligations</span>
                  <div className="space-y-2">
                    {activeAnalysis.obligations?.map((ob: string, i: number) => (
                      <div key={i} className="p-3 bg-emerald-50/20 border border-emerald-100 rounded-xl flex items-start space-x-2.5">
                        <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                        <p className="text-emerald-900 leading-relaxed font-semibold">{ob}</p>
                      </div>
                    ))}
                  </div>
                </div>

              </div>
            ) : (
              <div className="bg-white rounded-2xl border border-silver-200 p-8 shadow-premium text-center text-xs text-silver-400">
                Attach a PDF file to run the AI Legal auditor and inspect extracted key liabilities.
              </div>
            )}

          </div>
        )}

      </div>

      {/* ==========================================
          ADD CONTRACT DRAFT MODAL
      ========================================== */}
      {showAddModal && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4 backdrop-blur-xs">
          <div className="bg-white rounded-2xl shadow-glass border border-silver-200 max-w-lg w-full p-6 md:p-8 animate-scale-in">
            <div className="flex justify-between items-center mb-6">
              <h3 className="text-xl font-bold text-silver-900">Draft New Contract</h3>
              <button onClick={() => setShowAddModal(false)} className="p-1 rounded-lg hover:bg-silver-100 text-silver-400"><X className="w-5 h-5" /></button>
            </div>

            {formError && <div className="mb-4 p-3 bg-red-50 text-red-700 rounded-lg text-xs font-semibold">{formError}</div>}

            <form onSubmit={handleAddSubmit} className="space-y-4 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-silver-700 mb-1">Contract Number</label>
                  <input type="text" required value={formData.contract_number} onChange={(e) => setFormData({...formData, contract_number: e.target.value})} className="w-full bg-silver-50 border border-silver-200 rounded-lg p-2 font-mono font-bold" />
                </div>
                <div>
                  <label className="block font-bold text-silver-700 mb-1">Partner Type</label>
                  <select value={formData.partner_type} onChange={(e) => setFormData({...formData, partner_type: e.target.value})} className="w-full bg-silver-50 border border-silver-200 rounded-lg p-2">
                    <option value="airline">Airline Carrier</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block font-bold text-silver-700 mb-1">Select Carrier Partner</label>
                <select value={formData.partner_id} onChange={(e) => setFormData({...formData, partner_id: e.target.value})} className="w-full bg-silver-50 border border-silver-200 rounded-lg p-2">
                  {airlines.map(x => <option key={x.id} value={x.id}>{x.name} ({x.iata_code})</option>)}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-silver-700 mb-1">Contract Start Date</label>
                  <input type="date" required value={formData.start_date} onChange={(e) => setFormData({...formData, start_date: e.target.value})} className="w-full bg-silver-50 border border-silver-200 rounded-lg p-2 font-mono" />
                </div>
                <div>
                  <label className="block font-bold text-silver-700 mb-1">Contract End Date</label>
                  <input type="date" required value={formData.end_date} onChange={(e) => setFormData({...formData, end_date: e.target.value})} className="w-full bg-silver-50 border border-silver-200 rounded-lg p-2 font-mono" />
                </div>
              </div>

              <button
                type="submit"
                className="w-full bg-aviation-950 text-white font-bold py-2.5 rounded-xl hover:bg-aviation-900 transition-colors shadow-premium text-sm"
              >
                Save Draft
              </button>
            </form>
          </div>
        </div>
      )}

      {/* ==========================================
          EDIT CONTRACT DRAFT MODAL
      ========================================== */}
      {showEditModal && editTarget && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4 backdrop-blur-xs">
          <div className="bg-white rounded-2xl shadow-glass border border-silver-200 max-w-lg w-full p-6 md:p-8 animate-scale-in">
            <div className="flex justify-between items-center mb-6">
              <h3 className="text-xl font-bold text-silver-900">Modify Contract Parameters</h3>
              <button onClick={() => setShowEditModal(false)} className="p-1 rounded-lg hover:bg-silver-100 text-silver-400"><X className="w-5 h-5" /></button>
            </div>

            {formError && <div className="mb-4 p-3 bg-red-50 text-red-700 rounded-lg text-xs font-semibold">{formError}</div>}

            <form onSubmit={handleEditSubmit} className="space-y-4 text-xs">
              <div className="grid grid-cols-2 gap-3 bg-silver-50 p-3 rounded-lg border border-silver-100 font-mono">
                <div><span className="text-silver-400 block">Serial No</span><span className="font-bold text-silver-900">{formData.contract_number}</span></div>
                <div><span className="text-silver-400 block">Carrier Partner</span><span className="font-bold text-silver-900 truncate block">{formData.partner_name}</span></div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-silver-700 mb-1">Contract Status</label>
                  <select value={formData.status} onChange={(e) => setFormData({...formData, status: e.target.value})} className="w-full bg-silver-50 border border-silver-200 rounded-lg p-2">
                    <option>Draft</option>
                    <option>Active</option>
                    <option>Suspended</option>
                    <option>Terminated</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-silver-700 mb-1">Contract Start Date</label>
                  <input type="date" required value={formData.start_date} onChange={(e) => setFormData({...formData, start_date: e.target.value})} className="w-full bg-silver-50 border border-silver-200 rounded-lg p-2 font-mono" />
                </div>
                <div>
                  <label className="block font-bold text-silver-700 mb-1">Contract End Date</label>
                  <input type="date" required value={formData.end_date} onChange={(e) => setFormData({...formData, end_date: e.target.value})} className="w-full bg-silver-50 border border-silver-200 rounded-lg p-2 font-mono" />
                </div>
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
