import { useEffect, useState } from 'react';
import { ScanLine, Play, CheckCircle2, AlertTriangle, AlertCircle, Info, Clock, FileX2 } from 'lucide-react';
import { api } from '../api';
import { useToast } from '../App';

const SEV_ICON: any = {
  high: <AlertCircle size={16} color="#ef4444"/>,
  medium: <AlertTriangle size={16} color="#f59e0b"/>,
  low: <Info size={16} color="#3b82f6"/>,
};

export default function PreScan() {
  const [jobs, setJobs] = useState<any[]>([]);
  const [selected, setSelected] = useState('');
  const [scanning, setScanning] = useState(false);
  const [result, setResult] = useState<any>(null);
  const { toast } = useToast();

  useEffect(() => { api.getJobs().then(r => setJobs(r.data)); }, []);

  const scan = async () => {
    if (!selected) { toast('error', 'Select a job first'); return; }
    setScanning(true); setResult(null);
    try {
      const r = await api.runPrescan(selected);
      setResult(r.data); toast('success', 'Pre-scan complete!');
    } catch { toast('error', 'Scan failed'); }
    setScanning(false);
  };

  return (
    <div className="animate-fade">
      <div className="page-header">
        <div>
          <h1 className="page-title">Smart Pre-Scan</h1>
          <p className="page-subtitle">AI-powered analysis before a single byte moves</p>
        </div>
      </div>

      <div className="page-content">
        <div className="card card-pad mb-4">
          <div className="flex items-center gap-3">
            <select className="form-select" style={{flex:1}} value={selected} onChange={e => setSelected(e.target.value)}>
              <option value="">Select a migration job to scan...</option>
              {jobs.map(j => <option key={j.id} value={j.id}>{j.name}</option>)}
            </select>
            <button className="btn btn-primary" onClick={scan} disabled={scanning||!selected}>
              {scanning ? <><ScanLine size={15} className="spinner"/>Scanning...</> : <><ScanLine size={15}/>Run Pre-Scan</>}
            </button>
          </div>
          <p className="form-hint mt-2">Pre-scan detects duplicates, broken permissions, Power Automate incompatibilities, and suggests the optimal migration window.</p>
        </div>

        {scanning && (
          <div className="card card-pad" style={{textAlign:'center',padding:48}}>
            <ScanLine size={40} className="spinner" color="var(--accent)" style={{margin:'0 auto 16px'}}/>
            <h3 style={{fontWeight:700,marginBottom:8}}>Scanning source...</h3>
            <p style={{color:'var(--text-secondary)',fontSize:13}}>Analyzing files, permissions, metadata, and Power Automate flows</p>
          </div>
        )}

        {result && !scanning && (
          <div className="animate-fade" style={{display:'flex',flexDirection:'column',gap:16}}>
            {/* Summary Stats */}
            <div className="stat-grid">
              {[
                { label:'Total Files', value: result.total_files?.toLocaleString(), icon:<FileX2 size={18}/>, color:'#6366f1', bg:'rgba(99,102,241,0.1)' },
                { label:'Total Size', value: `${result.total_size_gb} GB`, icon:<ScanLine size={18}/>, color:'#3b82f6', bg:'rgba(59,130,246,0.1)' },
                { label:'Duplicates', value: result.duplicates, icon:<AlertTriangle size={18}/>, color:'#f59e0b', bg:'rgba(245,158,11,0.1)' },
                { label:'Permission Issues', value: result.permission_issues, icon:<AlertCircle size={18}/>, color:'#ef4444', bg:'rgba(239,68,68,0.1)' },
                { label:'PA Incompatible', value: result.pa_incompatible_flows, icon:<AlertCircle size={18}/>, color:'#dc2626', bg:'rgba(220,38,38,0.1)' },
                { label:'Est. Transfer', value: `${result.estimated_transfer_gb} GB`, icon:<CheckCircle2 size={18}/>, color:'#10b981', bg:'rgba(16,185,129,0.1)' },
              ].map(s => (
                <div key={s.label} className="stat-card animate-count">
                  <div className="stat-icon" style={{background:s.bg,color:s.color}}>{s.icon}</div>
                  <div className="stat-value" style={{fontSize:22}}>{s.value}</div>
                  <div className="stat-label">{s.label}</div>
                </div>
              ))}
            </div>

            {/* Issues */}
            {result.issues?.length > 0 && (
              <div className="card">
                <div className="card-header"><h3 style={{fontWeight:700}}>Issues Found ({result.issue_count})</h3></div>
                <div className="card-body" style={{display:'flex',flexDirection:'column',gap:10}}>
                  {result.issues.map((issue: any, i: number) => (
                    <div key={i} className="flex items-center gap-12" style={{padding:'10px 14px',background:'rgba(99,102,241,0.03)',borderRadius:10,border:'1px solid var(--border)'}}>
                      {SEV_ICON[issue.severity]}
                      <div style={{flex:1}}>
                        <div style={{fontWeight:600,fontSize:13}}>{issue.message}</div>
                        <span className={`badge badge-${issue.severity}`} style={{marginTop:4}}>{issue.severity}</span>
                      </div>
                      <div style={{fontWeight:700,color:'var(--text-primary)'}}>{issue.count}</div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Recommendations */}
            <div className="card card-pad">
              <h3 style={{fontWeight:700,marginBottom:12}}>AI Recommendations</h3>
              {result.recommendations?.map((r: string, i: number) => (
                <div key={i} className="flex items-center gap-3" style={{padding:'8px 0',borderBottom:'1px solid var(--border)'}}>
                  <CheckCircle2 size={15} color="var(--success)"/>
                  <span style={{fontSize:13}}>{r}</span>
                </div>
              ))}
            </div>

            {/* Optimal Window */}
            <div className="card card-pad flex items-center gap-4">
              <Clock size={32} color="var(--accent)" style={{flexShrink:0}}/>
              <div>
                <div style={{fontWeight:700,marginBottom:2}}>Optimal Migration Window</div>
                <div style={{color:'var(--accent)',fontWeight:600}}>{result.optimal_migration_window}</div>
                <div style={{fontSize:12,color:'var(--text-muted)'}}>Peak usage: {result.peak_usage_hours}</div>
              </div>
            </div>

            {/* Risk Matrix Preview */}
            {result.risk_matrix && (
              <div className="card card-pad">
                <h3 style={{fontWeight:700,marginBottom:14}}>Risk Matrix Preview</h3>
                <div className="grid-2">
                  {[
                    { label:'Permission Loss', score: result.risk_matrix.permission_loss },
                    { label:'Data Integrity', score: result.risk_matrix.data_integrity },
                    { label:'Downtime', score: result.risk_matrix.downtime },
                    { label:'Power Automate', score: result.risk_matrix.power_automate_compat },
                  ].map(d => (
                    <div key={d.label}>
                      <div className="flex justify-between" style={{fontSize:13,marginBottom:6}}>
                        <span style={{fontWeight:500}}>{d.label}</span>
                        <span style={{fontWeight:700,color: d.score>75?'#ef4444':d.score>50?'#f59e0b':'#10b981'}}>{Math.round(d.score)}/100</span>
                      </div>
                      <div className="progress-bar">
                        <div className="progress-fill" style={{width:`${d.score}%`,background: d.score>75?'#ef4444':d.score>50?'#f59e0b':'#10b981'}}/>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
