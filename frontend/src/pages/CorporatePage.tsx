import { useState } from 'react'
import { Link } from 'react-router-dom'
import {
  ShieldCheck,
  Check,
  Minus,
  ChevronDown,
  ChevronUp,
  ArrowRight,
  Building2,
  Users,
  Clock,
  FileCheck2,
  MapPin,
  Phone,
  Mail,
  CheckCircle2,
  AlertTriangle,
} from 'lucide-react'
import {
  ENTERPRISE_METRICS,
  ENTERPRISE_CLIENTS,
  COVERAGE_CITIES,
  TRANSPORT_CLUSTERS,
  OUTSOURCING_ROLES,
  ENGAGEMENT_MODELS,
  VETTING_GATES,
  RESPONSIBILITY_SPLIT,
  TRANSITION_PHASES,
  CORPORATE_FAQS,
} from '@/data/corporate'
import { crmService } from '@/services/crmService'
import { emailService } from '@/services/emailService'

type AssessmentMode = 'cluster' | 'outsourcing'

export function CorporatePage() {
  const [activeClusterId, setActiveClusterId] = useState<string>(TRANSPORT_CLUSTERS[0].id)
  const [openFaqIndex, setOpenFaqIndex] = useState<number | null>(0)

  // Intake Form State
  const [assessmentMode, setAssessmentMode] = useState<AssessmentMode>('cluster')
  const [selectedCluster, setSelectedCluster] = useState<string>(TRANSPORT_CLUSTERS[0].shortName)
  const [organisation, setOrganisation] = useState('')
  const [contactLead, setContactLead] = useState('')
  const [email, setEmail] = useState('')
  const [phone, setPhone] = useState('')
  const [locations, setLocations] = useState<string[]>(['Lagos'])
  const [fleetOrHeadcount, setFleetOrHeadcount] = useState('')
  const [shiftPattern, setShiftPattern] = useState('')
  const [rolesNeeded, setRolesNeeded] = useState<string[]>([])
  const [engagementModel, setEngagementModel] = useState('Managed Drivers (Annual, per seat)')
  const [notes, setNotes] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [submittedRef, setSubmittedRef] = useState<string | null>(null)
  const [formError, setFormError] = useState<string | null>(null)

  const activeCluster =
    TRANSPORT_CLUSTERS.find((c) => c.id === activeClusterId) || TRANSPORT_CLUSTERS[0]

  const scrollToSection = (id: string) => {
    const el = document.getElementById(id)
    if (el) {
      const top = el.getBoundingClientRect().top + window.pageYOffset - 80
      window.scrollTo({ top: Math.max(0, top), behavior: 'smooth' })
    }
  }

  const handleBookClusterAudit = (clusterName: string) => {
    setAssessmentMode('cluster')
    setSelectedCluster(clusterName)
    scrollToSection('assessment')
  }

  const handleRequestDriverAssessment = () => {
    setAssessmentMode('outsourcing')
    scrollToSection('assessment')
  }

  const toggleLocation = (city: string) => {
    setLocations((prev) =>
      prev.includes(city) ? prev.filter((c) => c !== city) : [...prev, city]
    )
  }

  const toggleRole = (role: string) => {
    setRolesNeeded((prev) =>
      prev.includes(role) ? prev.filter((r) => r !== role) : [...prev, role]
    )
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setFormError(null)

    if (!organisation.trim() || !contactLead.trim() || !email.trim() || !phone.trim()) {
      setFormError('Please complete Organisation, Contact Lead, Corporate Email, and Phone.')
      return
    }

    setSubmitting(true)
    const ref = `NETS-CORP-${Date.now().toString().slice(-6)}`
    const serviceLabel =
      assessmentMode === 'cluster'
        ? `Corporate Cluster Audit — ${selectedCluster}`
        : `Driver Outsourcing Assessment — ${engagementModel}`

    const payload = {
      leadMetadata: {
        quoteReferenceNumber: ref,
        source: 'corporate_portal',
        submittedAt: new Date().toISOString(),
      },
      customerInformation: {
        name: `${contactLead.trim()} (${organisation.trim()})`,
        email: email.trim(),
        phone: phone.trim(),
        company: organisation.trim(),
        heardAboutUs: 'Corporate Web Portal (/corporate)',
      },
      journeyInformation: {
        journeyType: serviceLabel,
        tripType: assessmentMode === 'cluster' ? 'Managed Fleet Cluster' : 'Driver Outsourcing',
        pickup: { address: locations.join(', ') || 'Nigeria' },
        destination: { address: shiftPattern.trim() || 'Corporate Operations' },
        passengerCount: fleetOrHeadcount.trim() || 'Enterprise Scope',
        specialRequirements: [
          assessmentMode === 'outsourcing' && rolesNeeded.length > 0
            ? `Roles: ${rolesNeeded.join(', ')}`
            : null,
          notes.trim() ? `Notes: ${notes.trim()}` : null,
        ]
          .filter(Boolean)
          .join(' | '),
      },
      estimatedInvestment: {
        vehicleName: serviceLabel,
        total: 0,
      },
    }

    try {
      await crmService.submitLead(payload)
      emailService.sendInternalNotification(payload).catch(() => {})
      setSubmittedRef(ref)
    } catch {
      setFormError(
        'We could not reach the portal server right now. Please email corporate@neweratransports.com directly.'
      )
    } finally {
      setSubmitting(false)
    }
  }

  const modelFeatureKeys = Object.keys(ENGAGEMENT_MODELS[0].features)

  return (
    <div style={{ background: 'var(--color-nets-white)', color: 'var(--color-nets-text)' }}>
      {/* ════════════════════════════════════════════════════════════════════
          1. HERO SECTION
          ════════════════════════════════════════════════════════════════════ */}
      <section
        style={{
          background:
            'linear-gradient(135deg, var(--color-nets-navy-dark) 0%, var(--color-nets-navy) 100%)',
          color: '#FFFFFF',
          paddingTop: '8.5rem',
          paddingBottom: '5rem',
          position: 'relative',
          overflow: 'hidden',
        }}
      >
        <div className="container-nets">
          <div style={{ maxWidth: '880px' }}>
            <div className="overline-dark" style={{ marginBottom: '1.25rem' }}>
              NETS Corporate Mobility Portal · 2026
            </div>
            <h1
              className="text-d2"
              style={{
                color: '#FFFFFF',
                fontWeight: 600,
                letterSpacing: '-0.03em',
                marginBottom: '1.5rem',
              }}
            >
              Enterprise Fleet Clusters &amp; Professional Driver Outsourcing
            </h1>
            <p
              className="text-body-xl"
              style={{
                color: 'rgba(255, 255, 255, 0.82)',
                maxWidth: '720px',
                marginBottom: '2.5rem',
              }}
            >
              From shift-synchronized factory transit and IOGP-compliant energy fleets to FAAN
              airside protocol and vetted, NDA-bound chauffeurs for your own company vehicles—one
              accountable partner, one consolidated monthly invoice.
            </p>

            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '1rem' }}>
              <button
                onClick={() => {
                  setAssessmentMode('cluster')
                  scrollToSection('assessment')
                }}
                className="btn btn-red"
              >
                Book a Fleet &amp; NOC Audit
                <ArrowRight size={16} />
              </button>
              <button
                onClick={handleRequestDriverAssessment}
                className="btn"
                style={{
                  background: 'rgba(255,255,255,0.1)',
                  color: '#FFFFFF',
                  borderColor: 'rgba(255,255,255,0.28)',
                }}
              >
                Request Driver Assessment
              </button>
            </div>
          </div>

          {/* 4-Metric KPI Strip */}
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
              gap: '1.5rem',
              marginTop: '4rem',
              paddingTop: '2.5rem',
              borderTop: '1px solid rgba(255,255,255,0.14)',
            }}
          >
            {ENTERPRISE_METRICS.map((m) => (
              <div key={m.label}>
                <div
                  style={{
                    fontSize: 'clamp(2rem, 3.5vw, 2.75rem)',
                    fontWeight: 700,
                    lineHeight: 1.05,
                    letterSpacing: '-0.02em',
                    color: '#FFFFFF',
                    marginBottom: '0.4rem',
                  }}
                >
                  {m.value}
                </div>
                <div style={{ fontSize: '0.8125rem', color: 'rgba(255,255,255,0.72)' }}>
                  {m.label}
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ════════════════════════════════════════════════════════════════════
          2. CLIENT TRUST BAR & COVERAGE
          ════════════════════════════════════════════════════════════════════ */}
      <section
        style={{
          background: 'var(--color-nets-light)',
          borderBottom: '1px solid var(--color-nets-border)',
          paddingTop: '2rem',
          paddingBottom: '2rem',
        }}
      >
        <div className="container-nets">
          <div
            style={{
              display: 'flex',
              flexWrap: 'wrap',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '1.25rem',
            }}
          >
            <span
              style={{
                fontSize: '0.75rem',
                fontWeight: 700,
                letterSpacing: '0.14em',
                textTransform: 'uppercase',
                color: 'var(--color-nets-text-2)',
              }}
            >
              Trusted by Institutional Leaders
            </span>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '1.5rem', alignItems: 'center' }}>
              {ENTERPRISE_CLIENTS.map((client) => (
                <span
                  key={client}
                  style={{
                    fontSize: '0.875rem',
                    fontWeight: 700,
                    color: 'var(--color-nets-navy-dark)',
                    opacity: 0.85,
                  }}
                >
                  {client}
                </span>
              ))}
            </div>
          </div>
          <div
            style={{
              marginTop: '1.25rem',
              paddingTop: '1rem',
              borderTop: '1px solid var(--color-nets-border)',
              display: 'flex',
              flexWrap: 'wrap',
              alignItems: 'center',
              gap: '0.75rem',
              fontSize: '0.8125rem',
              color: 'var(--color-nets-text-2)',
            }}
          >
            <MapPin size={15} color="var(--color-nets-red)" />
            <strong style={{ color: 'var(--color-nets-text)' }}>Active Coverage:</strong>
            {COVERAGE_CITIES.map((city, idx) => (
              <span key={city}>
                {idx > 0 ? ' · ' : ''}
                {city}
              </span>
            ))}
          </div>
        </div>
      </section>

      {/* ════════════════════════════════════════════════════════════════════
          3. DUAL-TRACK SELF-SELECTOR
          ════════════════════════════════════════════════════════════════════ */}
      <section style={{ paddingTop: '4.5rem', paddingBottom: '2.5rem' }}>
        <div className="container-nets">
          <div style={{ marginBottom: '2.5rem', maxWidth: '720px' }}>
            <div className="overline" style={{ marginBottom: '0.75rem' }}>
              Two Engagement Tracks
            </div>
            <h2 className="text-d3 fw-600" style={{ color: 'var(--color-nets-navy-dark)' }}>
              Choose the Operating Model That Fits Your Fleet
            </h2>
          </div>

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))',
              gap: '1.5rem',
            }}
          >
            {/* Track A */}
            <div
              style={{
                border: '1px solid var(--color-nets-border)',
                borderTop: '4px solid var(--color-nets-navy)',
                borderRadius: 'var(--radius-sm)',
                padding: '2rem',
                background: '#FFFFFF',
                boxShadow: 'var(--shadow-card)',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
                gap: '1.5rem',
              }}
            >
              <div>
                <div
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '0.5rem',
                    fontSize: '0.75rem',
                    fontWeight: 700,
                    letterSpacing: '0.1em',
                    textTransform: 'uppercase',
                    color: 'var(--color-nets-navy)',
                    marginBottom: '0.75rem',
                  }}
                >
                  <Building2 size={16} /> Track A · NETS-Owned Fleet
                </div>
                <h3 style={{ fontSize: '1.375rem', fontWeight: 700, marginBottom: '0.75rem' }}>
                  5 Industry Transport Clusters
                </h3>
                <p className="text-body-sm" style={{ color: 'var(--color-nets-text-2)' }}>
                  We deploy our own Toyota Coasters, HiAce shuttles, IOGP Hilux 4x4s, executive
                  SUVs, and B6/B7 armoured convoys—complete with certified chauffeurs, 24/7 NOC
                  telematics, OEM maintenance, and 20–30 minute hot-standby replacement SLAs.
                </p>
              </div>
              <button
                onClick={() => scrollToSection('clusters')}
                className="btn"
                style={{
                  background: 'var(--color-nets-navy)',
                  color: '#FFFFFF',
                  alignSelf: 'flex-start',
                }}
              >
                Explore the 5 Clusters <ArrowRight size={15} />
              </button>
            </div>

            {/* Track B */}
            <div
              style={{
                border: '1px solid var(--color-nets-border)',
                borderTop: '4px solid var(--color-nets-red)',
                borderRadius: 'var(--radius-sm)',
                padding: '2rem',
                background: '#FFFFFF',
                boxShadow: 'var(--shadow-card)',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
                gap: '1.5rem',
              }}
            >
              <div>
                <div
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '0.5rem',
                    fontSize: '0.75rem',
                    fontWeight: 700,
                    letterSpacing: '0.1em',
                    textTransform: 'uppercase',
                    color: 'var(--color-nets-red)',
                    marginBottom: '0.75rem',
                  }}
                >
                  <Users size={16} /> Track B · Client-Owned Fleet
                </div>
                <h3 style={{ fontSize: '1.375rem', fontWeight: 700, marginBottom: '0.75rem' }}>
                  Professional Driver Outsourcing
                </h3>
                <p className="text-body-sm" style={{ color: 'var(--color-nets-text-2)' }}>
                  You bought the vehicles; the risk now sits with whoever holds the keys. Keep full
                  asset ownership and control while NETS recruits, vets (7 gates), trains, screens
                  for drugs/alcohol, binds by NDA, supervises, and provides relief cover.
                </p>
              </div>
              <button
                onClick={() => scrollToSection('outsourcing')}
                className="btn btn-red"
                style={{ alignSelf: 'flex-start' }}
              >
                Explore Driver Outsourcing <ArrowRight size={15} />
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* ════════════════════════════════════════════════════════════════════
          4. INTERACTIVE 5-CLUSTER EXPLORER
          ════════════════════════════════════════════════════════════════════ */}
      <section
        id="clusters"
        style={{
          paddingTop: '4.5rem',
          paddingBottom: '5.5rem',
          background: 'var(--color-nets-light)',
          borderTop: '1px solid var(--color-nets-border)',
          borderBottom: '1px solid var(--color-nets-border)',
        }}
      >
        <div className="container-nets">
          <div style={{ marginBottom: '2.5rem', maxWidth: '780px' }}>
            <div className="overline" style={{ marginBottom: '0.75rem' }}>
              Managed Mobility Verticals
            </div>
            <h2 className="text-d3 fw-600" style={{ color: 'var(--color-nets-navy-dark)' }}>
              5 Purpose-Built Transport Clusters
            </h2>
            <p className="text-body-md" style={{ color: 'var(--color-nets-text-2)', marginTop: '0.75rem' }}>
              Select a cluster to inspect its operational SLAs, fleet specifications, active
              corridors, and risk-elimination architecture.
            </p>
          </div>

          {/* Cluster Tabs */}
          <div
            role="tablist"
            aria-label="Transport Clusters"
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))',
              gap: '0.75rem',
              marginBottom: '2rem',
            }}
          >
            {TRANSPORT_CLUSTERS.map((cluster) => {
              const isActive = cluster.id === activeCluster.id
              return (
                <button
                  key={cluster.id}
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => setActiveClusterId(cluster.id)}
                  style={{
                    textAlign: 'left',
                    padding: '1rem 1.125rem',
                    borderRadius: 'var(--radius-sm)',
                    border: isActive
                      ? '2px solid var(--color-nets-navy)'
                      : '1px solid var(--color-nets-border)',
                    background: isActive ? 'var(--color-nets-navy)' : '#FFFFFF',
                    color: isActive ? '#FFFFFF' : 'var(--color-nets-text)',
                    transition: 'all 0.15s ease',
                  }}
                >
                  <div
                    style={{
                      fontSize: '0.6875rem',
                      fontWeight: 700,
                      letterSpacing: '0.14em',
                      textTransform: 'uppercase',
                      color: isActive ? 'rgba(255,255,255,0.75)' : 'var(--color-nets-red)',
                      marginBottom: '0.25rem',
                    }}
                  >
                    Cluster {cluster.number}
                  </div>
                  <div style={{ fontSize: '0.9375rem', fontWeight: 700, lineHeight: 1.3 }}>
                    {cluster.shortName}
                  </div>
                </button>
              )
            })}
          </div>

          {/* Active Cluster Detail Panel */}
          <div
            role="tabpanel"
            style={{
              background: '#FFFFFF',
              border: '1px solid var(--color-nets-border)',
              borderRadius: 'var(--radius-sm)',
              boxShadow: 'var(--shadow-card-md)',
              overflow: 'hidden',
            }}
          >
            {/* Header Banner */}
            <div
              style={{
                background: 'var(--color-nets-navy-dark)',
                color: '#FFFFFF',
                padding: '2.25rem',
                display: 'flex',
                flexWrap: 'wrap',
                justifyContent: 'space-between',
                alignItems: 'flex-end',
                gap: '1.5rem',
              }}
            >
              <div style={{ maxWidth: '720px' }}>
                <div
                  style={{
                    fontSize: '0.75rem',
                    fontWeight: 700,
                    letterSpacing: '0.14em',
                    textTransform: 'uppercase',
                    color: '#F87171',
                    marginBottom: '0.5rem',
                  }}
                >
                  Cluster {activeCluster.number} · {activeCluster.sectorTag}
                </div>
                <h3
                  style={{
                    fontSize: 'clamp(1.5rem, 2.5vw, 2rem)',
                    fontWeight: 600,
                    lineHeight: 1.2,
                    marginBottom: '0.75rem',
                  }}
                >
                  {activeCluster.title}
                </h3>
                <p style={{ fontSize: '0.9375rem', color: 'rgba(255,255,255,0.8)' }}>
                  {activeCluster.subtitle}
                </p>
              </div>

              <button
                onClick={() => handleBookClusterAudit(activeCluster.shortName)}
                className="btn btn-red"
              >
                {activeCluster.ctaLabel} <ArrowRight size={15} />
              </button>
            </div>

            {/* Cluster Metrics Bar */}
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
                borderBottom: '1px solid var(--color-nets-border)',
                background: 'var(--color-nets-light)',
              }}
            >
              {activeCluster.metrics.map((m, i) => (
                <div
                  key={m.label}
                  style={{
                    padding: '1.25rem 2rem',
                    borderRight:
                      i < activeCluster.metrics.length - 1
                        ? '1px solid var(--color-nets-border)'
                        : 'none',
                  }}
                >
                  <div
                    style={{
                      fontSize: '1.75rem',
                      fontWeight: 700,
                      color: 'var(--color-nets-navy)',
                      lineHeight: 1.1,
                    }}
                  >
                    {m.value}
                  </div>
                  <div style={{ fontSize: '0.8125rem', color: 'var(--color-nets-text-2)' }}>
                    {m.label}
                  </div>
                </div>
              ))}
            </div>

            {/* Body Grid */}
            <div style={{ padding: '2.25rem' }}>
              {/* Pain Point Callout */}
              <div
                style={{
                  background: 'var(--color-nets-red-10)',
                  borderLeft: '4px solid var(--color-nets-red)',
                  padding: '1.25rem 1.5rem',
                  borderRadius: 'var(--radius-sm)',
                  marginBottom: '2rem',
                }}
              >
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.5rem',
                    fontWeight: 700,
                    fontSize: '0.9375rem',
                    color: 'var(--color-nets-red)',
                    marginBottom: '0.35rem',
                  }}
                >
                  <AlertTriangle size={16} /> {activeCluster.painHeadline}
                </div>
                <p className="text-body-sm" style={{ color: 'var(--color-nets-text)', marginBottom: '0.5rem' }}>
                  {activeCluster.painSummary}
                </p>
                <p className="text-body-sm" style={{ color: 'var(--color-nets-navy-dark)', fontWeight: 600 }}>
                  Operational Truth: {activeCluster.operationalTruth}
                </p>
              </div>

              {/* Two Verticals */}
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))',
                  gap: '1.5rem',
                  marginBottom: '2rem',
                }}
              >
                {activeCluster.verticals.map((v, idx) => (
                  <div
                    key={v.title}
                    style={{
                      border: '1px solid var(--color-nets-border)',
                      borderTop: `3px solid ${
                        idx === 0 ? 'var(--color-nets-navy)' : 'var(--color-nets-red)'
                      }`,
                      padding: '1.5rem',
                      borderRadius: 'var(--radius-sm)',
                    }}
                  >
                    <h4 style={{ fontSize: '1.0625rem', fontWeight: 700, marginBottom: '1rem' }}>
                      {v.title}
                    </h4>
                    <ul style={{ listStyle: 'none', display: 'flex', flexDirection: 'column', gap: '0.65rem' }}>
                      {v.points.map((pt) => (
                        <li
                          key={pt}
                          style={{
                            display: 'flex',
                            gap: '0.6rem',
                            alignItems: 'flex-start',
                            fontSize: '0.875rem',
                            color: 'var(--color-nets-text-2)',
                          }}
                        >
                          <Check
                            size={15}
                            color="var(--color-nets-navy)"
                            style={{ marginTop: '3px', flexShrink: 0 }}
                          />
                          <span>{pt}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>

              {/* Corridors, Fleet Specs & Governance */}
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))',
                  gap: '1.5rem',
                  paddingTop: '1.5rem',
                  borderTop: '1px solid var(--color-nets-border)',
                }}
              >
                <div>
                  <h5
                    style={{
                      fontSize: '0.75rem',
                      fontWeight: 700,
                      letterSpacing: '0.12em',
                      textTransform: 'uppercase',
                      color: 'var(--color-nets-navy)',
                      marginBottom: '0.75rem',
                    }}
                  >
                    Primary Corridors
                  </h5>
                  <ul style={{ listStyle: 'none', display: 'flex', flexDirection: 'column', gap: '0.45rem' }}>
                    {activeCluster.corridors.map((c) => (
                      <li key={c} style={{ fontSize: '0.875rem', color: 'var(--color-nets-text)' }}>
                        • {c}
                      </li>
                    ))}
                  </ul>
                </div>

                <div>
                  <h5
                    style={{
                      fontSize: '0.75rem',
                      fontWeight: 700,
                      letterSpacing: '0.12em',
                      textTransform: 'uppercase',
                      color: 'var(--color-nets-navy)',
                      marginBottom: '0.75rem',
                    }}
                  >
                    Fleet Specifications
                  </h5>
                  <ul style={{ listStyle: 'none', display: 'flex', flexDirection: 'column', gap: '0.45rem' }}>
                    {activeCluster.fleetSpecs.map((f) => (
                      <li key={f} style={{ fontSize: '0.875rem', color: 'var(--color-nets-text-2)' }}>
                        • {f}
                      </li>
                    ))}
                  </ul>
                </div>

                <div>
                  <h5
                    style={{
                      fontSize: '0.75rem',
                      fontWeight: 700,
                      letterSpacing: '0.12em',
                      textTransform: 'uppercase',
                      color: 'var(--color-nets-red)',
                      marginBottom: '0.75rem',
                    }}
                  >
                    HSE &amp; Telematics Controls
                  </h5>
                  <ul style={{ listStyle: 'none', display: 'flex', flexDirection: 'column', gap: '0.45rem' }}>
                    {activeCluster.governanceHighlights.map((g) => (
                      <li key={g} style={{ fontSize: '0.875rem', color: 'var(--color-nets-text-2)' }}>
                        • {g}
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ════════════════════════════════════════════════════════════════════
          5. DRIVER OUTSOURCING FOR CORPORATE FLEETS
          ════════════════════════════════════════════════════════════════════ */}
      <section
        id="outsourcing"
        style={{
          paddingTop: '5.5rem',
          paddingBottom: '5.5rem',
          background: '#FFFFFF',
        }}
      >
        <div className="container-nets">
          <div
            style={{
              display: 'flex',
              flexWrap: 'wrap',
              justifyContent: 'space-between',
              alignItems: 'flex-end',
              gap: '1.5rem',
              marginBottom: '3rem',
            }}
          >
            <div style={{ maxWidth: '720px' }}>
              <div className="overline" style={{ marginBottom: '0.75rem' }}>
                Track B · Your Vehicles, Our Professionals
              </div>
              <h2 className="text-d3 fw-600" style={{ color: 'var(--color-nets-navy-dark)' }}>
                Professional Driver Outsourcing for Corporate Fleets
              </h2>
              <p className="text-body-md" style={{ color: 'var(--color-nets-text-2)', marginTop: '0.75rem' }}>
                Hiring, vetting, training, covering absences, and disciplining in-house drivers
                drains HR and operations teams. Keep your vehicles and day-to-day control—NETS
                puts a vetted, NDA-bound professional behind every wheel.
              </p>
            </div>
            <button onClick={handleRequestDriverAssessment} className="btn btn-red">
              Book Fleet Driver Assessment <ArrowRight size={15} />
            </button>
          </div>

          {/* Responsibility Split (3 Columns) */}
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))',
              gap: '1.5rem',
              marginBottom: '3.5rem',
            }}
          >
            {RESPONSIBILITY_SPLIT.map((col) => (
              <div
                key={col.owner}
                style={{
                  border: '1px solid var(--color-nets-border)',
                  borderTop: `4px solid ${col.accent}`,
                  borderRadius: 'var(--radius-sm)',
                  padding: '1.75rem',
                  background: 'var(--color-nets-light)',
                }}
              >
                <h3 style={{ fontSize: '1.125rem', fontWeight: 700, marginBottom: '1rem' }}>
                  {col.owner}
                </h3>
                <ul style={{ listStyle: 'none', display: 'flex', flexDirection: 'column', gap: '0.6rem' }}>
                  {col.items.map((item) => (
                    <li
                      key={item}
                      style={{
                        display: 'flex',
                        gap: '0.55rem',
                        alignItems: 'flex-start',
                        fontSize: '0.875rem',
                        color: 'var(--color-nets-text-2)',
                      }}
                    >
                      <Check
                        size={15}
                        color={col.accent}
                        style={{ marginTop: '3px', flexShrink: 0 }}
                      />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>

          {/* 6 Staffable Driver Roles */}
          <div style={{ marginBottom: '3.5rem' }}>
            <h3
              style={{
                fontSize: '1.25rem',
                fontWeight: 700,
                color: 'var(--color-nets-navy-dark)',
                marginBottom: '1.25rem',
              }}
            >
              Six Driver Roles We Staff
            </h3>
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))',
                gap: '1rem',
              }}
            >
              {OUTSOURCING_ROLES.map((role) => (
                <div
                  key={role.title}
                  style={{
                    border: '1px solid var(--color-nets-border)',
                    borderRadius: 'var(--radius-sm)',
                    padding: '1.25rem 1.5rem',
                    background: '#FFFFFF',
                  }}
                >
                  <div style={{ fontWeight: 700, fontSize: '1rem', marginBottom: '0.35rem' }}>
                    {role.title}
                  </div>
                  <p className="text-body-sm" style={{ color: 'var(--color-nets-text-2)' }}>
                    {role.description}
                  </p>
                </div>
              ))}
            </div>
          </div>

          {/* 3 Engagement Models Table */}
          <div style={{ marginBottom: '3.5rem' }}>
            <h3
              style={{
                fontSize: '1.25rem',
                fontWeight: 700,
                color: 'var(--color-nets-navy-dark)',
                marginBottom: '0.5rem',
              }}
            >
              Three Ways to Engage
            </h3>
            <p className="text-body-sm" style={{ color: 'var(--color-nets-text-2)', marginBottom: '1.25rem' }}>
              Rates are quoted per seat after fleet assessment—by role, shift pattern, location,
              and cover level.
            </p>
            <div style={{ overflowX: 'auto', border: '1px solid var(--color-nets-border)', borderRadius: 'var(--radius-sm)' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', minWidth: '600px' }}>
                <thead>
                  <tr style={{ background: 'var(--color-nets-navy-dark)', color: '#FFFFFF' }}>
                    <th style={{ textAlign: 'left', padding: '1rem 1.25rem', fontSize: '0.875rem' }}>
                      Inclusion
                    </th>
                    {ENGAGEMENT_MODELS.map((m) => (
                      <th
                        key={m.name}
                        style={{ textAlign: 'center', padding: '1rem 1.25rem', fontSize: '0.875rem' }}
                      >
                        <div>{m.name}</div>
                        <div style={{ fontSize: '0.75rem', fontWeight: 400, opacity: 0.75 }}>
                          {m.cadence}
                        </div>
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {modelFeatureKeys.map((feature, idx) => (
                    <tr
                      key={feature}
                      style={{
                        background: idx % 2 === 0 ? '#FFFFFF' : 'var(--color-nets-light)',
                        borderTop: '1px solid var(--color-nets-border)',
                      }}
                    >
                      <td style={{ padding: '0.875rem 1.25rem', fontSize: '0.875rem', fontWeight: 500 }}>
                        {feature}
                      </td>
                      {ENGAGEMENT_MODELS.map((m) => {
                        const val = m.features[feature]
                        return (
                          <td
                            key={m.name}
                            style={{
                              textAlign: 'center',
                              padding: '0.875rem 1.25rem',
                              fontSize: '0.8125rem',
                            }}
                          >
                            {val === true ? (
                              <Check size={16} color="var(--color-nets-navy)" style={{ margin: '0 auto' }} />
                            ) : val === false ? (
                              <Minus size={16} color="#9CA3AF" style={{ margin: '0 auto' }} />
                            ) : (
                              <span style={{ color: 'var(--color-nets-text-2)', fontWeight: 600 }}>
                                {val}
                              </span>
                            )}
                          </td>
                        )
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* 7-Gate Vetting Pipeline & FRSC RTSSS Rules */}
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))',
              gap: '2rem',
            }}
          >
            {/* 7 Gates */}
            <div
              style={{
                border: '1px solid var(--color-nets-border)',
                borderRadius: 'var(--radius-sm)',
                padding: '1.75rem',
                background: 'var(--color-nets-light)',
              }}
            >
              <div
                style={{
                  fontSize: '0.75rem',
                  fontWeight: 700,
                  letterSpacing: '0.12em',
                  textTransform: 'uppercase',
                  color: 'var(--color-nets-red)',
                  marginBottom: '0.4rem',
                }}
              >
                Seven Gates Before a Driver Touches Your Keys
              </div>
              <h3 style={{ fontSize: '1.25rem', fontWeight: 700, marginBottom: '1.25rem' }}>
                The Vetting Pipeline
              </h3>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                {VETTING_GATES.map((g) => (
                  <div
                    key={g.step}
                    style={{
                      display: 'flex',
                      gap: '0.85rem',
                      alignItems: 'flex-start',
                      background: '#FFFFFF',
                      padding: '0.75rem 1rem',
                      borderRadius: 'var(--radius-sm)',
                      border: '1px solid var(--color-nets-border)',
                    }}
                  >
                    <span
                      style={{
                        fontSize: '0.75rem',
                        fontWeight: 700,
                        color: '#FFFFFF',
                        background:
                          g.step === '07' ? 'var(--color-nets-red)' : 'var(--color-nets-navy)',
                        padding: '0.2rem 0.45rem',
                        borderRadius: '2px',
                        flexShrink: 0,
                      }}
                    >
                      {g.step}
                    </span>
                    <div>
                      <div style={{ fontSize: '0.875rem', fontWeight: 700 }}>{g.title}</div>
                      <div style={{ fontSize: '0.8125rem', color: 'var(--color-nets-text-2)' }}>
                        {g.detail}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* FRSC RTSSS Duty-Hour Caps & Transition Options */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
              <div
                style={{
                  background: 'var(--color-nets-navy-dark)',
                  color: '#FFFFFF',
                  borderRadius: 'var(--radius-sm)',
                  padding: '1.75rem',
                }}
              >
                <div
                  style={{
                    fontSize: '0.75rem',
                    fontWeight: 700,
                    letterSpacing: '0.12em',
                    textTransform: 'uppercase',
                    color: '#F87171',
                    marginBottom: '0.4rem',
                  }}
                >
                  FRSC RTSSS Compliance
                </div>
                <h3 style={{ fontSize: '1.25rem', fontWeight: 700, marginBottom: '1.25rem' }}>
                  Duty-Hour Rules We Roster Around
                </h3>
                <div
                  style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(2, 1fr)',
                    gap: '1rem',
                  }}
                >
                  {[
                    { val: '9h', label: 'Max daily driving in 24h' },
                    { val: '4.5h', label: 'Max continuous stretch' },
                    { val: '8h', label: 'Minimum rest before duty' },
                    { val: '2', label: 'Drivers required on night trips' },
                  ].map((r) => (
                    <div
                      key={r.label}
                      style={{
                        background: 'rgba(255,255,255,0.08)',
                        padding: '1rem',
                        borderRadius: 'var(--radius-sm)',
                      }}
                    >
                      <div style={{ fontSize: '1.5rem', fontWeight: 700 }}>{r.val}</div>
                      <div style={{ fontSize: '0.8125rem', color: 'rgba(255,255,255,0.75)' }}>
                        {r.label}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div
                style={{
                  border: '1px solid var(--color-nets-border)',
                  borderRadius: 'var(--radius-sm)',
                  padding: '1.75rem',
                  background: '#FFFFFF',
                }}
              >
                <h4 style={{ fontSize: '1.0625rem', fontWeight: 700, marginBottom: '0.75rem' }}>
                  Options for Your Current Drivers
                </h4>
                <ul style={{ listStyle: 'none', display: 'flex', flexDirection: 'column', gap: '0.65rem' }}>
                  <li style={{ fontSize: '0.875rem', color: 'var(--color-nets-text-2)' }}>
                    <strong style={{ color: 'var(--color-nets-text)' }}>Option A — Move to NETS:</strong>{' '}
                    Willing drivers who pass our 7-gate vetting transfer employment with Section 10
                    Labour Act consent.
                  </li>
                  <li style={{ fontSize: '0.875rem', color: 'var(--color-nets-text-2)' }}>
                    <strong style={{ color: 'var(--color-nets-text)' }}>Option B — Side by Side:</strong>{' '}
                    Your drivers remain on your payroll while NETS fills new seats and relief cover.
                  </li>
                  <li style={{ fontSize: '0.875rem', color: 'var(--color-nets-text-2)' }}>
                    <strong style={{ color: 'var(--color-nets-text)' }}>Option C — Fresh Team:</strong>{' '}
                    NETS staffs all seats cleanly under our single service standard.
                  </li>
                </ul>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ════════════════════════════════════════════════════════════════════
          6. SHARED GOVERNANCE, COMMERCIAL HYGIENE & PHYSICAL AUDIT
          ════════════════════════════════════════════════════════════════════ */}
      <section
        style={{
          background: 'var(--color-nets-navy-dark)',
          color: '#FFFFFF',
          paddingTop: '5rem',
          paddingBottom: '5rem',
        }}
      >
        <div className="container-nets">
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))',
              gap: '2.5rem',
              marginBottom: '4rem',
            }}
          >
            <div>
              <div className="overline-dark" style={{ marginBottom: '0.75rem' }}>
                Commercial Cleanliness
              </div>
              <h2 className="text-d4 fw-600" style={{ marginBottom: '1rem' }}>
                Audit-Ready B2B Billing &amp; Tax Hygiene
              </h2>
              <p style={{ fontSize: '0.9375rem', color: 'rgba(255,255,255,0.78)', marginBottom: '1.5rem' }}>
                Replace scattered petty cash, surge reimbursements, and unverified receipts with one
                consolidated monthly corporate account.
              </p>
              <ul style={{ listStyle: 'none', display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                {[
                  'Single consolidated monthly B2B invoice per cost centre',
                  '100% tax-deductible OPEX with formal VAT & WHT invoices',
                  'Structured 30-day corporate credit terms',
                  'Comprehensive institutional insurance & contractual indemnity',
                ].map((pt) => (
                  <li
                    key={pt}
                    style={{
                      display: 'flex',
                      gap: '0.6rem',
                      alignItems: 'center',
                      fontSize: '0.875rem',
                      color: 'rgba(255,255,255,0.9)',
                    }}
                  >
                    <FileCheck2 size={16} color="#F87171" style={{ flexShrink: 0 }} />
                    <span>{pt}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div>
              <div className="overline-dark" style={{ marginBottom: '0.75rem' }}>
                Inspect Before You Sign
              </div>
              <h2 className="text-d4 fw-600" style={{ marginBottom: '1rem' }}>
                Physical Fleet, Workshop &amp; 24/7 NOC Audit
              </h2>
              <p style={{ fontSize: '0.9375rem', color: 'rgba(255,255,255,0.78)', marginBottom: '1.5rem' }}>
                We invite your Plant Director, HSE Lead, Procurement Team, or Executive Assistant to
                physically verify our operations before contract award:
              </p>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.875rem' }}>
                {[
                  { icon: ShieldCheck, title: 'Depot Fleet Walk-Through', sub: 'Coasters, 4x4s, VIP & OEM logs' },
                  { icon: Clock, title: '24/7 NOC Live Tour', sub: 'IVMS tracking & sobriety checks' },
                  { icon: FileCheck2, title: 'Statutory Dossiers', sub: 'FRSC, NIPEX, NDAs & insurance' },
                  { icon: Users, title: 'Chauffeur Meet & Match', sub: 'Interview drivers pre-deployment' },
                ].map((box) => {
                  const Icon = box.icon
                  return (
                    <div
                      key={box.title}
                      style={{
                        background: 'rgba(255,255,255,0.07)',
                        border: '1px solid rgba(255,255,255,0.12)',
                        padding: '1rem',
                        borderRadius: 'var(--radius-sm)',
                      }}
                    >
                      <Icon size={18} color="#F87171" style={{ marginBottom: '0.45rem' }} />
                      <div style={{ fontSize: '0.875rem', fontWeight: 700 }}>{box.title}</div>
                      <div style={{ fontSize: '0.75rem', color: 'rgba(255,255,255,0.7)' }}>
                        {box.sub}
                      </div>
                    </div>
                  )
                })}
              </div>
            </div>
          </div>

          {/* 9-Week Transition Roadmap */}
          <div style={{ paddingTop: '2.5rem', borderTop: '1px solid rgba(255,255,255,0.14)' }}>
            <div
              style={{
                fontSize: '0.75rem',
                fontWeight: 700,
                letterSpacing: '0.14em',
                textTransform: 'uppercase',
                color: '#F87171',
                marginBottom: '1rem',
              }}
            >
              9-Week Controlled Onboarding Roadmap
            </div>
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
                gap: '1rem',
              }}
            >
              {TRANSITION_PHASES.map((p) => (
                <div
                  key={p.phase}
                  style={{
                    background: 'rgba(255,255,255,0.06)',
                    borderLeft: '3px solid var(--color-nets-red)',
                    padding: '1rem 1.125rem',
                    borderRadius: 'var(--radius-sm)',
                  }}
                >
                  <div style={{ fontSize: '0.75rem', color: 'rgba(255,255,255,0.65)' }}>
                    {p.weeks}
                  </div>
                  <div style={{ fontSize: '1.0625rem', fontWeight: 700, margin: '0.15rem 0 0.35rem' }}>
                    {p.phase}
                  </div>
                  <div style={{ fontSize: '0.8125rem', color: 'rgba(255,255,255,0.78)' }}>
                    {p.detail}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* ════════════════════════════════════════════════════════════════════
          STAFF ROUTE SURVEY CTA SECTION
          ════════════════════════════════════════════════════════════════════ */}
      <section
        id="route-survey"
        style={{
          paddingTop: '4.5rem',
          paddingBottom: '4.5rem',
          background: '#FFFFFF',
          borderBottom: '1px solid var(--color-nets-border)',
        }}
      >
        <div className="container-nets">
          <div
            style={{
              background: 'var(--color-nets-light)',
              border: '1px solid var(--color-nets-border)',
              borderRadius: 'var(--radius-sm)',
              padding: 'clamp(1.75rem, 4vw, 3rem)',
              display: 'flex',
              flexWrap: 'wrap',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '2rem',
            }}
          >
            <div style={{ maxWidth: '640px' }}>
              <div className="overline" style={{ marginBottom: '0.625rem' }}>
                Staff Commuter Route Planning
              </div>
              <h2
                className="text-d4 fw-600"
                style={{ color: 'var(--color-nets-navy-dark)', marginBottom: '0.75rem' }}
              >
                Corporate Staff Route Survey
              </h2>
              <p className="text-body-md" style={{ color: 'var(--color-nets-text-2)' }}>
                Planning dedicated staff shuttle corridors for your organisation? Have your team
                submit their company branch, residential pickup area, and shift schedule so we can
                map optimal pickup clusters and vehicle capacities.
              </p>
            </div>

            <div style={{ flexShrink: 0 }}>
              <Link to="/corporates/route_survey" className="btn btn-red">
                Open Route Survey
                <ArrowRight size={16} />
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* ════════════════════════════════════════════════════════════════════
          7. CORPORATE ONBOARDING & ASSESSMENT FORM
          ════════════════════════════════════════════════════════════════════ */}
      <section
        id="assessment"
        style={{
          paddingTop: '5.5rem',
          paddingBottom: '5.5rem',
          background: 'var(--color-nets-light)',
          borderBottom: '1px solid var(--color-nets-border)',
        }}
      >
        <div className="container-nets">
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))',
              gap: '3rem',
              alignItems: 'start',
            }}
          >
            {/* Left Info Column */}
            <div>
              <div className="overline" style={{ marginBottom: '0.75rem' }}>
                Corporate Onboarding
              </div>
              <h2 className="text-d3 fw-600" style={{ color: 'var(--color-nets-navy-dark)', marginBottom: '1rem' }}>
                Schedule Your Fleet Audit or Driver Assessment
              </h2>
              <p className="text-body-md" style={{ color: 'var(--color-nets-text-2)', marginBottom: '2rem' }}>
                Share your routes, shift windows, or vehicle count. Our corporate desk reviews your
                requirements and returns a scoped operational proposal, SLA schedule, and B2B rate
                card.
              </p>

              <div
                style={{
                  background: '#FFFFFF',
                  border: '1px solid var(--color-nets-border)',
                  borderRadius: 'var(--radius-sm)',
                  padding: '1.5rem',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '1rem',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                  <Mail size={18} color="var(--color-nets-red)" />
                  <div>
                    <div style={{ fontSize: '0.75rem', color: 'var(--color-nets-text-2)' }}>
                      Direct Corporate Desk
                    </div>
                    <a
                      href="mailto:corporate@neweratransports.com"
                      style={{ fontWeight: 700, color: 'var(--color-nets-navy)' }}
                    >
                      corporate@neweratransports.com
                    </a>
                  </div>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                  <Phone size={18} color="var(--color-nets-red)" />
                  <div>
                    <div style={{ fontSize: '0.75rem', color: 'var(--color-nets-text-2)' }}>
                      Enterprise Hotline
                    </div>
                    <a
                      href="tel:+2349167919439"
                      style={{ fontWeight: 700, color: 'var(--color-nets-navy)' }}
                    >
                      +234 916 791 9439
                    </a>
                  </div>
                </div>
              </div>
            </div>

            {/* Right Form Column */}
            <div
              style={{
                background: '#FFFFFF',
                border: '1px solid var(--color-nets-border)',
                borderRadius: 'var(--radius-sm)',
                padding: '2.25rem',
                boxShadow: 'var(--shadow-card-md)',
              }}
            >
              {submittedRef ? (
                <div style={{ textAlign: 'center', padding: '2rem 1rem' }}>
                  <CheckCircle2
                    size={48}
                    color="var(--color-nets-success)"
                    style={{ margin: '0 auto 1rem' }}
                  />
                  <h3 style={{ fontSize: '1.5rem', fontWeight: 700, marginBottom: '0.5rem' }}>
                    Corporate Request Received
                  </h3>
                  <p className="text-body-sm" style={{ color: 'var(--color-nets-text-2)', marginBottom: '1rem' }}>
                    Reference: <strong>{submittedRef}</strong>. Our corporate operations desk will
                    reach out within 1 business day to schedule your audit or assessment.
                  </p>
                  <button
                    onClick={() => {
                      setSubmittedRef(null)
                      setNotes('')
                    }}
                    className="btn btn-navy"
                    style={{
                      background: 'var(--color-nets-navy)',
                      color: '#FFFFFF',
                    }}
                  >
                    Submit Another Request
                  </button>
                </div>
              ) : (
                <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
                  {/* Mode Switcher */}
                  <div
                    style={{
                      display: 'grid',
                      gridTemplateColumns: '1fr 1fr',
                      gap: '0.5rem',
                      background: 'var(--color-nets-light)',
                      padding: '0.35rem',
                      borderRadius: 'var(--radius-sm)',
                      border: '1px solid var(--color-nets-border)',
                    }}
                  >
                    <button
                      type="button"
                      onClick={() => setAssessmentMode('cluster')}
                      style={{
                        padding: '0.65rem 0.75rem',
                        fontSize: '0.8125rem',
                        fontWeight: 700,
                        border: 'none',
                        borderRadius: 'var(--radius-sm)',
                        background:
                          assessmentMode === 'cluster' ? 'var(--color-nets-navy)' : 'transparent',
                        color: assessmentMode === 'cluster' ? '#FFFFFF' : 'var(--color-nets-text-2)',
                      }}
                    >
                      Fleet Cluster Audit
                    </button>
                    <button
                      type="button"
                      onClick={() => setAssessmentMode('outsourcing')}
                      style={{
                        padding: '0.65rem 0.75rem',
                        fontSize: '0.8125rem',
                        fontWeight: 700,
                        border: 'none',
                        borderRadius: 'var(--radius-sm)',
                        background:
                          assessmentMode === 'outsourcing' ? 'var(--color-nets-red)' : 'transparent',
                        color:
                          assessmentMode === 'outsourcing' ? '#FFFFFF' : 'var(--color-nets-text-2)',
                      }}
                    >
                      Driver Assessment
                    </button>
                  </div>

                  {formError && (
                    <div
                      style={{
                        background: 'var(--color-nets-red-10)',
                        color: 'var(--color-nets-red)',
                        padding: '0.75rem 1rem',
                        borderRadius: 'var(--radius-sm)',
                        fontSize: '0.8125rem',
                        fontWeight: 600,
                      }}
                    >
                      {formError}
                    </div>
                  )}

                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                    <div>
                      <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: 700, marginBottom: '0.35rem' }}>
                        Organisation *
                      </label>
                      <input
                        type="text"
                        required
                        value={organisation}
                        onChange={(e) => setOrganisation(e.target.value)}
                        placeholder="e.g. Lafarge Africa Plc"
                        style={{
                          width: '100%',
                          padding: '0.65rem 0.85rem',
                          border: '1px solid var(--color-nets-border)',
                          borderRadius: 'var(--radius-sm)',
                          fontSize: '0.875rem',
                        }}
                      />
                    </div>
                    <div>
                      <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: 700, marginBottom: '0.35rem' }}>
                        Contact Lead &amp; Title *
                      </label>
                      <input
                        type="text"
                        required
                        value={contactLead}
                        onChange={(e) => setContactLead(e.target.value)}
                        placeholder="e.g. Head of Admin / HSE"
                        style={{
                          width: '100%',
                          padding: '0.65rem 0.85rem',
                          border: '1px solid var(--color-nets-border)',
                          borderRadius: 'var(--radius-sm)',
                          fontSize: '0.875rem',
                        }}
                      />
                    </div>
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                    <div>
                      <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: 700, marginBottom: '0.35rem' }}>
                        Corporate Email *
                      </label>
                      <input
                        type="email"
                        required
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="name@company.com"
                        style={{
                          width: '100%',
                          padding: '0.65rem 0.85rem',
                          border: '1px solid var(--color-nets-border)',
                          borderRadius: 'var(--radius-sm)',
                          fontSize: '0.875rem',
                        }}
                      />
                    </div>
                    <div>
                      <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: 700, marginBottom: '0.35rem' }}>
                        Phone Number *
                      </label>
                      <input
                        type="tel"
                        required
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        placeholder="+234 ..."
                        style={{
                          width: '100%',
                          padding: '0.65rem 0.85rem',
                          border: '1px solid var(--color-nets-border)',
                          borderRadius: 'var(--radius-sm)',
                          fontSize: '0.875rem',
                        }}
                      />
                    </div>
                  </div>

                  {assessmentMode === 'cluster' ? (
                    <div>
                      <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: 700, marginBottom: '0.35rem' }}>
                        Transport Cluster
                      </label>
                      <select
                        value={selectedCluster}
                        onChange={(e) => setSelectedCluster(e.target.value)}
                        style={{
                          width: '100%',
                          padding: '0.65rem 0.85rem',
                          border: '1px solid var(--color-nets-border)',
                          borderRadius: 'var(--radius-sm)',
                          fontSize: '0.875rem',
                          background: '#FFFFFF',
                        }}
                      >
                        {TRANSPORT_CLUSTERS.map((c) => (
                          <option key={c.id} value={c.shortName}>
                            Cluster {c.number}: {c.shortName}
                          </option>
                        ))}
                      </select>
                    </div>
                  ) : (
                    <>
                      <div>
                        <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: 700, marginBottom: '0.35rem' }}>
                          Engagement Model of Interest
                        </label>
                        <select
                          value={engagementModel}
                          onChange={(e) => setEngagementModel(e.target.value)}
                          style={{
                            width: '100%',
                            padding: '0.65rem 0.85rem',
                            border: '1px solid var(--color-nets-border)',
                            borderRadius: 'var(--radius-sm)',
                            fontSize: '0.875rem',
                            background: '#FFFFFF',
                          }}
                        >
                          <option>Relief &amp; Surge (Days or weeks)</option>
                          <option>Managed Drivers (Annual, per seat)</option>
                          <option>Managed Fleet Team (Drivers + supervisor)</option>
                        </select>
                      </div>

                      <div>
                        <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: 700, marginBottom: '0.45rem' }}>
                          Driver Roles Needed
                        </label>
                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
                          {OUTSOURCING_ROLES.map((r) => {
                            const active = rolesNeeded.includes(r.title)
                            return (
                              <button
                                key={r.title}
                                type="button"
                                onClick={() => toggleRole(r.title)}
                                style={{
                                  padding: '0.35rem 0.7rem',
                                  fontSize: '0.75rem',
                                  fontWeight: 600,
                                  borderRadius: 'var(--radius-sm)',
                                  border: active
                                    ? '1px solid var(--color-nets-navy)'
                                    : '1px solid var(--color-nets-border)',
                                  background: active ? 'var(--color-nets-navy)' : '#FFFFFF',
                                  color: active ? '#FFFFFF' : 'var(--color-nets-text-2)',
                                }}
                              >
                                {r.title}
                              </button>
                            )
                          })}
                        </div>
                      </div>
                    </>
                  )}

                  <div>
                    <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: 700, marginBottom: '0.45rem' }}>
                      Operating Locations
                    </label>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
                      {COVERAGE_CITIES.map((city) => {
                        const active = locations.includes(city)
                        return (
                          <button
                            key={city}
                            type="button"
                            onClick={() => toggleLocation(city)}
                            style={{
                              padding: '0.35rem 0.7rem',
                              fontSize: '0.75rem',
                              fontWeight: 600,
                              borderRadius: 'var(--radius-sm)',
                              border: active
                                ? '1px solid var(--color-nets-red)'
                                : '1px solid var(--color-nets-border)',
                              background: active ? 'var(--color-nets-red)' : '#FFFFFF',
                              color: active ? '#FFFFFF' : 'var(--color-nets-text-2)',
                            }}
                          >
                            {city}
                          </button>
                        )
                      })}
                    </div>
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                    <div>
                      <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: 700, marginBottom: '0.35rem' }}>
                        {assessmentMode === 'cluster' ? 'Estimated Staff / Fleet Size' : 'Number & Type of Vehicles'}
                      </label>
                      <input
                        type="text"
                        value={fleetOrHeadcount}
                        onChange={(e) => setFleetOrHeadcount(e.target.value)}
                        placeholder={assessmentMode === 'cluster' ? 'e.g. 120 staff / 4 Coasters' : 'e.g. 12 SUVs, 3 Hilux'}
                        style={{
                          width: '100%',
                          padding: '0.65rem 0.85rem',
                          border: '1px solid var(--color-nets-border)',
                          borderRadius: 'var(--radius-sm)',
                          fontSize: '0.875rem',
                        }}
                      />
                    </div>
                    <div>
                      <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: 700, marginBottom: '0.35rem' }}>
                        Shift Pattern / Corridors
                      </label>
                      <input
                        type="text"
                        value={shiftPattern}
                        onChange={(e) => setShiftPattern(e.target.value)}
                        placeholder="e.g. 6AM / 2PM / 10PM or Night"
                        style={{
                          width: '100%',
                          padding: '0.65rem 0.85rem',
                          border: '1px solid var(--color-nets-border)',
                          borderRadius: 'var(--radius-sm)',
                          fontSize: '0.875rem',
                        }}
                      />
                    </div>
                  </div>

                  <div>
                    <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: 700, marginBottom: '0.35rem' }}>
                      Additional Operational Notes
                    </label>
                    <textarea
                      rows={3}
                      value={notes}
                      onChange={(e) => setNotes(e.target.value)}
                      placeholder="Preferred depot audit date, HSE/NIPEX requirements, or current driver transition notes..."
                      style={{
                        width: '100%',
                        padding: '0.65rem 0.85rem',
                        border: '1px solid var(--color-nets-border)',
                        borderRadius: 'var(--radius-sm)',
                        fontSize: '0.875rem',
                        resize: 'vertical',
                      }}
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={submitting}
                    className="btn btn-red"
                    style={{ width: '100%' }}
                  >
                    {submitting
                      ? 'Submitting Corporate Request…'
                      : assessmentMode === 'cluster'
                      ? 'Request Fleet Cluster Proposal & Audit'
                      : 'Book Fleet Driver Assessment'}
                  </button>
                </form>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* ════════════════════════════════════════════════════════════════════
          8. CORPORATE PROCUREMENT FAQ
          ════════════════════════════════════════════════════════════════════ */}
      <section style={{ paddingTop: '5rem', paddingBottom: '5.5rem', background: '#FFFFFF' }}>
        <div className="container-nets" style={{ maxWidth: '920px' }}>
          <div style={{ marginBottom: '2rem' }}>
            <div className="overline" style={{ marginBottom: '0.75rem' }}>
              Procurement &amp; Compliance FAQ
            </div>
            <h2 className="text-d3 fw-600" style={{ color: 'var(--color-nets-navy-dark)' }}>
              Questions Fleet &amp; Operations Leads Ask
            </h2>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
            {CORPORATE_FAQS.map((faq, idx) => {
              const isOpen = openFaqIndex === idx
              return (
                <div
                  key={faq.question}
                  style={{
                    border: '1px solid var(--color-nets-border)',
                    borderRadius: 'var(--radius-sm)',
                    overflow: 'hidden',
                  }}
                >
                  <button
                    type="button"
                    onClick={() => setOpenFaqIndex(isOpen ? null : idx)}
                    style={{
                      width: '100%',
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      gap: '1rem',
                      padding: '1.125rem 1.25rem',
                      background: isOpen ? 'var(--color-nets-light)' : '#FFFFFF',
                      border: 'none',
                      textAlign: 'left',
                      fontWeight: 700,
                      fontSize: '0.9375rem',
                      color: 'var(--color-nets-navy-dark)',
                    }}
                  >
                    <span>{faq.question}</span>
                    {isOpen ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
                  </button>
                  {isOpen && (
                    <div
                      style={{
                        padding: '0 1.25rem 1.25rem',
                        background: 'var(--color-nets-light)',
                        fontSize: '0.875rem',
                        color: 'var(--color-nets-text-2)',
                        lineHeight: 1.65,
                      }}
                    >
                      {faq.answer}
                    </div>
                  )}
                </div>
              )
            })}
          </div>
        </div>
      </section>
    </div>
  )
}
