import { useEffect, useMemo, useState } from 'react'
import { useSearchParams, Link } from 'react-router-dom'
import { Building2, MapPin, Home, Clock, CheckCircle2, Plus, ArrowLeft } from 'lucide-react'
import { GooglePlacesAutocomplete } from '@/components/planner/GooglePlacesAutocomplete'
import { LocationData } from '@/store/useJourneyStore'
import {
  routeSurveyService,
  type CorporateBranch,
  type StaffRouteSurvey,
} from '@/services/routeSurveyService'

const SHIFT_OPTIONS = [
  '6:00 AM (Early Factory Shift)',
  '8:00 AM (Standard Corporate)',
  '9:00 AM (Executive / Tech)',
  '2:00 PM (Afternoon Shift)',
  '10:00 PM (Night Shift)',
  'Flexible / Rotating Shift',
]

const RETURN_OPTIONS = [
  '2:00 PM',
  '4:30 PM',
  '5:00 PM',
  '6:00 PM',
  '8:00 PM',
  '10:00 PM (Night Dispersal)',
  '10:45 PM (Closing Retail Shift)',
]

export function CorporateRouteSurveyPage() {
  const [searchParams] = useSearchParams()
  const prefilledCompany = searchParams.get('company') || ''

  const [branches, setBranches] = useState<CorporateBranch[]>([])
  const [loadingBranches, setLoadingBranches] = useState(true)

  // Company & Branch selection state
  const [selectedCompany, setSelectedCompany] = useState<string>(prefilledCompany)
  const [addingNewCompany, setAddingNewCompany] = useState(false)
  const [customCompanyName, setCustomCompanyName] = useState('')

  const [selectedBranchId, setSelectedBranchId] = useState<string>('')
  const [addingNewBranch, setAddingNewBranch] = useState(false)
  const [customBranchName, setCustomBranchName] = useState('')
  const [customBranchAddress, setCustomBranchAddress] = useState('')
  const [customBranchCoords, setCustomBranchCoords] = useState<{ lat: number; lng: number }>({
    lat: 0,
    lng: 0,
  })

  // House location state
  const [houseAddress, setHouseAddress] = useState('')
  const [houseCoords, setHouseCoords] = useState<{ lat: number; lng: number }>({ lat: 0, lng: 0 })

  // Staff details state
  const [staffName, setStaffName] = useState('')
  const [staffEmail, setStaffEmail] = useState('')
  const [staffPhone, setStaffPhone] = useState('')
  const [department, setDepartment] = useState('')
  const [shiftWindow, setShiftWindow] = useState(SHIFT_OPTIONS[1])
  const [returnTime, setReturnTime] = useState(RETURN_OPTIONS[2])
  const [notes, setNotes] = useState('')

  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [submittedSurvey, setSubmittedSurvey] = useState<StaffRouteSurvey | null>(null)

  useEffect(() => {
    let active = true
    routeSurveyService
      .listBranches()
      .then((list) => {
        if (!active) return
        setBranches(list)
        if (list.length === 0) {
          setAddingNewCompany(true)
          setAddingNewBranch(true)
        } else if (prefilledCompany) {
          const match = list.find(
            (b) => b.companyName.toLowerCase() === prefilledCompany.toLowerCase()
          )
          if (match) {
            setSelectedCompany(match.companyName)
          } else {
            setAddingNewCompany(true)
            setCustomCompanyName(prefilledCompany)
            setAddingNewBranch(true)
          }
        }
      })
      .finally(() => {
        if (active) setLoadingBranches(false)
      })
    return () => {
      active = false
    }
  }, [prefilledCompany])

  const companies = useMemo(() => {
    const unique = Array.from(new Set(branches.map((b) => b.companyName)))
    return unique.sort((a, b) => a.localeCompare(b))
  }, [branches])

  const companyBranches = useMemo(() => {
    if (!selectedCompany || addingNewCompany) return []
    return branches.filter(
      (b) => b.companyName.toLowerCase() === selectedCompany.toLowerCase()
    )
  }, [branches, selectedCompany, addingNewCompany])

  const handleCompanyChange = (value: string) => {
    setError(null)
    if (value === '__add_new__') {
      setAddingNewCompany(true)
      setSelectedCompany('')
      setAddingNewBranch(true)
      setSelectedBranchId('')
    } else {
      setAddingNewCompany(false)
      setSelectedCompany(value)
      const matching = branches.filter((b) => b.companyName === value)
      if (matching.length > 0) {
        setAddingNewBranch(false)
        setSelectedBranchId(String(matching[0].id))
      } else {
        setAddingNewBranch(true)
        setSelectedBranchId('')
      }
    }
  }

  const handleBranchChange = (value: string) => {
    setError(null)
    if (value === '__add_new_branch__') {
      setAddingNewBranch(true)
      setSelectedBranchId('')
    } else {
      setAddingNewBranch(false)
      setSelectedBranchId(value)
    }
  }

  const handleBranchLocationSelect = (loc: LocationData) => {
    setCustomBranchAddress(loc.address)
    setCustomBranchCoords({ lat: loc.lat, lng: loc.lng })
  }

  const handleHouseLocationSelect = (loc: LocationData) => {
    setHouseAddress(loc.address)
    setHouseCoords({ lat: loc.lat, lng: loc.lng })
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)

    const finalCompany = addingNewCompany ? customCompanyName.trim() : selectedCompany.trim()
    if (!finalCompany) {
      setError('Please select or enter your Company Name.')
      return
    }

    let finalBranchName = ''
    let finalBranchAddress = ''
    let finalBranchLat = 0
    let finalBranchLng = 0

    if (addingNewCompany || addingNewBranch || !selectedBranchId) {
      finalBranchName = customBranchName.trim() || 'Head Office / Main Branch'
      finalBranchAddress = customBranchAddress.trim()
      finalBranchLat = customBranchCoords.lat
      finalBranchLng = customBranchCoords.lng
    } else {
      const found = branches.find((b) => String(b.id) === selectedBranchId)
      if (found) {
        finalBranchName = found.branchName
        finalBranchAddress = found.branchAddress
        finalBranchLat = found.branchLat
        finalBranchLng = found.branchLng
      }
    }

    if (!finalBranchAddress) {
      setError('Please select or search for your Company Branch Location using Google Places.')
      return
    }
    if (!houseAddress.trim()) {
      setError('Please select or enter your House / Residential Pickup Location.')
      return
    }
    if (!staffName.trim()) {
      setError('Please enter your Full Name.')
      return
    }

    setSubmitting(true)
    try {
      const created = await routeSurveyService.submitSurvey({
        companyName: finalCompany,
        branchName: finalBranchName,
        branchAddress: finalBranchAddress,
        branchLat: finalBranchLat,
        branchLng: finalBranchLng,
        houseAddress: houseAddress.trim(),
        houseLat: houseCoords.lat,
        houseLng: houseCoords.lng,
        staffName: staffName.trim(),
        staffEmail: staffEmail.trim(),
        staffPhone: staffPhone.trim(),
        department: department.trim(),
        shiftWindow,
        returnTime,
        notes: notes.trim(),
      })
      setSubmittedSurvey(created)
      // Refresh branches so newly added company/branch is immediately available
      routeSurveyService.listBranches().then(setBranches).catch(() => {})
    } catch (err: any) {
      setError(err?.message || 'Unable to submit route survey. Please try again.')
    } finally {
      setSubmitting(false)
    }
  }

  const resetForm = () => {
    setSubmittedSurvey(null)
    setHouseAddress('')
    setHouseCoords({ lat: 0, lng: 0 })
    setStaffName('')
    setStaffEmail('')
    setStaffPhone('')
    setDepartment('')
    setNotes('')
    setError(null)
  }

  return (
    <div style={{ background: 'var(--color-nets-light)', minHeight: '100vh' }}>
      {/* Top Navy Header */}
      <section
        style={{
          background:
            'linear-gradient(135deg, var(--color-nets-navy-dark) 0%, var(--color-nets-navy) 100%)',
          color: '#FFFFFF',
          paddingTop: '7.5rem',
          paddingBottom: '3.5rem',
        }}
      >
        <div className="container-nets" style={{ maxWidth: '880px' }}>
          <Link
            to="/corporate"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.4rem',
              color: 'rgba(255,255,255,0.75)',
              fontSize: '0.8125rem',
              fontWeight: 600,
              marginBottom: '1.25rem',
            }}
          >
            <ArrowLeft size={14} /> Back to Corporate Portal
          </Link>
          <div className="overline-dark" style={{ marginBottom: '0.75rem' }}>
            NETS Staff Commuter Route Planning
          </div>
          <h1
            className="text-d3 fw-600"
            style={{ color: '#FFFFFF', marginBottom: '0.75rem', lineHeight: 1.15 }}
          >
            Corporate Staff Route Survey
          </h1>
          <p style={{ color: 'rgba(255,255,255,0.82)', fontSize: '0.9375rem', maxWidth: '640px' }}>
            Help us design your company’s dedicated staff shuttle corridors. Select your
            company branch and your residential pickup area below.
          </p>
        </div>
      </section>

      {/* Main Form Card */}
      <section style={{ paddingTop: '2.5rem', paddingBottom: '5rem' }}>
        <div className="container-nets" style={{ maxWidth: '880px' }}>
          <div
            style={{
              background: '#FFFFFF',
              border: '1px solid var(--color-nets-border)',
              borderRadius: 'var(--radius-sm)',
              boxShadow: 'var(--shadow-card-md)',
              padding: 'clamp(1.5rem, 4vw, 2.75rem)',
            }}
          >
            {submittedSurvey ? (
              <div style={{ textAlign: 'center', padding: '2rem 1rem' }}>
                <CheckCircle2
                  size={52}
                  color="var(--color-nets-success)"
                  style={{ margin: '0 auto 1rem' }}
                />
                <h2
                  style={{
                    fontSize: '1.625rem',
                    fontWeight: 700,
                    color: 'var(--color-nets-navy-dark)',
                    marginBottom: '0.5rem',
                  }}
                >
                  Route Survey Submitted
                </h2>
                <p
                  className="text-body-sm"
                  style={{
                    color: 'var(--color-nets-text-2)',
                    maxWidth: '520px',
                    margin: '0 auto 1.5rem',
                  }}
                >
                  Thank you, <strong>{submittedSurvey.staffName}</strong>. Your commute corridor
                  for <strong>{submittedSurvey.companyName}</strong> ({submittedSurvey.branchName})
                  has been logged for route engineering.
                </p>

                <div
                  style={{
                    background: 'var(--color-nets-light)',
                    border: '1px solid var(--color-nets-border)',
                    borderRadius: 'var(--radius-sm)',
                    padding: '1.25rem',
                    maxWidth: '520px',
                    margin: '0 auto 2rem',
                    textAlign: 'left',
                    fontSize: '0.875rem',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '0.5rem',
                  }}
                >
                  <div>
                    <strong>Reference:</strong> {submittedSurvey.surveyRef}
                  </div>
                  <div>
                    <strong>Branch:</strong> {submittedSurvey.branchAddress}
                  </div>
                  <div>
                    <strong>Pickup Area:</strong> {submittedSurvey.houseAddress}
                  </div>
                  <div>
                    <strong>Shift:</strong> {submittedSurvey.shiftWindow}
                  </div>
                </div>

                <button
                  type="button"
                  onClick={resetForm}
                  className="btn"
                  style={{ background: 'var(--color-nets-navy)', color: '#FFFFFF' }}
                >
                  Submit Another Staff Response
                </button>
              </div>
            ) : (
              <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '2rem' }}>
                {error && (
                  <div
                    style={{
                      background: 'var(--color-nets-red-10)',
                      borderLeft: '4px solid var(--color-nets-red)',
                      color: 'var(--color-nets-red)',
                      padding: '0.875rem 1rem',
                      borderRadius: 'var(--radius-sm)',
                      fontSize: '0.875rem',
                      fontWeight: 600,
                    }}
                  >
                    {error}
                  </div>
                )}

                {/* STEP 1: COMPANY & BRANCH */}
                <div>
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '0.5rem',
                      fontSize: '0.75rem',
                      fontWeight: 700,
                      letterSpacing: '0.12em',
                      textTransform: 'uppercase',
                      color: 'var(--color-nets-red)',
                      marginBottom: '0.5rem',
                    }}
                  >
                    <Building2 size={15} /> Step 1 · Company &amp; Office Branch
                  </div>
                  <h2 style={{ fontSize: '1.25rem', fontWeight: 700, marginBottom: '1rem' }}>
                    Where do you work?
                  </h2>

                  {loadingBranches ? (
                    <p style={{ fontSize: '0.875rem', color: 'var(--color-nets-text-2)' }}>
                      Loading registered corporate branches…
                    </p>
                  ) : (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                      {/* Company Selector */}
                      {companies.length > 0 && (
                        <div>
                          <label
                            style={{
                              display: 'block',
                              fontSize: '0.8125rem',
                              fontWeight: 700,
                              marginBottom: '0.4rem',
                            }}
                          >
                            Select Your Company *
                          </label>
                          <select
                            value={addingNewCompany ? '__add_new__' : selectedCompany}
                            onChange={(e) => handleCompanyChange(e.target.value)}
                            style={{
                              width: '100%',
                              padding: '0.75rem 0.9rem',
                              border: '1px solid var(--color-nets-border)',
                              borderRadius: 'var(--radius-sm)',
                              fontSize: '0.9375rem',
                              background: '#FFFFFF',
                            }}
                          >
                            <option value="">-- Choose your company --</option>
                            {companies.map((c) => (
                              <option key={c} value={c}>
                                {c}
                              </option>
                            ))}
                            <option value="__add_new__">+ My company is not listed (Add it)</option>
                          </select>
                        </div>
                      )}

                      {/* Add New Company Name */}
                      {addingNewCompany && (
                        <div>
                          <label
                            style={{
                              display: 'block',
                              fontSize: '0.8125rem',
                              fontWeight: 700,
                              marginBottom: '0.4rem',
                            }}
                          >
                            Company Name *
                          </label>
                          <input
                            type="text"
                            value={customCompanyName}
                            onChange={(e) => setCustomCompanyName(e.target.value)}
                            placeholder="e.g. Nigerian Bottling Company / IHS Towers"
                            style={{
                              width: '100%',
                              padding: '0.75rem 0.9rem',
                              border: '1px solid var(--color-nets-border)',
                              borderRadius: 'var(--radius-sm)',
                              fontSize: '0.9375rem',
                            }}
                          />
                        </div>
                      )}

                      {/* Branch Selector for existing company */}
                      {!addingNewCompany && selectedCompany && (
                        <div>
                          <div
                            style={{
                              display: 'flex',
                              justifyContent: 'space-between',
                              alignItems: 'center',
                              marginBottom: '0.4rem',
                            }}
                          >
                            <label style={{ fontSize: '0.8125rem', fontWeight: 700 }}>
                              Select Branch Location *
                            </label>
                            {!addingNewBranch && (
                              <button
                                type="button"
                                onClick={() => handleBranchChange('__add_new_branch__')}
                                style={{
                                  background: 'none',
                                  border: 'none',
                                  color: 'var(--color-nets-red)',
                                  fontSize: '0.75rem',
                                  fontWeight: 700,
                                  display: 'inline-flex',
                                  alignItems: 'center',
                                  gap: '0.25rem',
                                }}
                              >
                                <Plus size={13} /> Add another branch
                              </button>
                            )}
                          </div>
                          <select
                            value={addingNewBranch ? '__add_new_branch__' : selectedBranchId}
                            onChange={(e) => handleBranchChange(e.target.value)}
                            style={{
                              width: '100%',
                              padding: '0.75rem 0.9rem',
                              border: '1px solid var(--color-nets-border)',
                              borderRadius: 'var(--radius-sm)',
                              fontSize: '0.9375rem',
                              background: '#FFFFFF',
                            }}
                          >
                            {companyBranches.map((b) => (
                              <option key={b.id} value={String(b.id)}>
                                {b.branchName} — {b.branchAddress}
                              </option>
                            ))}
                            <option value="__add_new_branch__">+ Add a new branch location</option>
                          </select>
                        </div>
                      )}

                      {/* New Branch Name + Google Places Selector */}
                      {(addingNewCompany || addingNewBranch) && (
                        <div
                          style={{
                            background: 'var(--color-nets-light)',
                            border: '1px solid var(--color-nets-border)',
                            borderRadius: 'var(--radius-sm)',
                            padding: '1.25rem',
                            display: 'flex',
                            flexDirection: 'column',
                            gap: '1rem',
                          }}
                        >
                          <div>
                            <label
                              style={{
                                display: 'block',
                                fontSize: '0.8125rem',
                                fontWeight: 700,
                                marginBottom: '0.4rem',
                              }}
                            >
                              Branch Name / Site Label *
                            </label>
                            <input
                              type="text"
                              value={customBranchName}
                              onChange={(e) => setCustomBranchName(e.target.value)}
                              placeholder="e.g. Victoria Island HQ, Agbara Plant, Ikeja Branch"
                              style={{
                                width: '100%',
                                padding: '0.75rem 0.9rem',
                                border: '1px solid var(--color-nets-border)',
                                borderRadius: 'var(--radius-sm)',
                                fontSize: '0.9375rem',
                                background: '#FFFFFF',
                              }}
                            />
                          </div>

                          <div>
                            <label
                              style={{
                                display: 'block',
                                fontSize: '0.8125rem',
                                fontWeight: 700,
                                marginBottom: '0.4rem',
                              }}
                            >
                              Branch Street Address (Google Places) *
                            </label>
                            <GooglePlacesAutocomplete
                              id="corporate-branch-location"
                              value={customBranchAddress}
                              onChange={setCustomBranchAddress}
                              onLocationSelect={handleBranchLocationSelect}
                              placeholder="Search office / plant address via Google Maps..."
                              style={{
                                width: '100%',
                                padding: '0.75rem 0.9rem 0.75rem 2.5rem',
                                border: '1px solid var(--color-nets-border)',
                                borderRadius: 'var(--radius-sm)',
                                fontSize: '0.9375rem',
                                background: '#FFFFFF',
                              }}
                            />
                            {customBranchCoords.lat !== 0 && (
                              <div
                                style={{
                                  marginTop: '0.35rem',
                                  fontSize: '0.75rem',
                                  color: 'var(--color-nets-success)',
                                  display: 'flex',
                                  alignItems: 'center',
                                  gap: '0.3rem',
                                }}
                              >
                                <MapPin size={12} /> Verified coordinates:{' '}
                                {customBranchCoords.lat.toFixed(4)},{' '}
                                {customBranchCoords.lng.toFixed(4)}
                              </div>
                            )}
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                </div>

                {/* STEP 2: HOUSE LOCATION */}
                <div style={{ paddingTop: '1.5rem', borderTop: '1px solid var(--color-nets-border)' }}>
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '0.5rem',
                      fontSize: '0.75rem',
                      fontWeight: 700,
                      letterSpacing: '0.12em',
                      textTransform: 'uppercase',
                      color: 'var(--color-nets-navy)',
                      marginBottom: '0.5rem',
                    }}
                  >
                    <Home size={15} /> Step 2 · Residential Pickup Location
                  </div>
                  <h2 style={{ fontSize: '1.25rem', fontWeight: 700, marginBottom: '0.5rem' }}>
                    Where do you live / board from?
                  </h2>
                  <p className="text-body-sm" style={{ color: 'var(--color-nets-text-2)', marginBottom: '1rem' }}>
                    Search your estate, street, or nearest major bus-stop/junction using Google
                    Places so our route engineers can cluster pickups accurately.
                  </p>

                  <GooglePlacesAutocomplete
                    id="staff-house-location"
                    value={houseAddress}
                    onChange={setHouseAddress}
                    onLocationSelect={handleHouseLocationSelect}
                    placeholder="Search your home street, estate, or landmark..."
                    style={{
                      width: '100%',
                      padding: '0.8rem 0.95rem 0.8rem 2.5rem',
                      border: '1px solid var(--color-nets-border)',
                      borderRadius: 'var(--radius-sm)',
                      fontSize: '0.9375rem',
                      background: '#FFFFFF',
                    }}
                  />
                  {houseCoords.lat !== 0 && (
                    <div
                      style={{
                        marginTop: '0.4rem',
                        fontSize: '0.75rem',
                        color: 'var(--color-nets-success)',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '0.3rem',
                      }}
                    >
                      <MapPin size={12} /> Pinpoint captured: {houseCoords.lat.toFixed(4)},{' '}
                      {houseCoords.lng.toFixed(4)}
                    </div>
                  )}
                </div>

                {/* STEP 3: STAFF & SHIFT DETAILS */}
                <div style={{ paddingTop: '1.5rem', borderTop: '1px solid var(--color-nets-border)' }}>
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '0.5rem',
                      fontSize: '0.75rem',
                      fontWeight: 700,
                      letterSpacing: '0.12em',
                      textTransform: 'uppercase',
                      color: 'var(--color-nets-navy)',
                      marginBottom: '0.5rem',
                    }}
                  >
                    <Clock size={15} /> Step 3 · Staff &amp; Shift Details
                  </div>

                  <div
                    style={{
                      display: 'grid',
                      gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
                      gap: '1rem',
                      marginTop: '1rem',
                    }}
                  >
                    <div>
                      <label style={{ display: 'block', fontSize: '0.8125rem', fontWeight: 700, marginBottom: '0.35rem' }}>
                        Full Name *
                      </label>
                      <input
                        type="text"
                        required
                        value={staffName}
                        onChange={(e) => setStaffName(e.target.value)}
                        placeholder="Your full name"
                        style={{
                          width: '100%',
                          padding: '0.7rem 0.85rem',
                          border: '1px solid var(--color-nets-border)',
                          borderRadius: 'var(--radius-sm)',
                          fontSize: '0.9375rem',
                        }}
                      />
                    </div>

                    <div>
                      <label style={{ display: 'block', fontSize: '0.8125rem', fontWeight: 700, marginBottom: '0.35rem' }}>
                        Work Email
                      </label>
                      <input
                        type="email"
                        value={staffEmail}
                        onChange={(e) => setStaffEmail(e.target.value)}
                        placeholder="name@company.com"
                        style={{
                          width: '100%',
                          padding: '0.7rem 0.85rem',
                          border: '1px solid var(--color-nets-border)',
                          borderRadius: 'var(--radius-sm)',
                          fontSize: '0.9375rem',
                        }}
                      />
                    </div>

                    <div>
                      <label style={{ display: 'block', fontSize: '0.8125rem', fontWeight: 700, marginBottom: '0.35rem' }}>
                        Phone / WhatsApp
                      </label>
                      <input
                        type="tel"
                        value={staffPhone}
                        onChange={(e) => setStaffPhone(e.target.value)}
                        placeholder="+234 ..."
                        style={{
                          width: '100%',
                          padding: '0.7rem 0.85rem',
                          border: '1px solid var(--color-nets-border)',
                          borderRadius: 'var(--radius-sm)',
                          fontSize: '0.9375rem',
                        }}
                      />
                    </div>

                    <div>
                      <label style={{ display: 'block', fontSize: '0.8125rem', fontWeight: 700, marginBottom: '0.35rem' }}>
                        Department / Unit
                      </label>
                      <input
                        type="text"
                        value={department}
                        onChange={(e) => setDepartment(e.target.value)}
                        placeholder="e.g. Finance, Production, Retail"
                        style={{
                          width: '100%',
                          padding: '0.7rem 0.85rem',
                          border: '1px solid var(--color-nets-border)',
                          borderRadius: 'var(--radius-sm)',
                          fontSize: '0.9375rem',
                        }}
                      />
                    </div>

                    <div>
                      <label style={{ display: 'block', fontSize: '0.8125rem', fontWeight: 700, marginBottom: '0.35rem' }}>
                        Arrival / Shift Window
                      </label>
                      <select
                        value={shiftWindow}
                        onChange={(e) => setShiftWindow(e.target.value)}
                        style={{
                          width: '100%',
                          padding: '0.7rem 0.85rem',
                          border: '1px solid var(--color-nets-border)',
                          borderRadius: 'var(--radius-sm)',
                          fontSize: '0.9375rem',
                          background: '#FFFFFF',
                        }}
                      >
                        {SHIFT_OPTIONS.map((opt) => (
                          <option key={opt} value={opt}>
                            {opt}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label style={{ display: 'block', fontSize: '0.8125rem', fontWeight: 700, marginBottom: '0.35rem' }}>
                        Usual Closing / Return Time
                      </label>
                      <select
                        value={returnTime}
                        onChange={(e) => setReturnTime(e.target.value)}
                        style={{
                          width: '100%',
                          padding: '0.7rem 0.85rem',
                          border: '1px solid var(--color-nets-border)',
                          borderRadius: 'var(--radius-sm)',
                          fontSize: '0.9375rem',
                          background: '#FFFFFF',
                        }}
                      >
                        {RETURN_OPTIONS.map((opt) => (
                          <option key={opt} value={opt}>
                            {opt}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div style={{ marginTop: '1rem' }}>
                    <label style={{ display: 'block', fontSize: '0.8125rem', fontWeight: 700, marginBottom: '0.35rem' }}>
                      Landmark or Additional Notes (Optional)
                    </label>
                    <textarea
                      rows={2}
                      value={notes}
                      onChange={(e) => setNotes(e.target.value)}
                      placeholder="Nearest major junction, estate gate restriction, or hybrid work days..."
                      style={{
                        width: '100%',
                        padding: '0.7rem 0.85rem',
                        border: '1px solid var(--color-nets-border)',
                        borderRadius: 'var(--radius-sm)',
                        fontSize: '0.9375rem',
                        resize: 'vertical',
                      }}
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="btn btn-red"
                  style={{ width: '100%', padding: '1rem' }}
                >
                  {submitting ? 'Submitting Route Survey…' : 'Submit My Route Survey'}
                </button>
              </form>
            )}
          </div>
        </div>
      </section>
    </div>
  )
}
