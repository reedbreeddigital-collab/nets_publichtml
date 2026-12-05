export interface ClusterMetric {
  label: string
  value: string
}

export interface TransportCluster {
  id: string
  number: string
  shortName: string
  title: string
  subtitle: string
  sectorTag: string
  painHeadline: string
  painSummary: string
  operationalTruth: string
  verticals: {
    title: string
    points: string[]
  }[]
  corridors: string[]
  fleetSpecs: string[]
  governanceHighlights: string[]
  metrics: ClusterMetric[]
  ctaLabel: string
}

export interface OutsourcingRole {
  title: string
  description: string
}

export interface EngagementModel {
  name: string
  cadence: string
  features: Record<string, string | boolean>
}

export interface VettingGate {
  step: string
  title: string
  detail: string
}

export interface CorporateFAQ {
  question: string
  answer: string
}

export const ENTERPRISE_METRICS: ClusterMetric[] = [
  { value: '99.2%', label: 'On-Time Arrival SLA across 1,800+ monthly runs' },
  { value: '0.00', label: 'Lost Time Incidents (LTI) across 3.4M+ safe km' },
  { value: '100%', label: 'Directly owned fleet — zero brokered vehicles' },
  { value: '24/7', label: 'Central NOC with live satellite IVMS telematics' },
]

export const ENTERPRISE_CLIENTS: string[] = [
  'IHS Towers',
  'Dulux',
  'Nigerian Bottling Company',
  'Lafarge Cement',
  'CAP plc',
  '7Up Bottling Company',
  'GAIC Systems',
  'TeKnowledge',
]

export const COVERAGE_CITIES: string[] = [
  'Lagos',
  'Ogun',
  'Port Harcourt',
  'Warri',
  'Abuja',
  'Benin',
]

export const TRANSPORT_CLUSTERS: TransportCluster[] = [
  {
    id: 'industrial',
    number: '01',
    shortName: 'Industrial & Manufacturing',
    title: 'Dedicated Workforce Mobility for Continuous Industrial Manufacturing',
    subtitle:
      'Shift-synchronized industrial workforce transit networks for manufacturing plants where a 30-minute line delay is an unrecoverable balance-sheet disaster.',
    sectorTag: 'FMCG · Beverage · Pharma · Packaging',
    painHeadline: 'The Allowance Fallacy: Why Cash Subsidies Idle Your Production Lines',
    painSummary:
      'Distributing N35,000–N50,000 monthly cash transport allowances outsources your factory operating timeline to volatile commercial buses. Operators queue in pre-dawn rain at 4:30 AM and arrive exhausted and 40 minutes late while automated lines idle cold.',
    operationalTruth:
      'Staff transportation is not an HR convenience—it is an essential upstream production input, as critical as uninterrupted power, boiler steam, or packaging materials.',
    verticals: [
      {
        title: 'High-Capacity Shift Bussing',
        points: [
          'Morning (6:00 AM), Afternoon (2:00 PM), and Night (10:00 PM) continuous shift synchronization.',
          'Guaranteed 5:45 AM turnstile docking allowing structured 5-minute verbal shift handovers.',
          'Biometric/RFID passenger scanning at residential pickup nodes with pre-arrival plant manifests at 5:30 AM.',
        ],
      },
      {
        title: 'Industrial Plant Fleet Rental',
        points: [
          'Long-term lease of dedicated plant administrative pool vehicles (Toyota HiAce 18-seater & Coaster 30–33 seater).',
          'Production supervisor utility transport and emergency technical team mobility.',
          'Consolidated monthly B2B billing inclusive of maintenance, certified drivers, and fuel indexing.',
        ],
      },
    ],
    corridors: [
      'Sango-Ota → Agbara Industrial Estate',
      'Ikorodu → Sagamu Interchange',
      'Oshodi → Ikeja Industrial',
    ],
    fleetSpecs: [
      'Toyota Coaster (30–33 seater)',
      'Toyota HiAce (18 seater)',
      'High-capacity SUVs',
      '80 km/h speed governors & OEM logs',
    ],
    governanceHighlights: [
      '4:30 AM pre-dawn driver wake-up & depot breathalyzer checks',
      'Active IVMS logging speed, harsh braking, and route compliance every 3 seconds',
      'Dynamic rerouting around Sagamu, Sango, or Lagos-Ibadan chokepoints',
      '30-minute corridor hot-standby replacement SLA',
    ],
    metrics: [
      { value: '99.2%', label: 'On-Time Gate Arrival SLA' },
      { value: '5:45 AM', label: 'Guaranteed Turnstile Docking' },
      { value: '30 min', label: 'Hot-Standby Replacement SLA' },
    ],
    ctaLabel: 'Book Industrial Fleet & NOC Audit',
  },
  {
    id: 'energy',
    number: '02',
    shortName: 'Upstream Energy & HSE',
    title: 'Audited High-HSE Personnel Transport & 4x4 Fleet Rental for Upstream Energy',
    subtitle:
      'IOGP, NUPRC, and NIPEX JQS-compliant crew mobilization and 4x4 field operations for supermajors, marginal field operators, and Tier-1 EPC contractors.',
    sectorTag: 'Oil & Gas · Marine Bases · EPC Contractors',
    painHeadline: 'The Spot-Hire Hazard: Why Subcontractor Buses Trigger Project Shut-Ins',
    painSummary:
      'Saving N150,000 on an unvetted roadside bus lacking IVMS, 3-point seatbelts, or a Journey Management Plan leads to >40% gate turn-backs at Onne or Trans-Amadi—leaving offshore rigs and barges idling at $50,000–$85,000/day.',
    operationalTruth:
      'In upstream energy, transport is not a simple charter; it is a high-risk safety barrier that protects contractual pre-qualification and operational cash flow.',
    verticals: [
      {
        title: 'High-HSE Crew Mobilization',
        points: [
          'Synchronized base-to-marine-terminal personnel transfers integrated with offshore vessel departure windows.',
          'Pre-cleared digital passenger manifests and 32-point pre-trip gate pass certifications.',
          '100% first-pass clearance at supermajor terminal and supply base security gates.',
        ],
      },
      {
        title: 'High-HSE 4x4 Field Operations Rental',
        points: [
          'Dedicated long-term lease of Toyota Hilux 4x4 double cabins fitted with internal rollover protection cages, dual spare wheels, and spark arrestors.',
          'Level-3 Defensive Driving chauffeurs with offshore medical fitness clearance and anti-ambush training.',
          '25-minute emergency replacement SLA from hot-standby hubs across Trans-Amadi, Onne Port, and Lekki.',
        ],
      },
    ],
    corridors: [
      'Port Harcourt (Trans-Amadi) → Onne Port',
      'Warri → Escravos Base & Bonny Island Logistics',
      'Lekki → Free Trade Zone (FTZ) Terminals',
    ],
    fleetSpecs: [
      'Toyota Hilux 4x4 (IOGP spec + rollover cage)',
      'Heavy-duty Toyota Coaster & HiAce crew shuttles',
      'Master battery switches & 9kg dry-chemical extinguishers',
      'Tire tread depth >3.5mm & 5,000-km OEM servicing',
    ],
    governanceHighlights: [
      'Pre-qualified on NIPEX Joint Qualification System (JQS)',
      'Automated Digital Journey Management Plan (JMP) with night ignition lockout',
      'Audible cabin speed alerts at 80 km/h (highway) and 60 km/h (field access)',
      'Silent panic button linked 24/7 to NETS security desk & armed QRTs',
    ],
    metrics: [
      { value: '0.00', label: 'LTI Over 36 Consecutive Months' },
      { value: '100%', label: 'Supermajor Gate First-Pass Clearance' },
      { value: '25 min', label: 'Emergency Replacement SLA' },
    ],
    ctaLabel: 'Schedule Upstream HSE Fleet Audit',
  },
  {
    id: 'commuter',
    number: '03',
    shortName: 'Executive Commuter Shuttles',
    title: 'Executive Commuter Shuttles & Corporate Talent Retention Fleets',
    subtitle:
      'Express Mainland-to-Island executive shuttles and inter-branch corporate pools that protect white-collar productivity and cut commute-driven attrition.',
    sectorTag: 'Banking · Fintech · Consulting · Telecoms',
    painHeadline: 'The 3.5-Hour Daily Grind: The Silent Killer of White-Collar Output',
    painSummary:
      'Fuel subsidy removal and surge pricing consume up to 35% of employee net take-home pay, while 3.5 hours of Third Mainland Bridge traffic leaves top finance and tech talent mentally depleted by 9:00 AM.',
    operationalTruth:
      'Ergonomic chairs and office coffee cannot fix an employee who burned 50% of their cognitive bandwidth before reaching the lobby. The workday begins at the front door.',
    verticals: [
      {
        title: 'Executive Commuter Express Corridors',
        points: [
          'Direct express lines connecting Mainland residential hubs to Island commercial towers.',
          'Corporate portal seat reservations ensuring 100% capacity predictability for staff.',
          'Real-time arrival pings transmitted directly to corporate HR punctuality dashboards.',
        ],
      },
      {
        title: 'Inter-Branch Corporate Fleet Leasing',
        points: [
          'Dedicated executive pool vehicles for inter-branch audits, corporate banking meetings, and leadership mobility.',
          'Eliminates uncontrolled ride-hailing expense claims and fragmented petty cash reimbursements.',
          'Fixed, predictable monthly corporate subscription with itemized digital trip logs.',
        ],
      },
    ],
    corridors: [
      'Magodo / Ikeja GRA → Victoria Island & Ikoyi',
      'Surulere / Gbagada → Marina & Eko Atlantic',
      'Festac → Victoria Island & Lekki Phase 1',
    ],
    fleetSpecs: [
      'Acoustic-dampened Toyota Coasters & VIP HiAce',
      'Daily white-glove interior vacuuming & antibacterial misting',
      'Uniformed NDA-bound executive chauffeurs',
      '20-minute standby replacement at Ikeja, Gbagada & VI',
    ],
    governanceHighlights: [
      'Live NOC velocity monitoring on Third Mainland, Eko, Carter & Lekki-Epe bridges',
      'Dynamic arterial bypass deployment when primary bridge bottlenecks occur',
      '99.4% morning desk arrival rate before 8:00 AM',
      '42% reduction in staff commute-related turnover',
    ],
    metrics: [
      { value: '99.4%', label: 'Before-8:00 AM Arrival Rate' },
      { value: '42%', label: 'Reduction in Commute Turnover' },
      { value: '20 min', label: 'Bridge-Access Standby Guarantee' },
    ],
    ctaLabel: 'Request Commuter Corridor Proposal',
  },
  {
    id: 'night-retail',
    number: '04',
    shortName: 'Safe Night Dispersal & Retail',
    title: 'Safe Night Dispersal Shuttles & Retail Workforce Fleet Solutions',
    subtitle:
      'Geofenced closing-shift doorstep drops and sequential multi-store loops for supermarkets, hypermarkets, QSR chains, and 24/7 BPO centers.',
    sectorTag: 'Retail Chains · Supermarkets · QSR · 24/7 BPO',
    painHeadline: 'The Anatomy of Closing-Shift Terror: Why Retail Workers Resign',
    painSummary:
      'When shutters lock past 10:00 PM, safe public transit has dried up. Ejecting female cashiers and kitchen crews onto dark streets causes 65% staff turnover within 90 days, empty Saturday morning tills, and millions in shrinkage.',
    operationalTruth:
      'Customer-facing retail brands cannot deliver world-class service when frontline staff live in fear of their closing shift. Safe stores start with safe dispersal.',
    verticals: [
      {
        title: 'Safe Night Dispersal Networks',
        points: [
          'Doorstep and secure residential estate-gate drop-offs for closing cashiers, floor staff, and store managers.',
          'Headlight Escort Protocol: Chauffeurs keep high-beam headlights trained on the gate until staff physically enter.',
          'Store security releases staff directly from locked concourses into illuminated, geofenced shuttle cabins.',
        ],
      },
      {
        title: 'Sequential Multi-Store Corridor Loops',
        points: [
          'Retailers do not need a dedicated bus per store—NETS groups 3 to 5 stores along one arterial corridor into synchronized loops.',
          'Cost per staff drop plummets by 65% compared to uncoordinated ride-hailing stipends.',
          'Electronic Proof of Dispersal (ePOD) logs exact boarding times and individual drop-off coordinates for Loss Prevention.',
        ],
      },
    ],
    corridors: [
      'Lekki-Epe Corridor (Lekki Phase 1 → Jakande → Chevron → Sangotedo)',
      'Ikeja / Mainland Retail & Mall Loops',
      'Central Abuja & Port Harcourt Retail Corridors',
    ],
    fleetSpecs: [
      'Toyota HiAce Hummer (14–16 seater) & Coaster shuttles',
      'Dual CCTV dashcams & high-intensity cabin lighting',
      'Central panic buttons linked to rapid-response patrol units',
      '8:00 PM pre-dispatch battery, alternator & brake checks',
    ],
    governanceHighlights: [
      'Zero-tolerance pre-shift breathalyzer & substance screening before every night shift',
      'Gender-sensitive duty-of-care & anti-harassment training for Night Captains',
      '20-minute hot-standby replacement staged in Ikeja, Lekki & Central Abuja',
      'Enables extended store trading hours (+14% average late-evening sales lift)',
    ],
    metrics: [
      { value: '185,000+', label: 'Safe Night Doorstep Drops' },
      { value: '62%', label: 'Average Frontline Turnover Reduction' },
      { value: '65%', label: 'Lower Cost Per Drop via Store Loops' },
    ],
    ctaLabel: 'Plan Multi-Store Night Dispersal',
  },
  {
    id: 'vip-protocol',
    number: '05',
    shortName: 'VIP, Airside & Armoured',
    title: 'Executive VIP Fleet, FAAN Airside Protocol & Armoured Mobility',
    subtitle:
      'Aircraft-door tarmac meet-and-greet, expedited VIP immigration, mirror-finish executive SUVs, and B6/B7 ballistic armoured convoys for boards and diplomatic missions.',
    sectorTag: 'C-Suite · Private Equity · Embassies · NGX Boards',
    painHeadline: 'The Dangerous Gamble of Informal Car Rental Brokers',
    painSummary:
      'Your $50M joint venture is not lost in the boardroom—it is lost on Airport Road when a WhatsApp-brokered car overheats or gets impounded in front of an international investor.',
    operationalTruth:
      'Executive protocol is not about renting a car; it is an operational shield that safeguards your institution’s strategic stature and deal execution.',
    verticals: [
      {
        title: 'Executive Airport Tarmac & Terminal Protocol',
        points: [
          'Aircraft door meet-and-greet by FAAN-cleared protocol liaisons.',
          'Expedited VIP lounge immigration clearance and priority baggage handling at MMIA (Lagos) and Abuja airports.',
          'Global flight transponder synchronization: vehicles staged 30 minutes prior to touchdown regardless of schedule shifts.',
        ],
      },
      {
        title: 'Executive Fleet Rental & Armoured Convoys',
        points: [
          'Long-term lease of mirror-finish Land Cruiser Prado TXL, Lexus LX600, and VIP HiAce Grand Cabins.',
          'Certified B6/B7 Ballistic Armoured Convoys with tactical mobile escorts for sensitive site inspections.',
          'Dedicated shadow standby SUVs following in corridor radius for board summits and diplomatic convoys.',
        ],
      },
    ],
    corridors: [
      'MMIA (Lagos) ↔ Ikoyi / Victoria Island (<45 min corridor SLA)',
      'Abuja Airport ↔ Maitama / Diplomatic Zone (<45 min SLA)',
      'Nationwide Executive & Project Site Escorts',
    ],
    fleetSpecs: [
      'Toyota Land Cruiser Prado TXL & Lexus LX600',
      'VIP HiAce Grand Cabins (leather captain chairs, chilled water, encrypted Wi-Fi)',
      'Certified B6/B7 Ballistic Armoured SUVs',
      '35-point pre-trip digital certification & multi-stage detailing',
    ],
    governanceHighlights: [
      'Suited protocol chauffeurs (dark blazers, French-cuff shirts, white driving gloves)',
      'Legally binding NDAs protecting all cabin conversations and financial calls',
      'Verified FAAN airside security identification badges',
      '100% directly owned iron — zero sub-leased or brokered vehicles',
    ],
    metrics: [
      { value: '1,200+', label: 'Successful Airside Tarmac Pickups' },
      { value: '<45 min', label: 'Pre-Cleared Airport-to-CBD Transit' },
      { value: '0', label: 'Security Glitches or Delays' },
    ],
    ctaLabel: 'Book Executive Protocol & Fleet Audit',
  },
]

export const OUTSOURCING_ROLES: OutsourcingRole[] = [
  {
    title: 'Executive Chauffeur',
    description: 'For MDs, country heads, and board members. Trained in diplomatic protocol, discretion, and protective driving.',
  },
  {
    title: 'Pool Driver',
    description: 'For departmental errands, client visits, and daily corporate administrative operations.',
  },
  {
    title: 'Staff Bus Captain',
    description: 'For scheduled staff shuttles with strict punctuality, passenger care, and manifest discipline.',
  },
  {
    title: 'Field & Project Driver',
    description: 'For site, inter-city, and project movements operating under structured journey management plans.',
  },
  {
    title: 'Relief Driver',
    description: 'Pre-vetted standby cover for planned leave, sickness, and operational surges so vehicles never sit idle.',
  },
  {
    title: 'Driver Supervisor',
    description: 'On-site lead managing daily rosters, pre-trip checks, coaching, and serving as your single point of contact.',
  },
]

export const ENGAGEMENT_MODELS: EngagementModel[] = [
  {
    name: 'Relief & Surge',
    cadence: 'Days or weeks',
    features: {
      'Vetted, screened driver': true,
      'Signed NDA': true,
      'Relief cover': false,
      'Refresher training': false,
      'On-site supervisor': false,
      'Telematics monitoring': 'Optional',
      'Monthly performance report': false,
      'Safety reporting support': false,
    },
  },
  {
    name: 'Managed Drivers',
    cadence: 'Annual, per seat',
    features: {
      'Vetted, screened driver': true,
      'Signed NDA': true,
      'Relief cover': true,
      'Refresher training': true,
      'On-site supervisor': 'Optional',
      'Telematics monitoring': 'Optional',
      'Monthly performance report': true,
      'Safety reporting support': 'Optional',
    },
  },
  {
    name: 'Managed Fleet Team',
    cadence: 'Drivers + supervisor',
    features: {
      'Vetted, screened driver': true,
      'Signed NDA': true,
      'Relief cover': true,
      'Refresher training': true,
      'On-site supervisor': true,
      'Telematics monitoring': true,
      'Monthly performance report': true,
      'Safety reporting support': true,
    },
  },
]

export const VETTING_GATES: VettingGate[] = [
  { step: '01', title: 'Application Screen', detail: 'Identity, verified experience, and residential address check.' },
  { step: '02', title: 'Licence Verification', detail: 'Driver licence class and statutory validity confirmed.' },
  { step: '03', title: 'Background Clearance', detail: 'Criminal record screening and guarantor/employer references.' },
  { step: '04', title: 'Medical & Toxicology', detail: 'Physical fitness, eyesight, and 10-panel drug/alcohol screen.' },
  { step: '05', title: 'Road Assessment', detail: 'Practical driving evaluation and Level-3 defensive driving check.' },
  { step: '06', title: 'Etiquette & NDA', detail: 'Corporate conduct training and legally binding NDA execution.' },
  { step: '07', title: 'Client Match', detail: 'You interview and approve every driver before deployment.' },
]

export const RESPONSIBILITY_SPLIT = [
  {
    owner: 'NETS Handles',
    accent: 'var(--color-nets-navy)',
    items: [
      'Recruitment and 7-gate vetting',
      'Driver employment, payroll, Pension, NSITF & ITF',
      'Yearly & 6-monthly refresher training',
      'Medical & bi-monthly toxicology scheduling',
      'Supervision, scorecards, and discipline',
      'Planned and same-day relief cover',
    ],
  },
  {
    owner: 'Shared Governance',
    accent: 'var(--color-nets-navy-dark)',
    items: [
      'Duty rosters and journey plans',
      'Incident investigation & root-cause review',
      'Telematics scorecard reviews',
      'Monthly KPI performance meetings',
      'Quarterly FRSC safety reporting inputs',
      'Site-specific access & security rules',
    ],
  },
  {
    owner: 'You Keep',
    accent: 'var(--color-nets-red)',
    items: [
      'Full vehicle ownership and titles',
      'Vehicle insurance & roadworthiness',
      'Preventative & corrective maintenance',
      'Fuel and highway tolls',
      'Corporate RTSSS fleet registration',
      'Day-to-day operational tasking',
    ],
  },
]

export const TRANSITION_PHASES = [
  { weeks: 'Weeks 1–2', phase: 'Assess', detail: 'Fleet, shifts, routes, compliance risks, and current drivers reviewed.' },
  { weeks: 'Weeks 3–4', phase: 'Design', detail: 'Driver roles, duty rosters, KPIs, per-seat rates, and contract agreed.' },
  { weeks: 'Weeks 5–6', phase: 'Staff', detail: 'Drivers vetted, trained, screened, and approved by your team.' },
  { weeks: 'Weeks 7–8', phase: 'Pilot', detail: 'One site or department goes live with full scorecard monitoring.' },
  { weeks: 'Week 9+', phase: 'Scale', detail: 'Remaining seats roll out with consolidated monthly KPI reviews.' },
]

export const CORPORATE_FAQS: CorporateFAQ[] = [
  {
    question: 'Can we inspect your vehicles and 24/7 NOC before signing a contract?',
    answer:
      'Yes. We never ask corporate buyers to rely on brochures. Your Plant Director, HSE Team, Procurement Lead, or Executive Assistant can physically inspect our fleet at our depot, review Toyota OEM maintenance logs, verify FRSC/NIPEX dossiers, and tour our 24/7 Network Operations Center before signing.',
  },
  {
    question: 'In Driver Outsourcing, can we interview and approve drivers before deployment?',
    answer:
      'Yes. Gate 7 of our vetting pipeline is Client Match—you meet and approve every driver before they touch your keys, and you can request a replacement at any time under the service agreement.',
  },
  {
    question: 'Who owns and insures the vehicles under Driver Outsourcing?',
    answer:
      'You retain full ownership, insurance, and maintenance of your vehicles unless you opt for one of our 5 Owned-Fleet Transport Clusters. Under Driver Outsourcing, NETS employs, pays, vets, trains, supervises, and insures the driver side.',
  },
  {
    question: 'Does outsourcing drivers remove our FRSC RTSSS fleet obligations?',
    answer:
      'No—under Nigerian FRSC Road Transport Safety Standardisation Scheme (RTSSS) rules for fleets of 5+ vehicles, your company retains operator-level registration duties. NETS carries the driver-side compliance load (licences, duty-hour caps, medicals, toxicology, and quarterly safety logs) and supplies audit-ready records.',
  },
  {
    question: 'What happens to our existing in-house drivers if we outsource?',
    answer:
      'We offer three compliant paths: (A) Move across to NETS—willing drivers who pass our 7-gate vetting transfer employment with Section 10 Labour Act consent; (B) Run side by side—your drivers stay on your payroll while NETS fills new seats and relief; or (C) Fresh team—NETS staffs all seats cleanly.',
  },
  {
    question: 'How are billing, taxes, and credit terms structured?',
    answer:
      'Every corporate engagement—whether an owned-fleet cluster or driver outsourcing—is billed via a single consolidated monthly B2B invoice per cost centre, complete with formal VAT and WHT documentation on structured 30-day corporate credit terms.',
  },
]
