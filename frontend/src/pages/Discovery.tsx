import React, { useState, useEffect } from 'react';
import { ShieldAlert, Server, Calendar, Users, FileText, Zap, Search, Loader } from 'lucide-react';
import { apiGet, apiPost } from '../api';
import { useToast } from '../App';

interface Site {
  name: string;
  url: string;
  type: string;
  size_gb: number;
  files: number;
  has_workflows: boolean;
  has_teams: boolean;
  permissions_complexity: string;
  last_activity: string;
}

interface Dependency {
  name: string;
  count: number;
  severity: string;
  action: string;
}

interface ScanResult {
  summary: {
    total_sites: number;
    total_libraries: number;
    total_files: number;
    total_size_gb: number;
    total_users: number;
    total_groups: number;
    teams_sites: number;
    external_users: number;
  };
  sites: Site[];
  dependencies: Dependency[];
  workflow_analysis: {
    sharepoint_designer: number;
    nintex: number;
    power_automate: number;
    total_workflows: number;
  };
  form_analysis: {
    infopath_forms: number;
    aspx_forms: number;
    power_apps_forms: number;
  };
  governance_summary: {
    broken_permissions: number;
    orphaned_groups: number;
    overshared_items: number;
    external_sharing_enabled: boolean;
  };
  migration_complexity: string;
  estimated_migration_days: number;
}

export default function Discovery() {
  const [connections, setConnections] = useState<any[]>([]);
  const [selectedConn, setSelectedConn] = useState<string>('');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<ScanResult | null>(null);
  const { toast } = useToast();

  useEffect(() => {
    apiGet('/api/connections')
      .then((res: any) => {
        setConnections(res);
        if (res.length > 0) setSelectedConn(res[0].id);
      })
      .catch(() => toast('error', 'Failed to load connections'));
  }, []);

  const handleScan = () => {
    if (!selectedConn) return;
    setLoading(true);
    setResult(null);
    apiGet(`/api/discovery/${selectedConn}`)
      .then((res: any) => {
        setResult(res);
        toast('success', 'Tenant discovery scan completed!');
      })
      .catch(() => toast('error', 'Failed to run discovery scan'))
      .finally(() => setLoading(false));
  };

  const getComplexityColor = (level: string) => {
    switch (level) {
      case 'very_high': return '#ef4444';
      case 'high': return '#f97316';
      case 'medium': return '#eab308';
      default: return '#10b981';
    }
  };

  return (
    <div className="page-container animate-fade-in">
      <div className="page-header" style={{ marginBottom: 24 }}>
        <div>
          <h1 className="page-title">Tenant Discovery Scan</h1>
          <p className="page-subtitle">Deep site topology and modernization dependency analyzer</p>
        </div>
      </div>

      <div className="card glass-card" style={{ padding: 24, marginBottom: 24 }}>
        <div style={{ display: 'flex', gap: 16, alignItems: 'center', flexWrap: 'wrap' }}>
          <div style={{ flex: 1, minWidth: 250 }}>
            <label style={{ display: 'block', fontSize: 12, fontWeight: 600, color: 'var(--text-muted)', marginBottom: 8 }}>Select Connection to Scan</label>
            <select
              value={selectedConn}
              onChange={(e) => setSelectedConn(e.target.value)}
              style={{ width: '100%', padding: '10px 14px', borderRadius: 8, border: '1px solid var(--border)', background: 'rgba(255,255,255,0.7)', fontSize: 14 }}
            >
              <option value="">-- Choose a Connection --</option>
              {connections.map(c => (
                <option key={c.id} value={c.id}>{c.name} ({c.type.toUpperCase()})</option>
              ))}
            </select>
          </div>
          <button
            onClick={handleScan}
            disabled={loading || !selectedConn}
            className="btn btn-primary"
            style={{ display: 'flex', alignItems: 'center', gap: 8, alignSelf: 'flex-end', height: 42 }}
          >
            {loading ? <Loader className="animate-spin" size={16} /> : <Search size={16} />}
            {loading ? 'Scanning Tenant...' : 'Run Discovery Scan'}
          </button>
        </div>
      </div>

      {loading && (
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', minHeight: 300 }}>
          <Loader className="animate-spin" size={48} color="var(--primary)" style={{ marginBottom: 16 }} />
          <h3 style={{ margin: 0, color: 'var(--text)' }}>Scanning Enterprise Tenant</h3>
          <p style={{ margin: '8px 0 0 0', color: 'var(--text-muted)', fontSize: 14 }}>Mapping sites, scanning permissions, and detecting legacy workflows...</p>
        </div>
      )}

      {result && (
        <div className="animate-fade-in">
          {/* Summary stats */}
          <div className="stats-grid" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 16, marginBottom: 24 }}>
            <div className="stat-card">
              <span className="stat-label">Total Sites</span>
              <span className="stat-value">{result.summary.total_sites}</span>
            </div>
            <div className="stat-card">
              <span className="stat-label">Document Libs</span>
              <span className="stat-value">{result.summary.total_libraries}</span>
            </div>
            <div className="stat-card">
              <span className="stat-label">Total Files</span>
              <span className="stat-value">{result.summary.total_files.toLocaleString()}</span>
            </div>
            <div className="stat-card">
              <span className="stat-label">Data Size</span>
              <span className="stat-value">{result.summary.total_size_gb} GB</span>
            </div>
            <div className="stat-card">
              <span className="stat-label">Users / Groups</span>
              <span className="stat-value">{result.summary.total_users} / {result.summary.total_groups}</span>
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 24, marginBottom: 24 }}>
            {/* Complexity & Recommendations Card */}
            <div className="card glass-card" style={{ padding: 24 }}>
              <h3 style={{ marginTop: 0, marginBottom: 16, display: 'flex', alignItems: 'center', gap: 8 }}>
                <Zap size={20} color="var(--accent)" /> Complexity Assessment
              </h3>
              <div style={{ display: 'flex', alignItems: 'center', gap: 24, marginBottom: 20 }}>
                <div style={{
                  padding: '12px 24px',
                  borderRadius: 12,
                  background: getComplexityColor(result.migration_complexity) + '15',
                  color: getComplexityColor(result.migration_complexity),
                  fontWeight: 'bold',
                  fontSize: 20,
                  textTransform: 'uppercase',
                  border: `1px solid ${getComplexityColor(result.migration_complexity)}30`
                }}>
                  {result.migration_complexity.replace('_', ' ')}
                </div>
                <div>
                  <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>Estimated Migration Time</div>
                  <div style={{ fontSize: 18, fontWeight: 700 }}>~{result.estimated_migration_days} Days</div>
                </div>
              </div>

              <h4 style={{ marginBottom: 10 }}>Modernization Checklist</h4>
              <ul style={{ paddingLeft: 20, margin: 0, display: 'flex', flexDirection: 'column', gap: 8 }}>
                <li>{result.workflow_analysis.total_workflows} Legacy Workflows detected ({result.workflow_analysis.sharepoint_designer} SPD, {result.workflow_analysis.nintex} Nintex)</li>
                <li>{result.form_analysis.infopath_forms} legacy InfoPath forms need conversion</li>
                <li>{result.governance_summary.broken_permissions} Broken permission inheritance chains</li>
                <li>{result.summary.teams_sites} Teams-connected modern sites mapped</li>
              </ul>
            </div>

            {/* Dependency Mapping Card */}
            <div className="card glass-card" style={{ padding: 24 }}>
              <h3 style={{ marginTop: 0, marginBottom: 16, display: 'flex', alignItems: 'center', gap: 8 }}>
                <ShieldAlert size={20} color="var(--primary)" /> Dependency & Risk Alerts
              </h3>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                {result.dependencies.map((dep, idx) => (
                  <div key={idx} style={{ display: 'flex', justifyContent: 'space-between', padding: '10px 14px', borderRadius: 8, background: 'rgba(255,255,255,0.4)', border: '1px solid var(--border)' }}>
                    <div>
                      <div style={{ fontWeight: 600, fontSize: 14 }}>{dep.name}</div>
                      <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>Action: {dep.action}</div>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <span style={{ fontSize: 14, fontWeight: 700 }}>{dep.count}</span>
                      <span style={{
                        fontSize: 10,
                        padding: '2px 6px',
                        borderRadius: 4,
                        background: dep.severity === 'critical' ? '#fee2e2' : dep.severity === 'high' ? '#ffedd5' : '#fef9c3',
                        color: dep.severity === 'critical' ? '#ef4444' : dep.severity === 'high' ? '#f97316' : '#ca8a04',
                        fontWeight: 'bold'
                      }}>{dep.severity.toUpperCase()}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Top Sites Mapped */}
          <div className="card glass-card" style={{ padding: 24 }}>
            <h3 style={{ marginTop: 0, marginBottom: 16 }}>Detected Sites</h3>
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 14 }}>
                <thead>
                  <tr style={{ borderBottom: '1px solid var(--border)', textAlign: 'left' }}>
                    <th style={{ padding: '12px 8px', color: 'var(--text-muted)' }}>Site Name</th>
                    <th style={{ padding: '12px 8px', color: 'var(--text-muted)' }}>URL</th>
                    <th style={{ padding: '12px 8px', color: 'var(--text-muted)' }}>Type</th>
                    <th style={{ padding: '12px 8px', color: 'var(--text-muted)' }}>Size (GB)</th>
                    <th style={{ padding: '12px 8px', color: 'var(--text-muted)' }}>Files</th>
                    <th style={{ padding: '12px 8px', color: 'var(--text-muted)' }}>Permissions</th>
                    <th style={{ padding: '12px 8px', color: 'var(--text-muted)' }}>Integrations</th>
                  </tr>
                </thead>
                <tbody>
                  {result.sites.map((site, idx) => (
                    <tr key={idx} style={{ borderBottom: '1px solid var(--border)' }}>
                      <td style={{ padding: '12px 8px', fontWeight: 600 }}>{site.name}</td>
                      <td style={{ padding: '12px 8px', color: 'var(--text-muted)', fontSize: 12 }}>{site.url}</td>
                      <td style={{ padding: '12px 8px' }}>
                        <span style={{ fontSize: 11, background: '#f1f5f9', padding: '3px 8px', borderRadius: 4 }}>
                          {site.type.toUpperCase()}
                        </span>
                      </td>
                      <td style={{ padding: '12px 8px' }}>{site.size_gb} GB</td>
                      <td style={{ padding: '12px 8px' }}>{site.files.toLocaleString()}</td>
                      <td style={{ padding: '12px 8px' }}>
                        <span style={{
                          color: site.permissions_complexity === 'high' ? '#ef4444' : site.permissions_complexity === 'medium' ? '#f97316' : '#10b981',
                          fontWeight: 600, fontSize: 12
                        }}>
                          {site.permissions_complexity.toUpperCase()}
                        </span>
                      </td>
                      <td style={{ padding: '12px 8px' }}>
                        <div style={{ display: 'flex', gap: 6 }}>
                          {site.has_workflows && <span title="Has Legacy Workflows" style={{ background: '#fee2e2', color: '#ef4444', fontSize: 10, padding: '2px 5px', borderRadius: 3, fontWeight: 'bold' }}>WF</span>}
                          {site.has_teams && <span title="Linked to Teams" style={{ background: '#e0e7ff', color: '#6366f1', fontSize: 10, padding: '2px 5px', borderRadius: 3, fontWeight: 'bold' }}>MS Teams</span>}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
