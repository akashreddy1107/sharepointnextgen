import { useEffect, useState } from 'react';
import { Plus, Link2, CheckCircle2, XCircle, Trash2, Zap, Cloud, HardDrive, Globe, Monitor } from 'lucide-react';
import { api } from '../api';
import { useToast } from '../App';

const TYPE_ICONS: any = {
  sharepoint_online: <Cloud size={18} color="#0078d4"/>,
  sharepoint_onprem: <Globe size={18} color="#5c2d91"/>,
  google_drive: <HardDrive size={18} color="#4285f4"/>,
  file_share: <HardDrive size={18} color="#10b981"/>,
  workstation: <Monitor size={18} color="#f59e0b"/>,
};

const TYPE_LABELS: any = {
  sharepoint_online: 'SharePoint Online',
  sharepoint_onprem: 'SharePoint On-Prem',
  google_drive: 'Google Drive',
  file_share: 'File Share',
  workstation: 'Workstation',
};

const FIELD_MAP: any = {
  sharepoint_online: [
    { key: 'site_url', label: 'Site URL', placeholder: 'https://tenant.sharepoint.com/sites/...' },
    { key: 'tenant_id', label: 'Tenant ID', placeholder: 'Azure AD Tenant ID' },
    { key: 'client_id', label: 'Client ID', placeholder: 'Azure App Registration Client ID' },
    { key: 'client_secret', label: 'Client Secret', placeholder: '••••••••', type: 'password' },
  ],
  sharepoint_onprem: [
    { key: 'url', label: 'Site URL', placeholder: 'http://sharepoint/sites/...' },
    { key: 'username', label: 'Username', placeholder: 'DOMAIN\\user' },
    { key: 'password', label: 'Password', placeholder: '••••••••', type: 'password' },
  ],
  google_drive: [
    { key: 'folder_id', label: 'Root Folder ID', placeholder: 'Google Drive Folder ID' },
    { key: 'service_account_json', label: 'Service Account JSON', placeholder: '{"type":"service_account",...}' },
  ],
  file_share: [
    { key: 'path', label: 'Path', placeholder: 'C:\\Shared\\Files or \\\\server\\share' },
  ],
  workstation: [
    { key: 'hostname', label: 'Hostname', placeholder: 'localhost or machine-name' },
  ],
};

export default function Connections() {
  const [connections, setConnections] = useState<any[]>([]);
  const [showModal, setShowModal] = useState(false);
  const [loading, setLoading] = useState(true);
  const [verifying, setVerifying] = useState<string|null>(null);
  const [form, setForm] = useState({ name: '', type: 'sharepoint_online', config: {} as any });
  const { toast } = useToast();

  const load = () => api.getConnections().then(r => { setConnections(r.data); setLoading(false); });
  useEffect(() => { load(); }, []);

  const save = async () => {
    if (!form.name.trim()) { toast('error', 'Name is required'); return; }
    try {
      await api.createConnection({ name: form.name, type: form.type, config: form.config });
      toast('success', 'Connection created!');
      setShowModal(false); setForm({ name: '', type: 'sharepoint_online', config: {} });
      load();
    } catch { toast('error', 'Failed to create connection'); }
  };

  const verify = async (id: string) => {
    setVerifying(id);
    try {
      await api.verifyConnection(id); toast('success', 'Connection verified!'); load();
    } catch { toast('error', 'Verification failed'); }
    setVerifying(null);
  };

  const del = async (id: string) => {
    if (!confirm('Delete this connection?')) return;
    await api.deleteConnection(id); toast('info', 'Connection deleted'); load();
  };

  const fields = FIELD_MAP[form.type] || [];

  return (
    <div className="animate-fade">
      <div className="page-header">
        <div>
          <h1 className="page-title">Connections</h1>
          <p className="page-subtitle">Manage source and destination connectors</p>
        </div>
        <button className="btn btn-primary" onClick={() => setShowModal(true)}>
          <Plus size={15}/> Add Connection
        </button>
      </div>

      <div className="page-content">
        {loading ? (
          <div className="grid-2">{Array(4).fill(0).map((_,i) => <div key={i} className="card card-pad"><div className="skeleton" style={{height:100}}/></div>)}</div>
        ) : !connections.length ? (
          <div className="card">
            <div className="empty-state">
              <Link2 size={48}/>
              <h3>No connections yet</h3>
              <p>Add your first source or destination connection to start migrating</p>
              <button className="btn btn-primary" onClick={() => setShowModal(true)}><Plus size={15}/>Add Connection</button>
            </div>
          </div>
        ) : (
          <div className="grid-2">
            {connections.map(c => (
              <div key={c.id} className="card card-pad animate-slide">
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center gap-3">
                    <div style={{width:40,height:40,borderRadius:10,background:'rgba(99,102,241,0.08)',display:'flex',alignItems:'center',justifyContent:'center'}}>
                      {TYPE_ICONS[c.type] || <Link2 size={18}/>}
                    </div>
                    <div>
                      <div style={{fontWeight:700,fontSize:15}}>{c.name}</div>
                      <div style={{fontSize:12,color:'var(--text-muted)'}}>{TYPE_LABELS[c.type]}</div>
                    </div>
                  </div>
                  {c.is_verified
                    ? <span className="badge badge-completed"><CheckCircle2 size={11}/>Verified</span>
                    : <span className="badge badge-queued">Unverified</span>
                  }
                </div>
                {c.config?.site_url && <div style={{fontSize:12,color:'var(--text-muted)',marginBottom:12,overflow:'hidden',textOverflow:'ellipsis',whiteSpace:'nowrap'}}>{c.config.site_url}</div>}
                {c.config?.path && <div style={{fontSize:12,color:'var(--text-muted)',marginBottom:12}}>{c.config.path}</div>}
                <div className="flex gap-2 mt-2">
                  <button className="btn btn-secondary btn-sm" onClick={() => verify(c.id)} disabled={verifying===c.id}>
                    {verifying===c.id ? '...' : <><Zap size={13}/>Verify</>}
                  </button>
                  <button className="btn btn-danger btn-sm" onClick={() => del(c.id)}><Trash2 size={13}/>Delete</button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {showModal && (
        <div className="modal-backdrop" onClick={e => e.target===e.currentTarget && setShowModal(false)}>
          <div className="modal">
            <div className="modal-title">Add Connection</div>
            <div className="modal-subtitle">Configure a new source or destination connector</div>

            <div className="form-group">
              <label className="form-label">Connection Name *</label>
              <input className="form-input" placeholder="e.g. Production SharePoint" value={form.name} onChange={e => setForm({...form,name:e.target.value})}/>
            </div>
            <div className="form-group">
              <label className="form-label">Type</label>
              <select className="form-select" value={form.type} onChange={e => setForm({...form,type:e.target.value,config:{}})}>
                {Object.entries(TYPE_LABELS).map(([k,v]) => <option key={k} value={k}>{v as string}</option>)}
              </select>
            </div>

            {fields.map((f: any) => (
              <div className="form-group" key={f.key}>
                <label className="form-label">{f.label}</label>
                <input
                  className="form-input"
                  type={f.type||'text'}
                  placeholder={f.placeholder}
                  value={form.config[f.key]||''}
                  onChange={e => setForm({...form,config:{...form.config,[f.key]:e.target.value}})}
                />
              </div>
            ))}

            <div className="modal-actions">
              <button className="btn btn-ghost" onClick={() => setShowModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={save}>Save Connection</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
