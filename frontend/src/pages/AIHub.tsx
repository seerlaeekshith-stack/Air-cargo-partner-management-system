import React, { useState } from 'react';
import { api } from '../services/api';
import { 
  Sparkles, Globe, HardHat, Truck, ArrowRight, BrainCircuit, RefreshCw, 
  HelpCircle, Scale, AlertTriangle, ShieldCheck, CheckCircle2, ChevronRight
} from 'lucide-react';

export const AIHub: React.FC = () => {
  // Recommendation state
  const [route, setRoute] = useState('DXB-FRA');
  const [cargoType, setCargoType] = useState('General Cargo');
  const [weight, setWeight] = useState(5000);
  
  const [recs, setRecs] = useState<any>(null);
  const [recLoading, setRecLoading] = useState(false);
  const [recError, setRecError] = useState<string | null>(null);

  // pricing assistant state
  const [suggestRoute, setSuggestRoute] = useState('FRA-SIN');
  const [suggestRate, setSuggestRate] = useState(4.50);
  
  const [pricingSuggs, setPricingSuggs] = useState<any>(null);
  const [priceLoading, setPriceLoading] = useState(false);
  const [priceError, setPriceError] = useState<string | null>(null);

  // Run Recommendations
  const handleGetRecommendations = async (e: React.FormEvent) => {
    e.preventDefault();
    setRecLoading(true);
    setRecError(null);
    setRecs(null);
    try {
      const data = await api.ai.recommend({
        route,
        cargo_type: cargoType,
        weight
      });
      setRecs(data);
    } catch (err: any) {
      setRecError(err.message || 'Failed to generate recommendations');
    } finally {
      setRecLoading(false);
    }
  };

  // Run Pricing Optimizer
  const handleGetPricingSuggestions = async (e: React.FormEvent) => {
    e.preventDefault();
    setPriceLoading(true);
    setPriceError(null);
    setPricingSuggs(null);
    try {
      const data = await api.ai.suggestPricing({
        route: suggestRoute,
        currentRate: suggestRate
      });
      setPricingSuggs(data);
    } catch (err: any) {
      setPriceError(err.message || 'Failed to generate pricing recommendations');
    } finally {
      setPriceLoading(false);
    }
  };

  return (
    <div className="space-y-8 animate-fade-in">
      
      {/* Upper header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-extrabold text-silver-950 tracking-tight">AI Decision Hub</h1>
          <p className="text-silver-500 mt-1">Harness advanced logistics heuristics and NLP models to optimize carrier selections and pricing negotiations.</p>
        </div>
      </div>

      <div className="grid lg:grid-cols-12 gap-8 items-start">
        
        {/* RECOMMENDATION ENGINE: LEFT PANEL */}
        <div className="lg:col-span-7 bg-white rounded-2xl border border-silver-200 p-6 shadow-premium space-y-6">
          <div className="flex items-center space-x-2.5">
            <Sparkles className="w-6 h-6 text-aviation-600 animate-pulse" />
            <h2 className="text-xl font-bold text-silver-900">Partner Recommendation Engine</h2>
          </div>

          <p className="text-xs text-silver-500 leading-relaxed">
            Evaluates route parameters, cargo specifics, partner capacity schedules, performance rating audits, and contract slab tariffs to recommend optimal carrier setups.
          </p>

          <form onSubmit={handleGetRecommendations} className="grid sm:grid-cols-3 gap-4 bg-silver-50 p-4 rounded-xl border border-silver-200 text-xs">
            <div>
              <label className="block text-silver-500 font-bold mb-1">Route Corridor</label>
              <input 
                type="text" 
                required 
                value={route}
                onChange={(e) => setRoute(e.target.value.toUpperCase())}
                placeholder="e.g. DXB-FRA" 
                className="w-full bg-white border border-silver-200 rounded-lg p-2 font-mono font-bold"
              />
            </div>
            <div>
              <label className="block text-silver-500 font-bold mb-1">Cargo Type</label>
              <select 
                value={cargoType}
                onChange={(e) => setCargoType(e.target.value)}
                className="w-full bg-white border border-silver-200 rounded-lg p-2 font-semibold"
              >
                <option>General Cargo</option>
                <option>Pharma / Temperature Controlled</option>
                <option>Dangerous Goods</option>
                <option>Valuables</option>
              </select>
            </div>
            <div>
              <label className="block text-silver-500 font-bold mb-1">Total Payload Weight (kg)</label>
              <input 
                type="number" 
                required 
                value={weight}
                onChange={(e) => setWeight(Number(e.target.value))}
                placeholder="5000" 
                className="w-full bg-white border border-silver-200 rounded-lg p-2 font-mono"
              />
            </div>
            <button 
              type="submit"
              disabled={recLoading}
              className="sm:col-span-3 bg-aviation-950 hover:bg-aviation-900 text-white font-bold py-2 rounded-lg text-xs transition-colors flex items-center justify-center space-x-1"
            >
              {recLoading ? <RefreshCw className="w-4 h-4 animate-spin" /> : <span>Execute recommendation models</span>}
            </button>
          </form>

          {recError && <div className="p-4 bg-red-50 text-red-700 rounded-xl text-xs font-semibold">{recError}</div>}

          {/* Results display */}
          {recs && (
            <div className="space-y-4">
              <span className="text-xs font-bold text-silver-500 uppercase tracking-wider block">Recommended Logistics Matrix</span>
              
              <div className="grid sm:grid-cols-3 gap-4">
                
                {/* Best Airline */}
                {recs.bestAirline && (
                  <div className="p-4 border border-silver-200 rounded-xl bg-silver-50/50 space-y-3 relative overflow-hidden">
                    <div className="absolute right-2 top-2 text-silver-200"><Globe className="w-12 h-12" /></div>
                    <span className="text-[10px] font-bold text-aviation-600 block uppercase tracking-wider">Aviation Carrier</span>
                    <div>
                      <h4 className="font-bold text-silver-900 text-sm">{recs.bestAirline.name}</h4>
                      <span className="text-[10px] font-mono text-silver-400">Est. Base Cost: ${recs.bestAirline.cost}/kg</span>
                    </div>
                    <p className="text-[10px] text-silver-600 leading-relaxed font-medium mt-2">{recs.bestAirline.reason}</p>
                    <span className="inline-block text-[9px] font-bold bg-emerald-50 text-emerald-700 px-2 py-0.5 rounded mt-2">Health: ★ {recs.bestAirline.rating.toFixed(1)}</span>
                  </div>
                )}

                {/* Best Agent */}
                {recs.bestAgent && (
                  <div className="p-4 border border-silver-200 rounded-xl bg-silver-50/50 space-y-3 relative overflow-hidden">
                    <div className="absolute right-2 top-2 text-silver-200"><HardHat className="w-12 h-12" /></div>
                    <span className="text-[10px] font-bold text-aviation-600 block uppercase tracking-wider">Airport Handler</span>
                    <div>
                      <h4 className="font-bold text-silver-900 text-sm">{recs.bestAgent.name}</h4>
                      <span className="text-[10px] text-silver-400 truncate block mt-0.5" title={recs.bestAgent.services}>{recs.bestAgent.services}</span>
                    </div>
                    <p className="text-[10px] text-silver-600 leading-relaxed font-medium mt-2">{recs.bestAgent.reason}</p>
                    <span className="inline-block text-[9px] font-bold bg-emerald-50 text-emerald-700 px-2 py-0.5 rounded mt-2">SLA: 98%</span>
                  </div>
                )}

                {/* Best Vendor */}
                {recs.bestVendor && (
                  <div className="p-4 border border-silver-200 rounded-xl bg-silver-50/50 space-y-3 relative overflow-hidden">
                    <div className="absolute right-2 top-2 text-silver-200"><Truck className="w-12 h-12" /></div>
                    <span className="text-[10px] font-bold text-aviation-600 block uppercase tracking-wider">Trucking Feeder</span>
                    <div>
                      <h4 className="font-bold text-silver-900 text-sm">{recs.bestVendor.name}</h4>
                      <span className="text-[10px] font-mono text-silver-400">Est. Cost: ${recs.bestVendor.cost}/kg</span>
                    </div>
                    <p className="text-[10px] text-silver-600 leading-relaxed font-medium mt-2">{recs.bestVendor.reason}</p>
                    <span className="inline-block text-[9px] font-bold bg-emerald-50 text-emerald-700 px-2 py-0.5 rounded mt-2">Rating: ★ {recs.bestVendor.rating.toFixed(1)}</span>
                  </div>
                )}

              </div>
            </div>
          )}

        </div>

        {/* PRICING ASSISTANT: RIGHT PANEL */}
        <div className="lg:col-span-5 bg-white rounded-2xl border border-silver-200 p-6 shadow-premium space-y-6">
          <div className="flex items-center space-x-2.5">
            <BrainCircuit className="w-6 h-6 text-aviation-600" />
            <h2 className="text-xl font-bold text-silver-900">AI Pricing Optimizer</h2>
          </div>

          <p className="text-xs text-silver-500 leading-relaxed">
            Evaluates current contract tariffs against global market index trends to detect cargo cost saving opportunities.
          </p>

          <form onSubmit={handleGetPricingSuggestions} className="space-y-4 bg-silver-50 p-4 rounded-xl border border-silver-200 text-xs">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-silver-500 font-bold mb-1">Route Corridor</label>
                <input 
                  type="text" 
                  required 
                  value={suggestRoute}
                  onChange={(e) => setSuggestRoute(e.target.value.toUpperCase())}
                  placeholder="FRA-SIN" 
                  className="w-full bg-white border border-silver-200 rounded-lg p-2 font-mono font-bold"
                />
              </div>
              <div>
                <label className="block text-silver-500 font-bold mb-1">Current Base ($/kg)</label>
                <input 
                  type="number" 
                  step="0.01" 
                  required 
                  value={suggestRate}
                  onChange={(e) => setSuggestRate(Number(e.target.value))}
                  placeholder="4.50" 
                  className="w-full bg-white border border-silver-200 rounded-lg p-2 font-mono"
                />
              </div>
            </div>
            
            <button 
              type="submit"
              disabled={priceLoading}
              className="w-full bg-aviation-950 hover:bg-aviation-900 text-white font-bold py-2 rounded-lg text-xs"
            >
              {priceLoading ? <RefreshCw className="w-4 h-4 animate-spin" /> : <span>Run Pricing Diagnostics</span>}
            </button>
          </form>

          {priceError && <div className="p-4 bg-red-50 text-red-700 rounded-xl text-xs font-semibold">{priceError}</div>}

          {/* Pricing Suggestion Results */}
          {pricingSuggs && (
            <div className="space-y-5 animate-scale-in text-xs">
              
              <div className="grid grid-cols-3 gap-2 text-center bg-aviation-50 border border-aviation-100 p-3 rounded-xl font-mono">
                <div>
                  <span className="text-[8px] text-silver-400 block font-bold">Current Base</span>
                  <span className="font-bold text-silver-900 text-sm">${suggestRate.toFixed(2)}</span>
                </div>
                <div>
                  <span className="text-[8px] text-silver-400 block font-bold">Market Median</span>
                  <span className="font-bold text-silver-900 text-sm">${pricingSuggs.market_median_rate.toFixed(2)}</span>
                </div>
                <div>
                  <span className="text-[8px] text-emerald-600 block font-bold">Optimized Target</span>
                  <span className="font-bold text-emerald-700 text-sm">${pricingSuggs.recommended_base_rate.toFixed(2)}</span>
                </div>
              </div>

              <div>
                <span className="font-bold text-silver-600 block mb-1">Cost Optimization Opportunities</span>
                <ul className="space-y-1.5 list-disc pl-4 text-silver-700 leading-relaxed font-medium">
                  {pricingSuggs.opportunities?.map((o: string, idx: number) => <li key={idx}>{o}</li>)}
                </ul>
              </div>

              <div>
                <span className="font-bold text-silver-600 block mb-1">Negotiation Leverage Points</span>
                <ul className="space-y-1.5 list-disc pl-4 text-silver-700 leading-relaxed font-medium">
                  {pricingSuggs.negotiation_points?.map((p: string, idx: number) => <li key={idx}>{p}</li>)}
                </ul>
              </div>

            </div>
          )}

        </div>

      </div>

    </div>
  );
};
