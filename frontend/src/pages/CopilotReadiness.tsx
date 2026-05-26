import { useEffect, useState } from 'react';
import { Zap, RefreshCw, CheckCircle2, AlertTriangle, AlertCircle, ArrowRight } from 'lucide-react';
import { api } from '../api';

function ScoreBar({ score, label, desc, action }: any) {
  const color = score >= 80 ? '#10b981' : score >= 60 ? '#f59e0b' : '#ef4444';
  const status = score >= 80 ? 'good' : score >= 60 ? 'warning' : 'critical';
  const icon = score >= 80 ? <CheckCircle2 size={16} color="#10b981"/> : score >= 60 ? <AlertTriangle size={16} color="#f59e0b"/> : <AlertCircle size={16} color="#ef4444"/>;
  return (
    <div style={{padding:'16px 0',borderBottom:'1px solid var(--border)'}}>
      <div className="flex items-center justify-between" style={{marginBottom:8}}>
        <div className="flex items-center gap-2">
          {icon}
          <span style={{fontWeight:600,fontSize:13.5}}>{label}</span>
        </div>
        <span style={{fontWeight:800,fontSize:16,color}}>{score}%</span>
      </div>
      <div className="progress-bar" style={{marginBottom:6}}>
        <div className="progress-fill" style={{width:`${score}%`,background:color,transition:'width 1.2s ease'}}/>
      </div>
      <div style={{fontSize:12,color:'var(--text-muted)',marginBottom:4}}>{desc}</div>
      {status !== 'good' && <div style={{fontSize:12,color:color,fontWeight:500}}>→ {action}</div>}
    </div>
  );
}

export default function CopilotReadiness() {
  const [connections, setConnections] = useState<any[]>([]);
  const [selected, setSelected] = useState('');
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    api.getConnections().then(r => {
      const sp = r.data.filter((c: any) => c.type === 'sharepoint_online');
      setConnections(sp);
    });
  }, []);

  const load = async (id: string) => {
    setSelected(id); setLoading(true);
    try { const r = await api.copilotReadiness(id); setData(r.data); } catch {}
    setLoading(false);
  };

  const scoreColor = data ? (data.overall_score >= 75 ? '#10b981' : data.overall_score >= 50 ? '#f59e0b' : '#ef4444') : '#6366f1';

  return (
    <div className="animate-fade">
      <div className="page-header">
        <div>
          <h1 className="page-title">Copilot Readiness</h1>
          <p className="page-subtitle">Governance dashboard — score your tenant before enabling Microsoft Copilot</p>
        </div>
      </div>

      <div className="page-content">
        <div className="card card-pad mb-4">
          <div className="flex items-center gap-3">
            <select className="form-select" style={{flex:1}} value={selected} onChange={e => load(e.target.value)}>
              <option value="">Select SharePoint Online connection...</option>
              {connections.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
            {!connections.length && <span style={{fontSize:12,color:'var(--text-muted)'}}>Add a SharePoint Online connection first</span>}
          </div>
        </div>

        {loading && <div className="card card-pad" style={{textAlign:'center',padding:48}}>
          <Zap size={36} className="spinner" color="var(--accent)" style={{margin:'0 auto 12px'}}/>
          <p>Analyzing tenant governance...</p>
        </div>}

        {data && !loading && (
          <div style={{display:'flex',flexDirection:'column',gap:16}} className="animate-fade">
            {/* Hero Score */}
            <div className="card card-pad" style={{background:`linear-gradient(135deg,${scoreColor}12,${scoreColor}06)`,borderColor:`${scoreColor}22`}}>
              <div className="flex items-center gap-6">
                <div style={{textAlign:'center'}}>
                  <div style={{fontFamily:"'Plus Jakarta Sans',sans-serif",fontSize:56,fontWeight:900,color:scoreColor,lineHeight:1}}>{data.overall_score}</div>
                  <div style={{fontSize:13,color:'var(--text-muted)'}}>/100</div>
                </div>
                <div>
                  <div style={{fontFamily:"'Plus Jakarta Sans',sans-serif",fontWeight:800,fontSize:22,marginBottom:6}}>
                    {data.ready_for_copilot ? '✅ Ready for Copilot' : '⚠️ Not Ready for Copilot'}
                  </div>
                  <p style={{color:'var(--text-secondary)',fontSize:13,maxWidth:460}}>
                    {data.ready_for_copilot
                      ? 'Your tenant meets the baseline governance requirements for Microsoft Copilot deployment.'
                      : 'Address the items below before enabling Microsoft Copilot to prevent data exposure risks.'}
                  </p>
                </div>
              </div>
            </div>

            {/* Quick Wins */}
            {data.quick_wins?.length > 0 && (
              <div className="card card-pad" style={{borderColor:'rgba(245,158,11,0.3)',background:'rgba(245,158,11,0.03)'}}>
                <h3 style={{fontWeight:700,marginBottom:10}}>⚡ Quick Wins</h3>
                {data.quick_wins.map((w: string, i: number) => (
                  <div key={i} className="flex items-center gap-2" style={{padding:'6px 0',fontSize:13}}>
                    <ArrowRight size={14} color="var(--warning)"/>{w}
                  </div>
                ))}
              </div>
            )}

            {/* Dimensions */}
            <div className="card card-pad">
              <h3 style={{fontWeight:700,marginBottom:4}}>Governance Dimensions</h3>
              {data.dimensions?.map((d: any) => (
                <ScoreBar key={d.name} score={d.score} label={d.name} desc={d.description} action={d.action}/>
              ))}
            </div>

            <div style={{fontSize:12,color:'var(--text-muted)',textAlign:'center'}}>
              Assessed: {new Date(data.assessed_at).toLocaleString()} • Reassess after making changes
            </div>
          </div>
        )}

        {!selected && !loading && (
          <div className="card"><div className="empty-state">
            <Zap size={48}/>
            <h3>Select a SharePoint connection</h3>
            <p>NexGate will analyze your tenant governance across 6 dimensions</p>
          </div></div>
        )}
      </div>
    </div>
  );
}
