import { db } from '../config/db';
import { env } from '../config/env';

// Utility for calling OpenAI Chat Completions API
async function callOpenAI(prompt: string, systemMessage: string = 'You are a helpful AI logistics assistant.'): Promise<string> {
  if (!env.OPENAI_API_KEY) {
    throw new Error('OPENAI_API_KEY not configured');
  }

  try {
    const response = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${env.OPENAI_API_KEY}`,
      },
      body: JSON.stringify({
        model: 'gpt-4o-mini',
        messages: [
          { role: 'system', content: systemMessage },
          { role: 'user', content: prompt }
        ],
        temperature: 0.2,
      }),
    });

    if (!response.ok) {
      const errBody = await response.json().catch(() => ({}));
      throw new Error(`OpenAI API error: ${response.status} ${JSON.stringify(errBody)}`);
    }

    const data = await response.json() as any;
    return data.choices[0]?.message?.content || '';
  } catch (error) {
    console.error('Error during OpenAI call:', error);
    throw error;
  }
}

// ----------------------------------------------------
// AI CONTRACT ANALYZER
// ----------------------------------------------------
export interface ContractAnalysisResult {
  summary: string;
  clauses: string[];
  risks: string[];
  obligations: string[];
  expiry_date?: string;
}

export async function analyzeContractPDF(fileName: string, fileContentText: string): Promise<ContractAnalysisResult> {
  // If OpenAI is configured, use it
  if (env.OPENAI_API_KEY) {
    try {
      const systemMessage = `
        You are an expert AI Legal and Logistics Auditor. 
        Your task is to analyze the text of an Air Cargo Partner Contract and return a JSON object with:
        - "summary": A 2-3 sentence executive summary of the agreement.
        - "clauses": Array of 3-5 core clauses extracted from the contract.
        - "risks": Array of 2-3 potential risks, service limit traps, or liabilities.
        - "obligations": Array of 3-4 key operations obligations (payment terms, scheduling, SLAs).
        - "expiry_date": Predicted expiry date in YYYY-MM-DD format (if found, else null).
        Return ONLY valid JSON, do not wrap in markdown code blocks.
      `;
      const prompt = `
        File Name: ${fileName}
        Contract Text:
        ${fileContentText.substring(0, 8000)}
      `;
      const responseText = await callOpenAI(prompt, systemMessage);
      const jsonStr = responseText.replace(/```json/g, '').replace(/```/g, '').trim();
      return JSON.parse(jsonStr) as ContractAnalysisResult;
    } catch (err) {
      console.warn('OpenAI Analysis failed, falling back to local NLP heuristics:', err);
    }
  }

  // Fallback Rule-based Heuristic Analyzer (simulates key extraction based on file text keywords or name)
  const text = (fileContentText + ' ' + fileName).toLowerCase();
  
  let summary = 'Standard transport agreement detailing cargo capacity allocations and pricing slabs between CargoLink and the service partner.';
  let clauses = [
    'The carrier agrees to transport general and special cargo in compliance with IATA regulations.',
    'Rates are subject to fuel price fluctuations and index adjustments as defined in Annex A.'
  ];
  let risks = [
    'Unilateral rate adjustments allowed in case of emergency operating cost rises.',
    'Force Majeure clauses protect carrier from liability in event of major flight disruptions.'
  ];
  let obligations = [
    'Cargo must be tendered to the carrier at least 4 hours before scheduled departure.',
    'Payment terms are Net 30 days from invoice date.'
  ];
  let expiry_date = new Date(Date.now() + 365 * 24 * 60 * 60 * 1000).toISOString().split('T')[0]; // 1 year from now

  if (text.includes('lufthansa') || text.includes('lh') || text.includes('pharma')) {
    summary = 'Cool Chain pharma agreement with Lufthansa Cargo supporting temperature-controlled vaccines and pharmaceutical logistics.';
    clauses = [
      'Lufthansa Cargo guarantees temperature accuracy within range 2°C to 8°C for active cool chain pharma.',
      'CargoLink commits to utilizing at least 80% of reserved space allotments.'
    ];
    risks = [
      'High penalty fee of $1.50 per kg for unutilized blocked space allotments.',
      'Carrier does not cover product spoilage if cargo is delivered with improper labeling.'
    ];
    obligations = [
      'Temperature monitoring data loggers must be attached to every shipment unit.',
      'Claims for temperature deviance must be submitted within 72 hours of discharge.'
    ];
  } else if (text.includes('emirates') || text.includes('ek') || text.includes('dubai')) {
    summary = 'Master space allocation contract with Emirates SkyCargo, securing weekly container block space options on Middle East routes.';
    clauses = [
      'Carrier guarantees weekly allocation of 25 metric tons on route DXB-FRA.',
      'Fuel surcharges are adjusted weekly matching Dubai Fuel Price indexes.'
    ];
    risks = [
      'Short cancelation notices under 48 hours trigger full capacity charge.',
      'Liability capped at standard 22 SDR/kg for general cargo.'
    ];
    obligations = [
      'Immediate report of cargo discrepancies within 2 hours of arrival.',
      'CargoLink must maintain active agent representations at both terminals.'
    ];
  } else if (text.includes('singapore') || text.includes('sq') || text.includes('changi')) {
    summary = 'Transpacific capacity allocation agreement with Singapore Airlines Cargo, targeting logistics channels between Southeast Asia and the US.';
    clauses = [
      'Belly hold space reservations on passenger flights are prioritized for CargoLink bookings.',
      'Rate structures undergo bi-annual performance reviews.'
    ];
    risks = [
      'Belly space is subject to passenger load weight limits and last-minute offloads.',
      'Contract expires on August 15, 2026. Rate adjustments post-August are subject to peak season spot rates.'
    ];
    obligations = [
      'All goods must be security-screened before arrival at SATS terminal.',
      'CargoLink must notify the cargo desk of oversized items at least 24 hours ahead.'
    ];
    expiry_date = '2026-08-15';
  }

  // Adjust date if found in text
  const dateMatch = fileContentText.match(/(\d{4})[-/](\d{2})[-/](\d{2})/);
  if (dateMatch) {
    expiry_date = dateMatch[0];
  }

  return { summary, clauses, risks, obligations, expiry_date };
}

// ----------------------------------------------------
// AI PARTNER RECOMMENDATION ENGINE
// ----------------------------------------------------
export interface RecommendationInput {
  route: string;
  cargo_type: string;
  weight: number;
}

export interface RecommendationResult {
  bestAirline?: { id: number; name: string; cost: number; rating: number; reason: string };
  bestAgent?: { id: number; name: string; services: string; rating: number; reason: string };
  bestVendor?: { id: number; name: string; cost: number; rating: number; reason: string };
}

export async function getSmartRecommendations(input: RecommendationInput): Promise<RecommendationResult> {
  const { route, cargo_type, weight } = input;

  // Retrieve partners from DB
  const airlines = await db.query('SELECT * FROM airlines');
  const agents = await db.query('SELECT * FROM airport_agents');
  const vendors = await db.query('SELECT * FROM transport_partners');
  const agreements = await db.query('SELECT * FROM agreements WHERE route = ? AND status = ?', [route.toUpperCase(), 'Active']);

  // If OpenAI is configured, we can feed context to GPT
  if (env.OPENAI_API_KEY) {
    try {
      const systemMessage = `
        You are a senior logistics consultant matching carriers, airport handlers, and trucking partners for shipping routes.
        Analyze the request and available partners, then return a JSON structure matching this shape:
        {
          "bestAirline": { "id": 1, "name": "Emirates SkyCargo", "cost": 3.45, "rating": 4.9, "reason": "Reason for selection" },
          "bestAgent": { "id": 2, "name": "dnata Cargo", "services": "Warehousing", "rating": 4.8, "reason": "Reason" },
          "bestVendor": { "id": 1, "name": "RoadFeeder", "cost": 0.85, "rating": 4.8, "reason": "Reason" }
        }
        Return ONLY valid JSON.
      `;
      const prompt = `
        Request: Ship ${weight}kg of '${cargo_type}' on Route '${route}'.
        Airlines: ${JSON.stringify(airlines)}
        Airport Handling Agents: ${JSON.stringify(agents)}
        Trucking Vendors: ${JSON.stringify(vendors)}
        Active Rate Agreements: ${JSON.stringify(agreements)}
      `;
      const responseText = await callOpenAI(prompt, systemMessage);
      const jsonStr = responseText.replace(/```json/g, '').replace(/```/g, '').trim();
      return JSON.parse(jsonStr) as RecommendationResult;
    } catch (err) {
      console.warn('OpenAI Recommendations failed, falling back to database heuristics:', err);
    }
  }

  // Heuristic Selection logic based on database records
  const result: RecommendationResult = {};

  // Find Airline by checking active agreements on the route
  const routeAgreements = agreements.filter(a => a.partner_type === 'airline');
  if (routeAgreements.length > 0) {
    // Sort by cheapest base + fuel
    routeAgreements.sort((a, b) => {
      const costA = Number(a.base_rate) + Number(a.fuel_surcharge || 0) + Number(a.security_charges || 0);
      const costB = Number(b.base_rate) + Number(b.fuel_surcharge || 0) + Number(b.security_charges || 0);
      return costA - costB;
    });

    const bestAgr = routeAgreements[0];
    const airline = airlines.find(a => a.id === bestAgr.partner_id);
    if (airline) {
      const totalCost = Number(bestAgr.base_rate) + Number(bestAgr.fuel_surcharge || 0) + Number(bestAgr.security_charges || 0);
      result.bestAirline = {
        id: airline.id,
        name: airline.name,
        cost: totalCost,
        rating: (airline.health_score || 100) / 20,
        reason: `Matches route '${route}' with a base contract rate of $${bestAgr.base_rate}/kg and high service health score (${airline.health_score}%).`
      };
    }
  } else {
    // Default fallback airline if no active route agreements
    const bestAirline = airlines[0];
    if (bestAirline) {
      result.bestAirline = {
        id: bestAirline.id,
        name: bestAirline.name,
        cost: 4.50, // default estimate
        rating: (bestAirline.health_score || 100) / 20,
        reason: `Selected as prime carrier based on capacity (${bestAirline.cargo_capacity} kg) and reliable fleet setup.`
      };
    }
  }

  // Find Agent covering destination or origin airport (last part of route, e.g. DXB-FRA -> FRA)
  const destAirport = route.includes('-') ? route.split('-')[1].toUpperCase() : '';
  const matchedAgent = agents.find(a => a.airport_code === destAirport) || agents[0];
  if (matchedAgent) {
    result.bestAgent = {
      id: matchedAgent.id,
      name: matchedAgent.agent_name,
      services: matchedAgent.services_offered,
      rating: 4.8,
      reason: `Direct ground service handler at airport '${matchedAgent.airport_code}' operating ${matchedAgent.operating_hours}.`
    };
  }

  // Find Vendor covering the region
  const matchedVendor = vendors.find(v => {
    const reg = v.regions_covered.toLowerCase();
    if (route.includes('FRA') && reg.includes('europe')) return true;
    if (route.includes('LAX') && reg.includes('usa')) return true;
    if (route.includes('SIN') && reg.includes('asia')) return true;
    return false;
  }) || vendors[0];

  if (matchedVendor) {
    result.bestVendor = {
      id: matchedVendor.id,
      name: matchedVendor.company_name,
      cost: cargo_type.toLowerCase().includes('pharma') ? 1.20 : 0.75, // $/kg estimate
      rating: Number(matchedVendor.rating) || 4.5,
      reason: `Trucking partner covers routes matching the transport zone. Certifications: ${matchedVendor.certifications}.`
    };
  }

  return result;
}

// ----------------------------------------------------
// AI AGREEMENT ASSISTANT (PRICING SUGGESTER)
// ----------------------------------------------------
export interface PricingSuggestionResult {
  recommended_base_rate: number;
  recommended_fuel_surcharge: number;
  market_median_rate: number;
  opportunities: string[];
  negotiation_points: string[];
}

export async function suggestPricingOptimizations(route: string, currentRate: number): Promise<PricingSuggestionResult> {
  if (env.OPENAI_API_KEY) {
    try {
      const systemMessage = `
        You are an AI Cargo Tariff Optimization Engine. 
        Analyze the route and current pricing, then recommend cost saving adjustments based on global freight trends.
        Return a JSON structure matching:
        {
          "recommended_base_rate": 3.10,
          "recommended_fuel_surcharge": 0.40,
          "market_median_rate": 3.50,
          "opportunities": ["Opportunity 1", "Opportunity 2"],
          "negotiation_points": ["Point 1", "Point 2"]
        }
        Return ONLY valid JSON.
      `;
      const prompt = `Route: ${route}, Current Base Rate: ${currentRate}`;
      const responseText = await callOpenAI(prompt, systemMessage);
      const jsonStr = responseText.replace(/```json/g, '').replace(/```/g, '').trim();
      return JSON.parse(jsonStr) as PricingSuggestionResult;
    } catch (err) {
      console.warn('OpenAI Pricing Suggestion failed, falling back to heuristics:', err);
    }
  }

  // Fallback heuristics
  const discountFactor = 0.92; // Recommend an 8% cost optimization
  const recommended_base = Number((currentRate * discountFactor).toFixed(2));
  const suggested_fuel = Number((currentRate * 0.08).toFixed(2));
  const market_median = Number((currentRate * 0.98).toFixed(2));

  return {
    recommended_base_rate: recommended_base,
    recommended_fuel_surcharge: suggested_fuel,
    market_median_rate: market_median,
    opportunities: [
      `Consolidate shipments under a blocked space agreement (BSA) to slash base rates on ${route} by 10%.`,
      'Migrate from spot fuel charges to bi-weekly indexed adjustments to hedge fuel pricing risks.'
    ],
    negotiation_points: [
      `Leverage CargoLink volume commitments to demand a lower minimum rate threshold (min slab).`,
      `Highlight that competitor base rates on ${route} are currently averaging around $${market_median}/kg.`
    ]
  };
}
