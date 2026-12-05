// ============================================================================
// NETS Admin — Corporate Staff Route Surveys & QR Portal Generator
// ============================================================================
import { useEffect, useMemo, useState } from 'react'
import {
  Search,
  RefreshCw,
  ArrowUpDown,
  Trash2,
  MapPin,
  Building2,
  Users,
  FileSpreadsheet,
} from 'lucide-react'
import {
  routeSurveyService,
  type StaffRouteSurvey,
} from '../../services/routeSurveyService'

type SortField =
  | 'createdAt'
  | 'companyName'
  | 'branchName'
  | 'houseAddress'
  | 'staffName'
  | 'shiftWindow'

export function RouteSurveysPage() {
  const [surveys, setSurveys] = useState<StaffRouteSurvey[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  // Filters & Sorting
  const [search, setSearch] = useState('')
  const [companyFilter, setCompanyFilter] = useState('all')
  const [branchFilter, setBranchFilter] = useState('all')
  const [sortField, setSortField] = useState<SortField>('createdAt')
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('desc')

  const loadSurveys = async () => {
    setLoading(true)
    setError(null)
    try {
      const list = await routeSurveyService.listSurveys()
      setSurveys(list)
    } catch (err: any) {
      setError(err?.message || 'Failed to load route survey submissions')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadSurveys()
  }, [])

  const companies = useMemo(
    () => Array.from(new Set(surveys.map((s) => s.companyName))).sort((a, b) => a.localeCompare(b)),
    [surveys]
  )

  const branches = useMemo(() => {
    const pool =
      companyFilter === 'all'
        ? surveys
        : surveys.filter((s) => s.companyName === companyFilter)
    return Array.from(new Set(pool.map((s) => s.branchName || s.branchAddress))).sort((a, b) =>
      a.localeCompare(b)
    )
  }, [surveys, companyFilter])

  const filteredAndSorted = useMemo(() => {
    const q = search.trim().toLowerCase()
    const filtered = surveys.filter((s) => {
      if (companyFilter !== 'all' && s.companyName !== companyFilter) return false
      if (branchFilter !== 'all' && (s.branchName || s.branchAddress) !== branchFilter) return false
      if (!q) return true
      return (
        s.companyName.toLowerCase().includes(q) ||
        s.branchName.toLowerCase().includes(q) ||
        s.branchAddress.toLowerCase().includes(q) ||
        s.houseAddress.toLowerCase().includes(q) ||
        s.staffName.toLowerCase().includes(q) ||
        (s.department || '').toLowerCase().includes(q)
      )
    })

    return [...filtered].sort((a, b) => {
      let cmp = 0
      if (sortField === 'createdAt') {
        cmp = new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()
      } else {
        cmp = (a[sortField] || '').localeCompare(b[sortField] || '')
      }
      return sortDir === 'asc' ? cmp : -cmp
    })
  }, [surveys, companyFilter, branchFilter, search, sortField, sortDir])

  const handleSort = (field: SortField) => {
    if (sortField === field) {
      setSortDir((prev) => (prev === 'asc' ? 'desc' : 'asc'))
    } else {
      setSortField(field)
      setSortDir(field === 'createdAt' ? 'desc' : 'asc')
    }
  }

  const handleDelete = async (id: number) => {
    if (!window.confirm('Delete this staff route survey entry?')) return
    try {
      await routeSurveyService.deleteSurvey(id)
      setSurveys((prev) => prev.filter((s) => s.id !== id))
    } catch (err: any) {
      alert(err?.message || 'Failed to delete entry')
    }
  }

  const handleExportCsv = () => {
    const headers = [
      'Ref',
      'Company',
      'Branch Name',
      'Branch Address',
      'Branch Lat',
      'Branch Lng',
      'House Address',
      'House Lat',
      'House Lng',
      'Staff Name',
      'Email',
      'Phone',
      'Department',
      'Shift Window',
      'Return Time',
      'Notes',
      'Submitted At',
    ]
    const escape = (val: unknown) => `"${String(val ?? '').replace(/"/g, '""')}"`
    const rows = filteredAndSorted.map((s) => [
      s.surveyRef,
      s.companyName,
      s.branchName,
      s.branchAddress,
      s.branchLat,
      s.branchLng,
      s.houseAddress,
      s.houseLat,
      s.houseLng,
      s.staffName,
      s.staffEmail,
      s.staffPhone,
      s.department,
      s.shiftWindow,
      s.returnTime,
      s.notes,
      s.createdAt,
    ])
    const csv = [headers.map(escape).join(','), ...rows.map((r) => r.map(escape).join(','))].join('\n')
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `nets-staff-route-surveys-${new Date().toISOString().slice(0, 10)}.csv`
    a.click()
    URL.revokeObjectURL(url)
  }

  return (
    <div style={{ padding: '1.5rem', display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
      {/* Header */}
      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: '1rem',
        }}
      >
        <div>
          <h1 style={{ fontSize: '1.5rem', fontWeight: 700, margin: 0 }}>
            Corporate Staff Route Surveys
          </h1>
          <p style={{ fontSize: '0.875rem', color: 'var(--adm-text-2, #6B7280)', marginTop: '0.25rem' }}>
            Collect employee commute origins and office branches to engineer shuttle corridors.
          </p>
        </div>

        <div style={{ display: 'flex', gap: '0.625rem', flexWrap: 'wrap' }}>
          <button
            onClick={loadSurveys}
            className="admin-btn admin-btn-ghost"
            style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem' }}
          >
            <RefreshCw size={15} /> Refresh
          </button>
          <button
            onClick={handleExportCsv}
            disabled={filteredAndSorted.length === 0}
            className="admin-btn admin-btn-primary"
            style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem' }}
          >
            <FileSpreadsheet size={15} /> Export CSV ({filteredAndSorted.length})
          </button>
        </div>
      </div>

      {/* KPIs */}
      <div
        className="admin-card"
        style={{
          padding: '1.25rem',
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
          gap: '1rem',
        }}
      >
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', fontSize: '0.75rem', color: '#6B7280', fontWeight: 600 }}>
            <Users size={14} /> Responses
          </div>
          <div style={{ fontSize: '1.75rem', fontWeight: 700, marginTop: '0.25rem' }}>
            {surveys.length}
          </div>
        </div>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', fontSize: '0.75rem', color: '#6B7280', fontWeight: 600 }}>
            <Building2 size={14} /> Companies
          </div>
          <div style={{ fontSize: '1.75rem', fontWeight: 700, marginTop: '0.25rem' }}>
            {companies.length}
          </div>
        </div>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', fontSize: '0.75rem', color: '#6B7280', fontWeight: 600 }}>
            <MapPin size={14} /> Branches
          </div>
          <div style={{ fontSize: '1.75rem', fontWeight: 700, marginTop: '0.25rem' }}>
            {Array.from(new Set(surveys.map((s) => `${s.companyName}|${s.branchName}`))).length}
          </div>
        </div>
      </div>

      {/* Filters Bar */}
      <div
        className="admin-card"
        style={{
          padding: '1rem 1.25rem',
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
          gap: '0.75rem',
        }}
      >
        <div style={{ position: 'relative' }}>
          <Search
            size={15}
            style={{ position: 'absolute', left: '0.75rem', top: '50%', transform: 'translateY(-50%)', color: '#9CA3AF' }}
          />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search staff, house area, branch..."
            style={{
              width: '100%',
              padding: '0.55rem 0.75rem 0.55rem 2.25rem',
              border: '1px solid #D1D5DB',
              borderRadius: '4px',
              fontSize: '0.875rem',
            }}
          />
        </div>

        <select
          value={companyFilter}
          onChange={(e) => {
            setCompanyFilter(e.target.value)
            setBranchFilter('all')
          }}
          style={{
            padding: '0.55rem 0.75rem',
            border: '1px solid #D1D5DB',
            borderRadius: '4px',
            fontSize: '0.875rem',
            background: '#FFFFFF',
          }}
        >
          <option value="all">All Companies ({companies.length})</option>
          {companies.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>

        <select
          value={branchFilter}
          onChange={(e) => setBranchFilter(e.target.value)}
          style={{
            padding: '0.55rem 0.75rem',
            border: '1px solid #D1D5DB',
            borderRadius: '4px',
            fontSize: '0.875rem',
            background: '#FFFFFF',
          }}
        >
          <option value="all">All Branch Locations ({branches.length})</option>
          {branches.map((b) => (
            <option key={b} value={b}>
              {b}
            </option>
          ))}
        </select>
      </div>

      {/* Results Table */}
      <div className="admin-card" style={{ overflowX: 'auto' }}>
        {error ? (
          <div style={{ padding: '2rem', color: '#DC2626', fontSize: '0.875rem' }}>{error}</div>
        ) : loading ? (
          <div style={{ padding: '2.5rem', textAlign: 'center', color: '#6B7280', fontSize: '0.875rem' }}>
            Loading staff route survey responses…
          </div>
        ) : filteredAndSorted.length === 0 ? (
          <div style={{ padding: '2.5rem', textAlign: 'center', color: '#6B7280', fontSize: '0.875rem' }}>
            No route survey responses match your current filters.
          </div>
        ) : (
          <table style={{ width: '100%', borderCollapse: 'collapse', minWidth: '900px' }}>
            <thead>
              <tr style={{ background: '#F9FAFB', borderBottom: '1px solid #E5E7EB', textAlign: 'left' }}>
                {(
                  [
                    ['companyName', 'Company'],
                    ['branchName', 'Branch Location'],
                    ['houseAddress', 'House / Pickup Location'],
                    ['staffName', 'Staff'],
                    ['shiftWindow', 'Shift & Return'],
                    ['createdAt', 'Submitted'],
                  ] as [SortField, string][]
                ).map(([field, label]) => (
                  <th key={field} style={{ padding: '0.85rem 1rem', fontSize: '0.75rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em', color: '#374151' }}>
                    <button
                      type="button"
                      onClick={() => handleSort(field)}
                      style={{
                        background: 'none',
                        border: 'none',
                        padding: 0,
                        font: 'inherit',
                        color: 'inherit',
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '0.3rem',
                        cursor: 'pointer',
                      }}
                    >
                      {label}
                      <ArrowUpDown size={13} color={sortField === field ? '#1A1FA8' : '#9CA3AF'} />
                    </button>
                  </th>
                ))}
                <th style={{ padding: '0.85rem 1rem', fontSize: '0.75rem', fontWeight: 700, textAlign: 'right' }}>
                  Action
                </th>
              </tr>
            </thead>
            <tbody>
              {filteredAndSorted.map((s) => (
                <tr key={s.id} style={{ borderBottom: '1px solid #E5E7EB', fontSize: '0.875rem' }}>
                  <td style={{ padding: '0.9rem 1rem', fontWeight: 700, color: '#0D1060' }}>
                    {s.companyName}
                    {s.department && (
                      <div style={{ fontSize: '0.75rem', fontWeight: 400, color: '#6B7280' }}>
                        {s.department}
                      </div>
                    )}
                  </td>
                  <td style={{ padding: '0.9rem 1rem' }}>
                    <div style={{ fontWeight: 600 }}>{s.branchName}</div>
                    <div style={{ fontSize: '0.75rem', color: '#6B7280' }}>{s.branchAddress}</div>
                  </td>
                  <td style={{ padding: '0.9rem 1rem' }}>
                    <div>{s.houseAddress}</div>
                    {s.houseLat !== 0 && (
                      <div style={{ fontSize: '0.7rem', color: '#16A34A' }}>
                        {s.houseLat.toFixed(4)}, {s.houseLng.toFixed(4)}
                      </div>
                    )}
                  </td>
                  <td style={{ padding: '0.9rem 1rem' }}>
                    <div style={{ fontWeight: 600 }}>{s.staffName}</div>
                    <div style={{ fontSize: '0.75rem', color: '#6B7280' }}>
                      {[s.staffPhone, s.staffEmail].filter(Boolean).join(' · ') || '—'}
                    </div>
                  </td>
                  <td style={{ padding: '0.9rem 1rem' }}>
                    <div>{s.shiftWindow || '—'}</div>
                    {s.returnTime && (
                      <div style={{ fontSize: '0.75rem', color: '#6B7280' }}>
                        Return: {s.returnTime}
                      </div>
                    )}
                  </td>
                  <td style={{ padding: '0.9rem 1rem', fontSize: '0.8125rem', color: '#6B7280' }}>
                    {new Date(s.createdAt).toLocaleDateString('en-NG', {
                      day: 'numeric',
                      month: 'short',
                      year: 'numeric',
                    })}
                  </td>
                  <td style={{ padding: '0.9rem 1rem', textAlign: 'right' }}>
                    <button
                      type="button"
                      onClick={() => handleDelete(s.id)}
                      title="Delete response"
                      style={{
                        background: 'none',
                        border: 'none',
                        color: '#DC2626',
                        padding: '0.35rem',
                        cursor: 'pointer',
                      }}
                    >
                      <Trash2 size={15} />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  )
}
