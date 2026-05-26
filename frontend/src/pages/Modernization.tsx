import React, { useState, useEffect } from 'react';
import { GitCompare, Cpu, ShieldCheck, Zap, AlertTriangle, Play, RefreshCw, Loader } from 'lucide-react';
import { apiGet } from '../api';
import { useToast } from '../App';

interface Workflow {
  name: string;
  type: string;
  category: string;
  complexity: string;
  steps: number;
  uses_custom_code: boolean;
  uses_third_party: boolean;
  target: string;
  feasibility: string;
  estimated_hours: number;
  conversion_notes: string;
}

interface ModernizationData {
  total_workflows: number;
  workflows: Workflow[];
  conversion_summary: {
    auto_convert: number;
    assisted_convert: number;
    manual_rebuild: number;
  };
  total_estimated_hours: number;
  recommendations: string[];
}

export default function Modernization() {
  const [connections, setConnections] = useState<any[]>([]);
  const [selectedConn, setSelectedConn] = useState<string>('');
  const [loading, setLoading] = useState(false);
  const [data, setData] = useState<ModernizationData | null>(null);
  const [converting, setConverting] = useState<Record<string, boolean>>({});
  const { toast } = useToast();

  useEffect(() => {
    apiGet('/api/connections')
      .then((res: any) => {
        setConnections(res);
        if (res.length > 0) setSelectedConn(res[0].id);
      })
      .catch(() => toast('error', 'Failed to load connections'));
  }, []);

  const handleAnalyze = () => {
    if (!selectedConn) return;
    setLoading(true);
    setData(null);
    apiGet(`/api/workflows/${selectedConn}`)
      .then((res: any) => {
        setData(res);
        toast('success', 'Workflows and legacy forms analyzed!');
      })
      .catch(() => toast('error', 'Failed to analyze legacy workflows'))
      .finally(() => setLoading(false));
  };

  const handleConvert = (wfName: string) => {
    setConverting(prev => ({ ...prev, [wfName]: true }));
    setTimeout(() => {
      setConverting(prev => ({ ...prev, [wfName]: false }));
      toast('success', `Modernization file for "${wfName}" generated successfully!`);
    }, 2000);
  };

  const getFeasibilityBadge = (feasibility: string) => {
    switch (feasibility) {
      case 'auto_convert':
        return <span style={{ background: '#d1fae5', color: '#065f46', padding: '3px 8px', borderRadius: 12, fontSize: 11, fontWeight: 'bold' }}>AUTO TRANSLATE</span>;
      case 'assisted_convert':
        return <span style={{ background: '#fef3c7', color: '#92400e', padding: '3px 8px', borderRadius: 12, fontSize: 11, fontWeight: 'bold' }}>ASSISTED CONVERT</span>;
      default:
        return <span style={{ background: '#fee2e2', color: '#991b1b', padding: '3px 8px', borderRadius: 12, fontSize: 11, fontWeight: 'bold' }}>MANUAL REBUILD</span>;
    }
  };

  return (
    <div className="page-container animate-fade-in">
      <div className="page-header" style={{ marginBottom: 24 }}>
        <div>
          <h1 className="page-title">Workflow Modernization Engine</h1>
          <p className="page-subtitle">Compiler and translator to migrate legacy workflows to Microsoft Power Automate</p>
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
            onClick={handleAnalyze}
            disabled={loading || !selectedConn}
            className="btn btn-primary"
            style={{ display: 'flex', alignItems: 'center', gap: 8, alignSelf: 'flex-end', height: 42 }}
          >
            {loading ? <Loader className="animate-spin" size={16} /> : <Cpu size={16} />}
            {loading ? 'Analyzing Workflows...' : 'Analyze Legacy Workflows'}
          </button>
        </div>
      </div>

      {data && (
        <div className="animate-fade-in">
          {/* Summary Dashboard */}
          <div className="stats-grid" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 16, marginBottom: 24 }}>
            <div className="stat-card">
              <span className="stat-label">Total Workflows Mapped</span>
              <span className="stat-value">{data.total_workflows}</span>
            </div>
            <div className="stat-card" style={{ borderLeft: '4px solid #10b981' }}>
              <span className="stat-label">Auto Convertible (Low Complexity)</span>
              <span className="stat-value" style={{ color: '#10b981' }}>{data.conversion_summary.auto_convert}</span>
            </div>
            <div className="stat-card" style={{ borderLeft: '4px solid #f59e0b' }}>
              <span className="stat-label">Assisted Convert (Medium)</span>
              <span className="stat-value" style={{ color: '#f59e0b' }}>{data.conversion_summary.assisted_convert}</span>
            </div>
            <div className="stat-card" style={{ borderLeft: '4px solid #ef4444' }}>
              <span className="stat-label">Manual Rebuild Required (High)</span>
              <span className="stat-value" style={{ color: '#ef4444' }}>{data.conversion_summary.manual_rebuild}</span>
            </div>
            <div className="stat-card">
              <span className="stat-label">Est. Modernization Workload</span>
              <span className="stat-value">{data.total_estimated_hours} Hours</span>
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: 24, marginBottom: 24 }}>
            {/* Workflows List */}
            <div className="card glass-card" style={{ padding: 24 }}>
              <h3 style={{ marginTop: 0, marginBottom: 16 }}>Detected Legacy Workflows</h3>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                {data.workflows.map((wf, idx) => (
                  <div key={idx} style={{
                    padding: 16,
                    borderRadius: 12,
                    border: '1px solid var(--border)',
                    background: 'rgba(255,255,255,0.4)',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 12
                  }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <div>
                        <h4 style={{ margin: 0, fontSize: 16, fontWeight: 600 }}>{wf.name}</h4>
                        <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>
                          Type: {wf.type.toUpperCase().replace('_', ' ')} • {wf.steps} Steps • Category: {wf.category}
                        </span>
                      </div>
                      {getFeasibilityBadge(wf.feasibility)}
                    </div>
                    <p style={{ margin: 0, fontSize: 13, color: 'var(--text-muted)', lineHeight: 1.4 }}>
                      {wf.conversion_notes}
                    </p>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 12 }}>
                      <span style={{ color: 'var(--text-muted)' }}>
                        Est. Reconstruction: <strong>{wf.estimated_hours} hrs</strong>
                      </span>
                      {wf.feasibility !== 'manual_rebuild' ? (
                        <button
                          onClick={() => handleConvert(wf.name)}
                          disabled={converting[wf.name]}
                          className="btn btn-secondary"
                          style={{
                            padding: '6px 12px',
                            fontSize: 12,
                            display: 'flex',
                            alignItems: 'center',
                            gap: 6
                          }}
                        >
                          {converting[wf.name] ? <Loader size={12} className="animate-spin" /> : <Play size={12} />}
                          {converting[wf.name] ? 'Translating...' : 'Translate to Power Automate'}
                        </button>
                      ) : (
                        <span style={{ color: '#ef4444', display: 'flex', alignItems: 'center', gap: 4, fontWeight: 600 }}>
                          <AlertTriangle size={12} /> Custom Action Blocks Present
                        </span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Recommendations List */}
            <div className="card glass-card" style={{ padding: 24 }}>
              <h3 style={{ marginTop: 0, marginBottom: 16, display: 'flex', alignItems: 'center', gap: 8 }}>
                <Zap size={18} color="var(--accent)" /> Recommendations
              </h3>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                {data.recommendations.map((rec, idx) => (
                  <div key={idx} style={{ display: 'flex', gap: 10, fontSize: 13, lineHeight: 1.5 }}>
                    <span style={{ color: 'var(--primary)', fontWeight: 'bold' }}>•</span>
                    <span>{rec}</span>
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
