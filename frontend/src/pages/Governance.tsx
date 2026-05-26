import React, { useState, useEffect } from 'react';
import { ShieldCheck, ShieldAlert, AlertCircle, AlertTriangle, CheckCircle, HelpCircle, Loader } from 'lucide-react';
import { apiGet } from '../api';
import { useToast } from '../App';

interface Issue {
  category: string;
  severity: string;
  count: number;
  description: string;
  action: string;
}

interface ComplianceCheck {
  name: string;
  status: string;
  detail: string;
}

interface GovernanceData {
  scanned_at: string;
  overall_risk_score: number;
  overall_risk_level: string;
  issues: Issue[];
  compliance_checks: ComplianceCheck[];
  immediate_actions: string[];
  pre_migration_checklist: string[];
}

export default function Governance() {
  const [connections, setConnections] = useState<any[]>([]);
  const [selectedConn, setSelectedConn] = useState<string>('');
  const [loading, setLoading] = useState(false);
  const [data, setData] = useState<GovernanceData | null>(null);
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
    setData(null);
    apiGet(`/api/governance/${selectedConn}`)
      .then((res: any) => {
        setData(res);
        toast('success', 'Governance compliance scan complete!');
      })
      .catch(() => toast('error', 'Failed to run governance scan'))
      .finally(() => setLoading(false));
  };

  const getRiskLevelColor = (level: string) => {
    switch (level) {
      case 'critical': return '#ef4444';
      case 'high': return '#f97316';
      case 'medium': return '#eab308';
      default: return '#10b981';
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'pass': return <CheckCircle size={16} color="#10b981" />;
      case 'warning': return <AlertTriangle size={16} color="#f97316" />;
      default: return <AlertCircle size={16} color="#ef4444" />;
    }
  };

  return (
    <div className="page-container animate-fade-in">
      <div className="page-header" style={{ marginBottom: 24 }}>
        <div>
          <h1 className="page-title">Governance & Compliance Audit</h1>
          <p className="page-subtitle">Scan for broad sharing, sensitivity labels, external access, and access leaks before migrating</p>
        </div>
      </div>

      <div className="card glass-card" style={{ padding: 24, marginBottom: 24 }}>
        <div style={{ display: 'flex', gap: 16, alignItems: 'center', flexWrap: 'wrap' }}>
          <div style={{ flex: 1, minWidth: 250 }}>
            <label style={{ display: 'block', fontSize: 12, fontWeight: 600, color: 'var(--text-muted)', marginBottom: 8 }}>Select Connection</label>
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
            {loading ? <Loader className="animate-spin" size={16} /> : <ShieldCheck size={16} />}
            {loading ? 'Auditing Governance...' : 'Run Governance Audit'}
          </button>
        </div>
      </div>

      {data && (
        <div className="animate-fade-in">
          {/* Main Risk Dashboard */}
          <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 2.8fr', gap: 24, marginBottom: 24 }}>
            {/* Risk Gauge Card */}
            <div className="card glass-card" style={{ padding: 24, textAlign: 'center', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}>
              <h3 style={{ margin: '0 0 16px 0', alignSelf: 'flex-start' }}>Overall Risk Score</h3>
              
              <div style={{ position: 'relative', width: 140, height: 140, marginBottom: 16 }}>
                <svg viewBox="0 0 100 100" style={{ width: '100%', height: '100%', transform: 'rotate(-90deg)' }}>
                  <circle cx="50" cy="50" r="40" fill="none" stroke="rgba(0,0,0,0.05)" strokeWidth="8" />
                  <circle cx="50" cy="50" r="40" fill="none"
                    stroke={getRiskLevelColor(data.overall_risk_level)}
                    strokeWidth="8"
                    strokeDasharray="251.2"
                    strokeDashoffset={251.2 - (251.2 * data.overall_risk_score) / 100}
                    strokeLinecap="round"
                    style={{ transition: 'stroke-dashoffset 1s ease-in-out' }}
                  />
                </svg>
                <div style={{ position: 'absolute', top: '50%', left: '50%', transform: 'translate(-50%, -50%)', display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
                  <span style={{ fontSize: 32, fontWeight: 800, color: 'var(--text)' }}>{data.overall_risk_score}</span>
                  <span style={{ fontSize: 10, textTransform: 'uppercase', color: getRiskLevelColor(data.overall_risk_level), fontWeight: 'bold' }}>
                    {data.overall_risk_level}
                  </span>
                </div>
              </div>
              
              <div style={{ fontSize: 13, color: 'var(--text-muted)', lineHeight: 1.4 }}>
                Governance risk based on exposure score, guest memberships, and PII presence.
              </div>
            </div>

            {/* Compliance Matrix Table */}
            <div className="card glass-card" style={{ padding: 24 }}>
              <h3 style={{ marginTop: 0, marginBottom: 16 }}>Policy Compliance Status</h3>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                {data.compliance_checks.map((check, idx) => (
                  <div key={idx} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '12px 16px', borderRadius: 8, background: 'rgba(255,255,255,0.4)', border: '1px solid var(--border)' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                      {getStatusIcon(check.status)}
                      <div>
                        <div style={{ fontWeight: 600, fontSize: 14 }}>{check.name}</div>
                        <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>{check.detail}</div>
                      </div>
                    </div>
                    <span style={{
                      fontSize: 10,
                      fontWeight: 'bold',
                      color: check.status === 'pass' ? '#10b981' : check.status === 'warning' ? '#f97316' : '#ef4444',
                      textTransform: 'uppercase'
                    }}>{check.status}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '2.5fr 1.5fr', gap: 24 }}>
            {/* Risk Issues List */}
            <div className="card glass-card" style={{ padding: 24 }}>
              <h3 style={{ marginTop: 0, marginBottom: 16 }}>Detected Governance Violations</h3>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                {data.issues.map((issue, idx) => (
                  <div key={idx} style={{
                    padding: 16,
                    borderRadius: 12,
                    border: '1px solid var(--border)',
                    background: 'rgba(255,255,255,0.4)',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 8
                  }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <span style={{ fontWeight: 700, color: 'var(--text)' }}>{issue.category}</span>
                      <span style={{
                        fontSize: 10,
                        padding: '2px 6px',
                        borderRadius: 4,
                        background: issue.severity === 'critical' ? '#fee2e2' : issue.severity === 'high' ? '#ffedd5' : '#fef9c3',
                        color: issue.severity === 'critical' ? '#ef4444' : issue.severity === 'high' ? '#f97316' : '#ca8a04',
                        fontWeight: 'bold'
                      }}>{issue.severity.toUpperCase()}</span>
                    </div>
                    <p style={{ margin: 0, fontSize: 13, color: 'var(--text-muted)' }}>{issue.description}</p>
                    <div style={{ fontSize: 12, borderTop: '1px dashed var(--border)', paddingTop: 8, marginTop: 4, color: 'var(--primary)' }}>
                      <strong>Remediation:</strong> {issue.action}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Pre-Migration Action Checklist */}
            <div className="card glass-card" style={{ padding: 24 }}>
              <h3 style={{ marginTop: 0, marginBottom: 16, display: 'flex', alignItems: 'center', gap: 8 }}>
                <ShieldAlert size={18} color="var(--accent)" /> Pre-Migration Actions
              </h3>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                {data.pre_migration_checklist.map((item, idx) => (
                  <div key={idx} style={{ display: 'flex', gap: 10, fontSize: 13, lineHeight: 1.5 }}>
                    <span style={{ color: 'var(--primary)', fontWeight: 'bold' }}>✓</span>
                    <span>{item}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
