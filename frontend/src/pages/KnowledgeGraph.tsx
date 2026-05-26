import React, { useState, useEffect } from 'react';
import { Share2, Network, HelpCircle, Layers, Server, ShieldCheck, UserCheck } from 'lucide-react';
import { apiGet } from '../api';
import { useToast } from '../App';

interface Node {
  id: string;
  type: string;
  label: string;
  color: string;
}

interface Edge {
  source: string;
  target: string;
  label: string;
}

interface GraphData {
  nodes: Node[];
  edges: Edge[];
  stats: {
    total_nodes: number;
    total_edges: number;
    entity_types: Record<string, number>;
  };
}

export default function KnowledgeGraph() {
  const [connections, setConnections] = useState<any[]>([]);
  const [selectedConn, setSelectedConn] = useState<string>('');
  const [loading, setLoading] = useState(false);
  const [data, setData] = useState<GraphData | null>(null);
  const { toast } = useToast();

  useEffect(() => {
    apiGet('/api/connections')
      .then((res: any) => {
        setConnections(res);
        if (res.length > 0) setSelectedConn(res[0].id);
      })
      .catch(() => toast('error', 'Failed to load connections'));
  }, []);

  const handleFetchGraph = () => {
    if (!selectedConn) return;
    setLoading(true);
    setData(null);
    apiGet(`/api/knowledge-graph/${selectedConn}`)
      .then((res: any) => {
        setData(res);
        toast('success', 'Tenant relationship topology built!');
      })
      .catch(() => toast('error', 'Failed to build topology map'))
      .finally(() => setLoading(false));
  };

  const getIcon = (type: string) => {
    switch (type) {
      case 'site': return <Server size={14} />;
      case 'library': return <Layers size={14} />;
      case 'user': return <UserCheck size={14} />;
      case 'group': return <ShieldCheck size={14} />;
      default: return <Network size={14} />;
    }
  };

  return (
    <div className="page-container animate-fade-in">
      <div className="page-header" style={{ marginBottom: 24 }}>
        <div>
          <h1 className="page-title">Enterprise Topology Knowledge Graph</h1>
          <p className="page-subtitle">Mapping relationships between users, groups, permissions, sites, and workflows</p>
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
            onClick={handleFetchGraph}
            disabled={loading || !selectedConn}
            className="btn btn-primary"
            style={{ display: 'flex', alignItems: 'center', gap: 8, alignSelf: 'flex-end', height: 42 }}
          >
            {loading ? 'Building Graph...' : 'Build Relationship Graph'}
          </button>
        </div>
      </div>

      {data && (
        <div className="animate-fade-in">
          {/* Stats Bar */}
          <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap', marginBottom: 24 }}>
            <div className="stat-card" style={{ flex: 1, minWidth: 150 }}>
              <span className="stat-label">Total Entities (Nodes)</span>
              <span className="stat-value">{data.stats.total_nodes}</span>
            </div>
            <div className="stat-card" style={{ flex: 1, minWidth: 150 }}>
              <span className="stat-label">Total Links (Edges)</span>
              <span className="stat-value">{data.stats.total_edges}</span>
            </div>
            {Object.entries(data.stats.entity_types).map(([type, count]) => (
              <div key={type} className="stat-card" style={{ flex: 1, minWidth: 120 }}>
                <span className="stat-label">{type.toUpperCase()} Nodes</span>
                <span className="stat-value" style={{ fontSize: 18 }}>{count}</span>
              </div>
            ))}
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: 24 }}>
            {/* Visual network layout representation using CSS Flex/Grid topology nodes */}
            <div className="card glass-card" style={{ padding: 24, minHeight: 400, position: 'relative', overflow: 'hidden', background: '#0f172a', color: 'white' }}>
              <h3 style={{ margin: '0 0 16px 0', color: 'white', display: 'flex', alignItems: 'center', gap: 8 }}>
                <Share2 size={18} /> Network Topology Layout
              </h3>
              
              <div style={{
                display: 'flex',
                flexWrap: 'wrap',
                gap: 12,
                justifyContent: 'center',
                alignItems: 'center',
                padding: 20,
                background: 'rgba(255,255,255,0.03)',
                borderRadius: 16,
                border: '1px solid rgba(255,255,255,0.1)'
              }}>
                {data.nodes.map((node) => (
                  <div key={node.id} style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 6,
                    padding: '8px 12px',
                    borderRadius: 30,
                    background: node.color + '20',
                    border: `1px solid ${node.color}`,
                    color: node.color,
                    fontSize: 12,
                    fontWeight: 600,
                    cursor: 'pointer',
                    boxShadow: `0 0 10px ${node.color}20`
                  }}>
                    {getIcon(node.type)}
                    {node.label}
                  </div>
                ))}
              </div>

              <div style={{ marginTop: 24, padding: 12, borderRadius: 8, background: 'rgba(255,255,255,0.05)', fontSize: 12, color: '#94a3b8' }}>
                <div style={{ fontWeight: 600, color: 'white', marginBottom: 4 }}>Relationships Mapped:</div>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 8 }}>
                  {data.edges.slice(0, 10).map((edge, idx) => (
                    <div key={idx}>
                      <code>{edge.source.split('_')[0]}</code> ➔ <strong>{edge.label}</strong> ➔ <code>{edge.target.split('_')[0]}</code>
                    </div>
                  ))}
                  {data.edges.length > 10 && <div>+ {data.edges.length - 10} more relationships...</div>}
                </div>
              </div>
            </div>

            {/* Entity Details list */}
            <div className="card glass-card" style={{ padding: 24 }}>
              <h3 style={{ margin: '0 0 16px 0' }}>Topology Guide</h3>
              <p style={{ fontSize: 13, color: 'var(--text-muted)', lineHeight: 1.5, marginBottom: 20 }}>
                This knowledge graph maps explicit permissions and cross-links across your tenant. Moving libraries containing files linked to users who are members of other custom groups is analyzed here.
              </p>
              
              <h4 style={{ marginBottom: 10 }}>Entity Color Code</h4>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13 }}>
                  <span style={{ width: 12, height: 12, borderRadius: '50%', background: '#6366f1' }}></span>
                  <strong>Sites</strong> — SharePoint Site collections
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13 }}>
                  <span style={{ width: 12, height: 12, borderRadius: '50%', background: '#3b82f6' }}></span>
                  <strong>Libraries</strong> — Document libraries
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13 }}>
                  <span style={{ width: 12, height: 12, borderRadius: '50%', background: '#10b981' }}></span>
                  <strong>Users</strong> — Individual identities
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13 }}>
                  <span style={{ width: 12, height: 12, borderRadius: '50%', background: '#f59e0b' }}></span>
                  <strong>Groups</strong> — Azure AD / SharePoint Groups
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13 }}>
                  <span style={{ width: 12, height: 12, borderRadius: '50%', background: '#ef4444' }}></span>
                  <strong>Workflows</strong> — SPD / Nintex processes
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
