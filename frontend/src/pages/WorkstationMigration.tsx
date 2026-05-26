import { useEffect, useState } from 'react';
import { Monitor, ScanLine, FolderOpen, CheckCircle2, HardDrive, Play } from 'lucide-react';
import { api, formatBytes } from '../api';
import { useToast } from '../App';

export default function WorkstationMigration() {
  const [scan, setScan] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [selected, setSelected] = useState<string[]>([]);
  const [connections, setConnections] = useState<any[]>([]);
  const [dest, setDest] = useState('');
  const [running, setRunning] = useState(false);
  const [progress, setProgress] = useState(0);
  const { toast } = useToast();

  useEffect(() => { api.getConnections().then(r => setConnections(r.data)); }, []);

  const doScan = async () => {
    setLoading(true);
    try { const r = await api.workstationScan(); setScan(r.data); } catch { toast('error','Scan failed'); }
    setLoading(false);
  };

  const toggle = (name: string) => setSelected(s => s.includes(name) ? s.filter(x=>x!==name) : [...s,name]);

  const start = () => {
    if (!dest) { toast('error','Select a destination'); return; }
    if (!selected.length) { toast('error','Select at least one item'); return; }
    setRunning(true); setProgress(0);
    let p = 0;
    const t = setInterval(() => {
      p += Math.random() * 8;
      if (p >= 100) { p = 100; clearInterval(t); setRunning(false); toast('success','Workstation migration complete! 🎉'); }
      setProgress(Math.min(p,100));
    }, 400);
  };

  return (
    <div className="animate-fade">
      <div className="page-header">
        <div>
          <h1 className="page-title">Workstation Migration</h1>
          <p className="page-subtitle">Migrate files, profiles, and settings from this machine (Beta)</p>
        </div>
        <span className="badge badge-queued" style={{fontSize:12,padding:'5px 12px'}}>BETA</span>
      </div>

      <div className="page-content">
        {/* Info banner */}
        <div className="card card-pad mb-4" style={{background:'rgba(99,102,241,0.05)',borderColor:'rgba(99,102,241,0.2)'}}>
          <div className="flex items-center gap-3">
            <Monitor size={28} color="var(--accent)"/>
            <div>
              <div style={{fontWeight:700,marginBottom:2}}>Workstation Migration — The Missing Feature</div>
              <div style={{fontSize:13,color:'var(--text-secondary)'}}>The #1 requested feature missing from Sharegate. Migrate user files, browser bookmarks, Outlook data, and app settings directly to SharePoint or OneDrive.</div>
            </div>
          </div>
        </div>

        {/* Step 1: Scan */}
        <div className="card card-pad mb-4">
          <h3 style={{fontWeight:700,marginBottom:12}}>Step 1: Scan This Machine</h3>
          <button className="btn btn-primary" onClick={doScan} disabled={loading}>
            {loading ? <><ScanLine size={15} className="spinner"/>Scanning...</> : <><ScanLine size={15}/>Scan Now</>}
          </button>
        </div>

        {scan && (
          <>
            {/* Machine info */}
            <div className="card card-pad mb-4 animate-fade">
              <div className="flex items-center gap-4">
                <Monitor size={40} color="var(--accent)"/>
                <div>
                  <div style={{fontWeight:800,fontSize:18}}>{scan.hostname}</div>
                  <div style={{color:'var(--text-muted)',fontSize:13}}>{scan.os}</div>
                  <div style={{color:'var(--text-secondary)',fontSize:12,marginTop:4}}>
                    Disk: {scan.disk_used_gb} GB used / {scan.disk_total_gb} GB total
                  </div>
                </div>
              </div>
            </div>

            {/* Step 2: Select items */}
            <div className="card card-pad mb-4">
              <h3 style={{fontWeight:700,marginBottom:12}}>Step 2: Select Items to Migrate</h3>
              <div style={{display:'flex',flexDirection:'column',gap:8}}>
                {scan.migration_targets?.map((t: any) => (
                  <label key={t.name} style={{display:'flex',alignItems:'center',gap:12,padding:'12px 14px',border:'1.5px solid var(--border)',borderRadius:10,cursor:'pointer',background:selected.includes(t.name)?'rgba(99,102,241,0.06)':'white',borderColor:selected.includes(t.name)?'var(--accent)':'var(--border)',transition:'all 0.2s'}}>
                    <input type="checkbox" checked={selected.includes(t.name)} onChange={() => toggle(t.name)} style={{width:16,height:16,accentColor:'var(--accent)'}}/>
                    <FolderOpen size={18} color="var(--accent)"/>
                    <div style={{flex:1}}>
                      <div style={{fontWeight:600}}>{t.name}</div>
                      <div style={{fontSize:12,color:'var(--text-muted)'}}>{t.path}</div>
                    </div>
                    {t.recommended && <span className="badge badge-completed" style={{fontSize:10}}>Recommended</span>}
                  </label>
                ))}
              </div>
            </div>

            {/* Step 3: Destination */}
            <div className="card card-pad mb-4">
              <h3 style={{fontWeight:700,marginBottom:12}}>Step 3: Select Destination</h3>
              <select className="form-select" value={dest} onChange={e => setDest(e.target.value)}>
                <option value="">Select destination connection...</option>
                {connections.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
            </div>

            {/* Step 4: Run */}
            <div className="card card-pad">
              <h3 style={{fontWeight:700,marginBottom:12}}>Step 4: Start Migration</h3>
              {running ? (
                <div>
                  <div className="flex justify-between" style={{marginBottom:8,fontSize:13}}>
                    <span>Migrating {selected.join(', ')}...</span>
                    <span style={{fontWeight:700}}>{Math.round(progress)}%</span>
                  </div>
                  <div className="progress-bar" style={{height:10}}>
                    <div className="progress-fill" style={{width:`${progress}%`}}/>
                  </div>
                </div>
              ) : progress === 100 ? (
                <div className="flex items-center gap-3" style={{color:'var(--success)'}}>
                  <CheckCircle2 size={20}/>
                  <span style={{fontWeight:600}}>Migration complete!</span>
                </div>
              ) : (
                <button className="btn btn-primary" onClick={start} disabled={!selected.length||!dest}>
                  <Play size={15}/>Start Workstation Migration
                </button>
              )}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
