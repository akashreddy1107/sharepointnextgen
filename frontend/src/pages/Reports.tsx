import { useEffect, useState } from 'react';
import { FileBarChart2, Download, RefreshCw } from 'lucide-react';
import { api, formatBytes, timeAgo } from '../api';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts';

export default function Reports() {
  const [jobs, setJobs] = useState<any[]>([]);
  const [selected, setSelected] = useState('');
  const [report, setReport] = useState<any>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => { api.getJobs().then(r => setJobs(r.data.filter((j: any) => j.status === 'completed' || j.completed_items > 0))); }, []);

  const load = async (id: string) => {
    setSelected(id); setLoading(true);
    try { const r = await api.exportReport(id); setReport(r.data); } catch {}
    setLoading(false);
  };

  const download = () => {
    if (!report) return;
    const blob = new Blob([JSON.stringify(report, null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `nexgate-report-${selected}.json`;
    a.click();
  };

  const chartData = report ? [
    { name: 'Completed', value: report.job.completed_items || 0, fill: '#10b981' },
    { name: 'Failed', value: report.job.failed_items || 0, fill: '#ef4444' },
    { name: 'Skipped', value: report.job.skipped_items || 0, fill: '#f59e0b' },
  ] : [];

  return (
    <div className="animate-fade">
      <div className="page-header">
        <div>
          <h1 className="page-title">Reports</h1>
          <p className="page-subtitle">Export and analyze completed migration reports</p>
        </div>
        {report && <button className="btn btn-primary" onClick={download}><Download size={15}/>Export JSON</button>}
      </div>

      <div className="page-content">
        <div className="card card-pad mb-4">
          <select className="form-select w-full" value={selected} onChange={e => load(e.target.value)}>
            <option value="">Select a completed job...</option>
            {jobs.map(j => <option key={j.id} value={j.id}>{j.name} — {j.status}</option>)}
          </select>
        </div>

        {loading && <div className="card card-pad" style={{textAlign:'center',padding:48}}>
          <RefreshCw size={32} className="spinner" color="var(--accent)" style={{margin:'0 auto 12px'}}/>
          <p>Generating report...</p>
        </div>}

        {report && !loading && (
          <div style={{display:'flex',flexDirection:'column',gap:16}} className="animate-fade">
            {/* Summary */}
            <div className="stat-grid">
              {[
                { label:'Success Rate', value: report.summary.success_rate, color:'#10b981', bg:'rgba(16,185,129,0.1)' },
                { label:'Data Transferred', value: formatBytes(report.job.transferred_bytes||0), color:'#6366f1', bg:'rgba(99,102,241,0.1)' },
                { label:'Duration', value: `${Math.floor(report.summary.duration_seconds/60)}m`, color:'#3b82f6', bg:'rgba(59,130,246,0.1)' },
                { label:'Total Items', value: (report.job.total_items||0).toLocaleString(), color:'#8b5cf6', bg:'rgba(139,92,246,0.1)' },
              ].map(s => (
                <div key={s.label} className="stat-card">
                  <div className="stat-value" style={{color:s.color,fontSize:22}}>{s.value}</div>
                  <div className="stat-label">{s.label}</div>
                </div>
              ))}
            </div>

            {/* Chart */}
            <div className="card card-pad">
              <h3 style={{fontWeight:700,marginBottom:16}}>Item Breakdown</h3>
              <ResponsiveContainer width="100%" height={200}>
                <BarChart data={chartData} barSize={48}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(99,102,241,0.1)"/>
                  <XAxis dataKey="name" tick={{fontSize:13}}/>
                  <YAxis tick={{fontSize:12}}/>
                  <Tooltip/>
                  <Bar dataKey="value" radius={[6,6,0,0]}>
                    {chartData.map((entry, i) => (
                      <rect key={i} fill={entry.fill}/>
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>

            {/* Logs */}
            <div className="card">
              <div className="card-header"><h3 style={{fontWeight:700}}>Activity Log ({report.logs?.length || 0} entries)</h3></div>
              <div style={{maxHeight:320,overflowY:'auto'}}>
                <table className="data-table">
                  <thead><tr><th>Level</th><th>Message</th><th>Detail</th><th>Time</th></tr></thead>
                  <tbody>
                    {(report.logs||[]).slice(0,50).map((l: any, i: number) => (
                      <tr key={i}>
                        <td><span className={`badge badge-${l.level==='error'?'failed':l.level==='success'?'completed':l.level==='warning'?'paused':'queued'}`}>{l.level}</span></td>
                        <td style={{maxWidth:320,overflow:'hidden',textOverflow:'ellipsis',whiteSpace:'nowrap'}}>{l.message}</td>
                        <td style={{color:'var(--text-muted)',fontSize:12}}>{l.detail}</td>
                        <td style={{color:'var(--text-muted)',fontSize:12,whiteSpace:'nowrap'}}>{timeAgo(l.created_at)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {!selected && !loading && (
          <div className="card"><div className="empty-state">
            <FileBarChart2 size={48}/>
            <h3>Select a job to view its report</h3>
            <p>Complete a migration job first to see detailed reports</p>
          </div></div>
        )}
      </div>
    </div>
  );
}
