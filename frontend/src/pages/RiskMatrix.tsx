import { useEffect, useState } from 'react';
import { ShieldAlert, RefreshCw } from 'lucide-react';
import { api } from '../api';
import { RadarChart, PolarGrid, PolarAngleAxis, Radar, ResponsiveContainer, Tooltip } from 'recharts';

function RiskGauge({ score, label }: { score: number; label: string }) {
  const color = score > 75 ? '#ef4444' : score > 50 ? '#f59e0b' : score > 25 ? '#3b82f6' : '#10b981';
  const level = score > 75 ? 'CRITICAL' : score > 50 ? 'HIGH' : score > 25 ? 'MEDIUM' : 'LOW';
  const r = 36, circ = 2 * Math.PI * r;
  const dash = (score / 100) * circ;
  return (
    <div className="card card-pad" style={{textAlign:'center'}}>
      <svg width={100} height={100} style={{margin:'0 auto 10px'}}>
        <circle cx={50} cy={50} r={r} fill="none" stroke="rgba(99,102,241,0.1)" strokeWidth={8}/>
        <circle cx={50} cy={50} r={r} fill="none" stroke={color} strokeWidth={8}
          strokeDasharray={`${dash} ${circ}`} strokeLinecap="round"
          transform="rotate(-90 50 50)" style={{transition:'stroke-dasharray 1s ease'}}/>
        <text x={50} y={54} textAnchor="middle" style={{fontSize:18,fontWeight:800,fill:color}}>{Math.round(score)}</text>
      </svg>
      <div style={{fontWeight:700,fontSize:13,marginBottom:4}}>{label}</div>
      <span className={`badge badge-${level.toLowerCase()}`}>{level}</span>
    </div>
  );
}

export default function RiskMatrix() {
  const [jobs, setJobs] = useState<any[]>([]);
  const [selected, setSelected] = useState('');
  const [risk, setRisk] = useState<any>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => { api.getJobs().then(r => setJobs(r.data)); }, []);

  const load = async (id: string) => {
    setSelected(id); setLoading(true);
    try { const r = await api.getRisk(id); setRisk(r.data); } catch {}
    setLoading(false);
  };

  const radarData = risk ? [
    { subject: 'Permissions', A: risk.permission_loss },
    { subject: 'Integrity', A: risk.data_integrity },
    { subject: 'Downtime', A: risk.downtime },
    { subject: 'Power Automate', A: risk.power_automate_compat },
  ] : [];

  return (
    <div className="animate-fade">
      <div className="page-header">
        <div>
          <h1 className="page-title">AI Risk Matrix</h1>
          <p className="page-subtitle">4-dimension auto-scoring with plain-English recommendations</p>
        </div>
      </div>

      <div className="page-content">
        <div className="card card-pad mb-4">
          <div className="flex items-center gap-3">
            <select className="form-select" style={{flex:1}} value={selected} onChange={e => load(e.target.value)}>
              <option value="">Select a job to analyze...</option>
              {jobs.map(j => <option key={j.id} value={j.id}>{j.name} — {j.risk_overall} risk</option>)}
            </select>
            {selected && <button className="btn btn-secondary btn-sm" onClick={() => load(selected)}>
              <RefreshCw size={14}/>Refresh
            </button>}
          </div>
        </div>

        {loading && <div className="card card-pad" style={{textAlign:'center',padding:48}}>
          <RefreshCw size={36} className="spinner" color="var(--accent)" style={{margin:'0 auto 12px'}}/>
          <p style={{color:'var(--text-secondary)'}}>Calculating risk scores...</p>
        </div>}

        {risk && !loading && (
          <div style={{display:'flex',flexDirection:'column',gap:16}} className="animate-fade">
            {/* Overall */}
            <div className="card card-pad flex items-center gap-4">
              <ShieldAlert size={36} color={risk.overall_level==='critical'?'#dc2626':risk.overall_level==='high'?'#ef4444':risk.overall_level==='medium'?'#f59e0b':'#10b981'}/>
              <div>
                <div style={{fontSize:13,color:'var(--text-muted)',marginBottom:4}}>Overall Risk Score</div>
                <div style={{fontFamily:"'Plus Jakarta Sans',sans-serif",fontSize:28,fontWeight:800}}>{Math.round(risk.overall)}/100</div>
              </div>
              <span className={`badge badge-${risk.overall_level}`} style={{fontSize:13,padding:'6px 14px',marginLeft:'auto'}}>{risk.overall_level.toUpperCase()}</span>
            </div>

            {/* 4 gauges */}
            <div className="grid-2" style={{gridTemplateColumns:'repeat(4,1fr)'}}>
              <RiskGauge score={risk.permission_loss} label="Permission Loss"/>
              <RiskGauge score={risk.data_integrity} label="Data Integrity"/>
              <RiskGauge score={risk.downtime} label="Downtime"/>
              <RiskGauge score={risk.power_automate_compat} label="Power Automate"/>
            </div>

            {/* Radar */}
            <div className="card card-pad">
              <h3 style={{fontWeight:700,marginBottom:16}}>Risk Radar</h3>
              <ResponsiveContainer width="100%" height={260}>
                <RadarChart data={radarData}>
                  <PolarGrid stroke="rgba(99,102,241,0.15)"/>
                  <PolarAngleAxis dataKey="subject" tick={{fontSize:12,fill:'var(--text-secondary)'}}/>
                  <Radar name="Risk" dataKey="A" stroke="var(--accent)" fill="var(--accent)" fillOpacity={0.18}/>
                  <Tooltip formatter={(v: any) => [`${Math.round(v)}/100`,'Score']}/>
                </RadarChart>
              </ResponsiveContainer>
            </div>

            {/* Recommendations */}
            <div className="card card-pad">
              <h3 style={{fontWeight:700,marginBottom:12}}>AI Recommendations</h3>
              {risk.recommendations?.map((r: string, i: number) => (
                <div key={i} style={{padding:'10px 0',borderBottom:'1px solid var(--border)',display:'flex',gap:10,alignItems:'flex-start'}}>
                  <span style={{marginTop:2,flexShrink:0}}>{r.startsWith('CRITICAL')?'🔴':r.startsWith('HIGH')?'🟠':'🟡'}</span>
                  <span style={{fontSize:13}}>{r}</span>
                </div>
              ))}
            </div>
          </div>
        )}

        {!selected && !loading && (
          <div className="card"><div className="empty-state">
            <ShieldAlert size={48}/>
            <h3>Select a job to analyze</h3>
            <p>AI will score it across 4 risk dimensions with actionable recommendations</p>
          </div></div>
        )}
      </div>
    </div>
  );
}
