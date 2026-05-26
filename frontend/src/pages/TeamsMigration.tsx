import React, { useState, useEffect } from 'react';
import { Users, ShieldAlert, CheckCircle, Cpu, Loader, AlertTriangle } from 'lucide-react';
import { apiGet } from '../api';
import { useToast } from '../App';

interface Team {
  name: string;
  type: string;
  channels: number;
  members: number;
  guests: number;
  has_planner: boolean;
  has_onenote: boolean;
  has_apps: boolean;
  sharepoint_site: string;
  messages_30d: number;
  files_count: number;
  migration_complexity: string;
  dependencies: string[];
}

interface TeamsData {
  total_teams: number;
  teams: Team[];
  migration_order: string[];
  key_risks: string[];
  estimated_days: number;
}

export default function TeamsMigration() {
  const [connections, setConnections] = useState<any[]>([]);
  const [selectedConn, setSelectedConn] = useState<string>('');
  const [loading, setLoading] = useState(false);
  const [data, setData] = useState<TeamsData | null>(null);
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
    apiGet(`/api/teams/${selectedConn}`)
      .then((res: any) => {
        setData(res);
        toast('success', 'Teams topology analysis completed!');
      })
      .catch(() => toast('error', 'Failed to analyze Teams topology'))
      .finally(() => setLoading(false));
  };

  const getComplexityStyle = (complexity: string) => {
    switch (complexity) {
      case 'high': return { color: '#ef4444', label: 'HIGH COMPLEXITY' };
      case 'medium': return { color: '#f97316', label: 'MEDIUM COMPLEXITY' };
      default: return { color: '#10b981', label: 'LOW COMPLEXITY' };
    }
  };

  return (
    <div className="page-container animate-fade-in">
      <div className="page-header" style={{ marginBottom: 24 }}>
        <div>
          <h1 className="page-title">Teams Migration Intelligence</h1>
          <p className="page-subtitle">Map MS Teams topology, channels, chats, guest users, and dependencies</p>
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
            {loading ? <Loader className="animate-spin" size={16} /> : <Users size={16} />}
            {loading ? 'Analyzing Teams...' : 'Analyze Teams Topology'}
          </button>
        </div>
      </div>

      {data && (
        <div className="animate-fade-in">
          {/* Top Info metrics */}
          <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap', marginBottom: 24 }}>
            <div className="stat-card" style={{ flex: 1, minWidth: 180 }}>
              <span className="stat-label">Total Teams Detected</span>
              <span className="stat-value">{data.total_teams}</span>
            </div>
            <div className="stat-card" style={{ flex: 1, minWidth: 180 }}>
              <span className="stat-label">Est. Teams Transition Time</span>
              <span className="stat-value">~{data.estimated_days} Days</span>
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '2.5fr 1.5fr', gap: 24, marginBottom: 24 }}>
            {/* Teams mapping */}
            <div className="card glass-card" style={{ padding: 24 }}>
              <h3 style={{ marginTop: 0, marginBottom: 16 }}>Mapped MS Teams</h3>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                {data.teams.map((team, idx) => (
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
                        <h4 style={{ margin: 0, fontSize: 16, fontWeight: 600 }}>{team.name}</h4>
                        <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>
                          Type: {team.type.toUpperCase()} • SharePoint: <code>{team.sharepoint_site}</code>
                        </span>
                      </div>
                      <span style={{
                        fontSize: 10,
                        padding: '3px 8px',
                        borderRadius: 4,
                        background: getComplexityStyle(team.migration_complexity).color + '15',
                        color: getComplexityStyle(team.migration_complexity).color,
                        fontWeight: 'bold',
                        border: `1px solid ${getComplexityStyle(team.migration_complexity).color}30`
                      }}>
                        {getComplexityStyle(team.migration_complexity).label}
                      </span>
                    </div>

                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 8, fontSize: 12 }}>
                      <div>
                        <span style={{ color: 'var(--text-muted)' }}>Channels:</span> <strong>{team.channels}</strong>
                      </div>
                      <div>
                        <span style={{ color: 'var(--text-muted)' }}>Members:</span> <strong>{team.members}</strong>
                      </div>
                      <div>
                        <span style={{ color: 'var(--text-muted)' }}>Guests:</span> <strong>{team.guests}</strong>
                      </div>
                      <div>
                        <span style={{ color: 'var(--text-muted)' }}>Files Mapped:</span> <strong>{team.files_count}</strong>
                      </div>
                    </div>

                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, fontSize: 11 }}>
                      {team.has_planner && <span style={{ background: '#e0f2fe', color: '#0369a1', padding: '2px 6px', borderRadius: 4 }}>Planner Board</span>}
                      {team.has_onenote && <span style={{ background: '#f5f3ff', color: '#6d28d9', padding: '2px 6px', borderRadius: 4 }}>OneNote Shared</span>}
                      {team.has_apps && <span style={{ background: '#fdf2f8', color: '#be185d', padding: '2px 6px', borderRadius: 4 }}>Custom Tab Apps</span>}
                      {team.dependencies.map((dep, dIdx) => (
                        <span key={dIdx} style={{ background: '#f1f5f9', color: '#475569', padding: '2px 6px', borderRadius: 4 }}>{dep}</span>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Recommended Transition Sequence & Risks */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
              <div className="card glass-card" style={{ padding: 24 }}>
                <h3 style={{ marginTop: 0, marginBottom: 16, display: 'flex', alignItems: 'center', gap: 8 }}>
                  <Cpu size={18} color="var(--primary)" /> Migration Queue Order
                </h3>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                  {data.migration_order.map((tName, idx) => (
                    <div key={idx} style={{ display: 'flex', alignItems: 'center', gap: 10, fontSize: 13 }}>
                      <span style={{
                        width: 20, height: 20, borderRadius: '50%',
                        background: 'var(--primary)', color: 'white',
                        display: 'flex', alignItems: 'center', justifyContent: 'center',
                        fontSize: 10, fontWeight: 'bold'
                      }}>{idx + 1}</span>
                      <span>{tName}</span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="card glass-card" style={{ padding: 24 }}>
                <h3 style={{ marginTop: 0, marginBottom: 16, display: 'flex', alignItems: 'center', gap: 8 }}>
                  <AlertTriangle size={18} color="#ef4444" /> Topology Risk Warnings
                </h3>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                  {data.key_risks.map((risk, idx) => (
                    <div key={idx} style={{ display: 'flex', gap: 8, fontSize: 12, lineHeight: 1.4 }}>
                      <span style={{ color: '#ef4444', fontWeight: 'bold' }}>⚠️</span>
                      <span>{risk}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
