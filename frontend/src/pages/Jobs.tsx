import { useEffect, useState, useRef } from 'react';
import { Plus, Play, Pause, Square, Trash2, RotateCcw, ChevronDown, ChevronRight, ArrowRightLeft, Clock, CheckCircle2, AlertCircle, Loader } from 'lucide-react';
import { api, formatBytes, formatETA, timeAgo, apiGet } from '../api';
import { useToast } from '../App';

const WS_BASE = 'ws://localhost:5206';

export default function Jobs() {
  const [jobs, setJobs] = useState<any[]>([]);
  const [connections, setConnections] = useState<any[]>([]);
  const [showModal, setShowModal] = useState(false);
  const [expandedJob, setExpandedJob] = useState<string|null>(null);
  const [logs, setLogs] = useState<Record<string,any[]>>({});
  const [stateMachines, setStateMachines] = useState<Record<string, any>>({});
  const [form, setForm] = useState({ name:'', source_connection_id:'', destination_connection_id:'', source_path:'', destination_path:'' });
  const wsRefs = useRef<Record<string, WebSocket>>({});
  const { toast } = useToast();

  const load = () => Promise.all([api.getJobs(), api.getConnections()])
    .then(([j,c]) => { setJobs(j.data); setConnections(c.data); });

  useEffect(() => { load(); const t = setInterval(load, 4000); return () => clearInterval(t); }, []);

  const subscribeWS = (jobId: string) => {
    if (wsRefs.current[jobId]) return;
    const ws = new WebSocket(`${WS_BASE}/ws/jobs/${jobId}`);
    ws.onmessage = e => {
      const msg = JSON.parse(e.data);
      if (msg.event === 'ping') return;
      setJobs(prev => prev.map(j => j.id === jobId ? { ...j, ...msg } : j));
    };
    wsRefs.current[jobId] = ws;
  };

  useEffect(() => {
    jobs.filter(j => j.status === 'running').forEach(j => subscribeWS(j.id));
  }, [jobs]);

  const create = async () => {
    if (!form.name || !form.source_connection_id || !form.destination_connection_id) {
      toast('error', 'Fill in all required fields'); return;
    }
    try {
      await api.createJob(form); toast('success', 'Job created!');
      setShowModal(false); setForm({ name:'', source_connection_id:'', destination_connection_id:'', source_path:'', destination_path:'' });
      load();
    } catch { toast('error', 'Failed to create job'); }
  };

  const action = async (fn: () => Promise<any>, msg: string) => {
    try { await fn(); toast('success', msg); load(); } catch { toast('error', 'Action failed'); }
  };

  const loadLogs = async (id: string) => {
    const r = await api.getJobLogs(id);
    setLogs(prev => ({ ...prev, [id]: r.data }));
  };

  const loadStateMachine = async (id: string) => {
    try {
      const res = await apiGet(`/api/jobs/${id}/state-machine`);
      setStateMachines(prev => ({ ...prev, [id]: res }));
    } catch (err) {
      console.error(err);
    }
  };

  const toggle = (id: string) => {
    const next = expandedJob === id ? null : id;
    setExpandedJob(next);
    if (next) {
      loadLogs(next);
      loadStateMachine(next);
    }
  };

  const statusColor: any = { running:'#3b82f6', completed:'#10b981', failed:'#ef4444', queued:'#6366f1', paused:'#f59e0b', cancelled:'#94a3b8' };
  const connName = (id: string) => connections.find(c => c.id === id)?.name || '—';

  return (
    <div className="animate-fade">
      <div className="page-header">
        <div>
          <h1 className="page-title">Migration Jobs</h1>
          <p className="page-subtitle">Create, monitor, and manage all migrations</p>
        </div>
        <button className="btn btn-primary" onClick={() => setShowModal(true)}><Plus size={15}/>New Job</button>
      </div>

      <div className="page-content">
        {!jobs.length ? (
          <div className="card"><div className="empty-state">
            <ArrowRightLeft size={48}/>
            <h3>No jobs yet</h3>
            <p>Create your first migration job to get started</p>
            <button className="btn btn-primary" onClick={() => setShowModal(true)}><Plus size={15}/>Create Job</button>
          </div></div>
        ) : (
          <div style={{display:'flex',flexDirection:'column',gap:12}}>
            {jobs.map(j => (
              <div key={j.id} className="card">
                <div className="card-pad">
                  {/* Top row */}
                  <div className="flex items-center justify-between" style={{marginBottom:14}}>
                    <div className="flex items-center gap-3">
                      <button onClick={() => toggle(j.id)} style={{background:'none',border:'none',cursor:'pointer',color:'var(--text-muted)',padding:2}}>
                        {expandedJob===j.id ? <ChevronDown size={16}/> : <ChevronRight size={16}/>}
                      </button>
                      <div>
                        <div style={{fontWeight:700,fontSize:15}}>{j.name}</div>
                        <div style={{fontSize:12,color:'var(--text-muted)'}}>{connName(j.source_connection_id)} → {connName(j.destination_connection_id)}</div>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className={`badge badge-${j.status}`} style={{gap:5}}>
                        <span style={{width:6,height:6,borderRadius:'50%',background:statusColor[j.status],display:'inline-block'}}/>
                        {j.status}
                      </span>
                      <span className={`badge badge-${j.risk_overall||'low'}`}>{j.risk_overall||'low'} risk</span>
                    </div>
                  </div>

                  {/* Progress */}
                  <div style={{marginBottom:12}}>
                    <div className="flex justify-between" style={{marginBottom:6,fontSize:12,color:'var(--text-secondary)'}}>
                      <span>{(j.completed_items||0).toLocaleString()} / {(j.total_items||0).toLocaleString()} items</span>
                      <span>{formatBytes(j.transferred_bytes||0)} transferred</span>
                      <span>ETA: {formatETA(j.estimated_eta_seconds)}</span>
                    </div>
                    <div className="progress-bar">
                      <div className="progress-fill" style={{width:`${j.progress_percent||0}%`}}/>
                    </div>
                    <div style={{textAlign:'right',fontSize:11,color:'var(--text-muted)',marginTop:3}}>{j.progress_percent||0}%</div>
                  </div>

                  {/* Actions */}
                  <div className="flex gap-2">
                    {j.status==='queued' && <button className="btn btn-primary btn-sm" onClick={() => action(() => api.startJob(j.id),'Job started!')}><Play size={12}/>Start</button>}
                    {j.status==='running' && <button className="btn btn-secondary btn-sm" onClick={() => action(() => api.pauseJob(j.id),'Job paused')}><Pause size={12}/>Pause</button>}
                    {j.status==='paused' && <button className="btn btn-primary btn-sm" onClick={() => action(() => api.resumeJob(j.id),'Job resumed!')}><Play size={12}/>Resume</button>}
                    {['queued','running','paused'].includes(j.status) && <button className="btn btn-danger btn-sm" onClick={() => action(() => api.cancelJob(j.id),'Cancelled')}><Square size={12}/>Cancel</button>}
                    <button className="btn btn-ghost btn-sm" onClick={() => toggle(j.id)}><ChevronDown size={12}/>Logs</button>
                    <button className="btn btn-danger btn-sm" style={{marginLeft:'auto'}} onClick={() => action(() => api.deleteJob(j.id),'Job deleted')}><Trash2 size={12}/>Delete</button>
                  </div>

                  {/* Expanded logs */}
                  {expandedJob===j.id && (
                    <div style={{marginTop:16,borderTop:'1px solid var(--border)',paddingTop:16}}>
                      {/* State Machine Orchestration */}
                      {stateMachines[j.id] && (
                        <div style={{marginBottom:24}}>
                          <div style={{fontWeight:600,fontSize:13,marginBottom:12}}>Migration Orchestration Pipeline</div>
                          <div style={{display:'flex',justifyContent:'space-between',position:'relative',overflowX:'auto',paddingBottom:10}}>
                            {stateMachines[j.id].states.map((step: any, sIdx: number) => (
                              <div key={sIdx} style={{
                                display:'flex',
                                flexDirection:'column',
                                alignItems:'center',
                                minWidth:80,
                                textAlign:'center',
                                opacity: step.status === 'pending' ? 0.4 : 1,
                                flex: 1
                              }}>
                                <div style={{
                                  width:24,
                                  height:24,
                                  borderRadius:'50%',
                                  background: step.status === 'completed' ? '#10b981' : step.status === 'active' ? 'var(--primary)' : 'rgba(0,0,0,0.05)',
                                  color: step.status === 'completed' || step.status === 'active' ? 'white' : 'var(--text-muted)',
                                  display:'flex',
                                  alignItems:'center',
                                  justifyContent:'center',
                                  fontSize:10,
                                  fontWeight:'bold',
                                  marginBottom:6,
                                  boxShadow: step.status === 'active' ? '0 0 10px var(--primary)' : 'none'
                                }}>
                                  {step.status === 'completed' ? '✓' : step.status === 'active' ? '●' : sIdx + 1}
                                </div>
                                <span style={{fontSize:10,fontWeight:step.status === 'active' ? 700 : 500}}>{step.label}</span>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}

                      <div style={{fontWeight:600,fontSize:13,marginBottom:10}}>Migration Logs</div>
                      <div style={{background:'rgba(15,23,42,0.03)',borderRadius:10,padding:12,maxHeight:240,overflowY:'auto',fontFamily:'monospace',fontSize:12}}>
                        {(logs[j.id]||[]).length === 0 ? <div style={{color:'var(--text-muted)'}}>No logs yet...</div> :
                          [...(logs[j.id]||[])].reverse().map((l,i) => (
                          <div key={i} style={{marginBottom:6,display:'flex',gap:8,alignItems:'flex-start'}}>
                            <span style={{color: l.level==='error'?'#ef4444':l.level==='success'?'#10b981':l.level==='warning'?'#f59e0b':'#6366f1',flexShrink:0}}>
                              {l.level==='error'?'✗':l.level==='success'?'✓':l.level==='warning'?'⚠':'ℹ'}
                            </span>
                            <span style={{color:'var(--text-secondary)'}}>{l.message}</span>
                            {l.detail && <span style={{color:'var(--text-muted)',marginLeft:'auto',flexShrink:0}}>{l.detail}</span>}
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {showModal && (
        <div className="modal-backdrop" onClick={e => e.target===e.currentTarget && setShowModal(false)}>
          <div className="modal">
            <div className="modal-title">New Migration Job</div>
            <div className="modal-subtitle">Configure source, destination, and paths</div>
            <div className="form-group">
              <label className="form-label">Job Name *</label>
              <input className="form-input" placeholder="e.g. Q4 SharePoint Migration" value={form.name} onChange={e => setForm({...form,name:e.target.value})}/>
            </div>
            <div className="grid-2">
              <div className="form-group">
                <label className="form-label">Source *</label>
                <select className="form-select" value={form.source_connection_id} onChange={e => setForm({...form,source_connection_id:e.target.value})}>
                  <option value="">Select source...</option>
                  {connections.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Destination *</label>
                <select className="form-select" value={form.destination_connection_id} onChange={e => setForm({...form,destination_connection_id:e.target.value})}>
                  <option value="">Select destination...</option>
                  {connections.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                </select>
              </div>
            </div>
            <div className="grid-2">
              <div className="form-group">
                <label className="form-label">Source Path</label>
                <input className="form-input" placeholder="/sites/HR or /" value={form.source_path} onChange={e => setForm({...form,source_path:e.target.value})}/>
              </div>
              <div className="form-group">
                <label className="form-label">Destination Path</label>
                <input className="form-input" placeholder="/sites/HR-New or /" value={form.destination_path} onChange={e => setForm({...form,destination_path:e.target.value})}/>
              </div>
            </div>
            <div className="modal-actions">
              <button className="btn btn-ghost" onClick={() => setShowModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={create}>Create Job</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
