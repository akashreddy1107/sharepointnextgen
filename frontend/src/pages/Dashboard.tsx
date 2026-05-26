import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRightLeft, Link2, CheckCircle2, AlertCircle, Clock, Database, Zap, TrendingUp, Activity } from 'lucide-react';
import { api, formatBytes, timeAgo } from '../api';

export default function Dashboard() {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.dashboard().then(r => { setData(r.data); setLoading(false); })
      .catch(() => setLoading(false));
    const t = setInterval(() => api.dashboard().then(r => setData(r.data)), 5000);
    return () => clearInterval(t);
  }, []);

  const stats = data ? [
    { label: 'Total Jobs', value: data.total_jobs, icon: <ArrowRightLeft size={20}/>, color: '#6366f1', bg: 'rgba(99,102,241,0.1)' },
    { label: 'Running', value: data.running_jobs, icon: <Activity size={20}/>, color: '#3b82f6', bg: 'rgba(59,130,246,0.1)' },
    { label: 'Completed', value: data.completed_jobs, icon: <CheckCircle2 size={20}/>, color: '#10b981', bg: 'rgba(16,185,129,0.1)' },
    { label: 'Connections', value: data.total_connections, icon: <Link2 size={20}/>, color: '#8b5cf6', bg: 'rgba(139,92,246,0.1)' },
    { label: 'Data Moved', value: formatBytes(data.total_bytes_transferred), icon: <Database size={20}/>, color: '#f59e0b', bg: 'rgba(245,158,11,0.1)' },
    { label: 'Items Migrated', value: (data.total_items_migrated || 0).toLocaleString(), icon: <TrendingUp size={20}/>, color: '#ec4899', bg: 'rgba(236,72,153,0.1)' },
  ] : [];

  const statusBadge = (s: string) => <span className={`badge badge-${s}`}>{s}</span>;

  const riskBadge = (r: string) => <span className={`badge badge-${r}`}>{r}</span>;

  return (
    <div className="animate-fade">
      <div className="page-header">
        <div>
          <h1 className="page-title">Dashboard</h1>
          <p className="page-subtitle">Real-time overview of your migration operations</p>
        </div>
        <Link to="/jobs" className="btn btn-primary"><Zap size={15}/>New Migration</Link>
      </div>

      <div className="page-content">
        {/* Hero Banner */}
        <div className="card mb-4" style={{background:'linear-gradient(135deg,rgba(99,102,241,0.08),rgba(139,92,246,0.05))',borderColor:'rgba(99,102,241,0.15)'}}>
          <div className="card-pad flex items-center justify-between">
            <div>
              <h2 style={{fontFamily:"'Plus Jakarta Sans',sans-serif",fontWeight:800,fontSize:20,marginBottom:4}}>
                Welcome to NexGate 🚀
              </h2>
              <p style={{color:'var(--text-secondary)',fontSize:13.5}}>
                AI-powered SharePoint migration — smarter, faster, and completely free.
              </p>
            </div>
            <div style={{display:'flex',gap:8}}>
              <Link to="/advisor" className="btn btn-secondary btn-sm">AI Advisor</Link>
              <Link to="/connections" className="btn btn-primary btn-sm">Add Connection</Link>
            </div>
          </div>
        </div>

        {/* Stats */}
        <div className="stat-grid mb-4">
          {loading ? Array(6).fill(0).map((_,i) => (
            <div key={i} className="stat-card"><div className="skeleton" style={{height:80}}/></div>
          )) : stats.map(s => (
            <div key={s.label} className="stat-card animate-count">
              <div className="stat-icon" style={{background:s.bg,color:s.color}}>{s.icon}</div>
              <div className="stat-value">{s.value}</div>
              <div className="stat-label">{s.label}</div>
            </div>
          ))}
        </div>

        {/* Recent Jobs */}
        <div className="card">
          <div className="card-header">
            <h2 style={{fontWeight:700,fontSize:15}}>Recent Jobs</h2>
            <Link to="/jobs" className="btn btn-ghost btn-sm">View All →</Link>
          </div>
          <div className="card-body" style={{padding:0}}>
            {!data?.recent_jobs?.length ? (
              <div className="empty-state">
                <ArrowRightLeft size={40}/>
                <h3>No migrations yet</h3>
                <p>Create your first migration job to get started</p>
                <Link to="/jobs" className="btn btn-primary btn-sm">Create Job</Link>
              </div>
            ) : (
              <table className="data-table">
                <thead><tr>
                  <th>Name</th><th>Status</th><th>Progress</th><th>Risk</th><th>Created</th>
                </tr></thead>
                <tbody>
                  {data.recent_jobs.map((j: any) => (
                    <tr key={j.id}>
                      <td style={{fontWeight:600}}>{j.name}</td>
                      <td>{statusBadge(j.status)}</td>
                      <td style={{minWidth:140}}>
                        <div style={{display:'flex',alignItems:'center',gap:8}}>
                          <div className="progress-bar" style={{flex:1}}>
                            <div className="progress-fill" style={{width:`${j.progress_percent||0}%`}}/>
                          </div>
                          <span style={{fontSize:12,color:'var(--text-muted)',width:36}}>{j.progress_percent||0}%</span>
                        </div>
                      </td>
                      <td>{riskBadge(j.risk_overall||'low')}</td>
                      <td style={{color:'var(--text-muted)',fontSize:12}}>{timeAgo(j.created_at)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>

        {/* Feature Cards */}
        <div className="grid-3 mt-4">
          {[
            { icon:'🤖', title:'AI Advisor', desc:'Ask natural language questions about your migrations', link:'/advisor', color:'#6366f1' },
            { icon:'🛡️', title:'Risk Matrix', desc:'4-dimension auto-scoring with plain-English recommendations', link:'/risk', color:'#ef4444' },
            { icon:'🚀', title:'Copilot Ready', desc:'Governance dashboard before enabling Microsoft Copilot', link:'/copilot', color:'#f59e0b' },
          ].map(f => (
            <Link key={f.title} to={f.link} className="card" style={{textDecoration:'none',display:'block'}}>
              <div className="card-pad">
                <div style={{fontSize:28,marginBottom:10}}>{f.icon}</div>
                <h3 style={{fontWeight:700,fontSize:15,marginBottom:6,color:f.color}}>{f.title}</h3>
                <p style={{fontSize:13,color:'var(--text-secondary)',lineHeight:1.55}}>{f.desc}</p>
              </div>
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}
