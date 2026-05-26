import React, { useState, createContext, useContext, useCallback } from 'react';
import { BrowserRouter, Routes, Route, NavLink } from 'react-router-dom';
import { LayoutDashboard, ArrowRightLeft, Link2, Bot, ScanLine, ShieldAlert, MonitorSmartphone, FileBarChart2, Settings, Zap, X, CheckCircle, AlertCircle, Info, AlertTriangle, Activity, Cpu, Network, ShieldCheck, Users, GitCompare } from 'lucide-react';
import './index.css';

import Dashboard from './pages/Dashboard';
import Connections from './pages/Connections';
import Jobs from './pages/Jobs';
import AIAdvisor from './pages/AIAdvisor';
import PreScan from './pages/PreScan';
import RiskMatrix from './pages/RiskMatrix';
import CopilotReadiness from './pages/CopilotReadiness';
import WorkstationMigration from './pages/WorkstationMigration';
import Reports from './pages/Reports';
import Discovery from './pages/Discovery';
import KnowledgeGraph from './pages/KnowledgeGraph';
import Modernization from './pages/Modernization';
import TeamsMigration from './pages/TeamsMigration';
import Governance from './pages/Governance';
import Observability from './pages/Observability';

// ─── Toast Context ────────────────────────────────────
interface Toast { id: string; type: 'success'|'error'|'info'|'warning'; message: string; }
const ToastCtx = createContext<{ toast: (type: Toast['type'], msg: string) => void }>({ toast: () => {} });
export const useToast = () => useContext(ToastCtx);

function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);
  const toast = useCallback((type: Toast['type'], message: string) => {
    const id = Math.random().toString(36).slice(2);
    setToasts(t => [...t, { id, type, message }]);
    setTimeout(() => setToasts(t => t.filter(x => x.id !== id)), 4000);
  }, []);
  const icon = { success: <CheckCircle size={16}/>, error: <AlertCircle size={16}/>, info: <Info size={16}/>, warning: <AlertTriangle size={16}/> };
  return (
    <ToastCtx.Provider value={{ toast }}>
      {children}
      <div className="toast-container">
        {toasts.map(t => (
          <div key={t.id} className={`toast ${t.type}`}>
            {icon[t.type]} <span>{t.message}</span>
            <button onClick={() => setToasts(ts => ts.filter(x => x.id !== t.id))} style={{marginLeft:'auto',background:'none',border:'none',cursor:'pointer',opacity:0.5}}><X size={14}/></button>
          </div>
        ))}
      </div>
    </ToastCtx.Provider>
  );
}

// ─── Sidebar ──────────────────────────────────────────
const navItems = [
  { section: 'Overview', items: [
    { path: '/', icon: <LayoutDashboard size={18}/>, label: 'Dashboard' },
    { path: '/observability', icon: <Activity size={18}/>, label: 'Observability' },
  ]},
  { section: 'Migration', items: [
    { path: '/connections', icon: <Link2 size={18}/>, label: 'Connections' },
    { path: '/jobs', icon: <ArrowRightLeft size={18}/>, label: 'Jobs' },
    { path: '/prescan', icon: <ScanLine size={18}/>, label: 'Pre-Scan' },
    { path: '/discovery', icon: <Cpu size={18}/>, label: 'Discovery Scan' },
    { path: '/graph', icon: <Network size={18}/>, label: 'Topology Graph' },
  ]},
  { section: 'Modernization', items: [
    { path: '/workflows', icon: <GitCompare size={18}/>, label: 'Workflows' },
    { path: '/teams', icon: <Users size={18}/>, label: 'Teams Topology' },
  ]},
  { section: 'AI & Governance', items: [
    { path: '/advisor', icon: <Bot size={18}/>, label: 'AI Advisor' },
    { path: '/risk', icon: <ShieldAlert size={18}/>, label: 'Risk Matrix' },
    { path: '/governance', icon: <ShieldCheck size={18}/>, label: 'Governance Audit' },
    { path: '/copilot', icon: <Zap size={18}/>, label: 'Copilot Ready' },
  ]},
  { section: 'Tools', items: [
    { path: '/workstation', icon: <MonitorSmartphone size={18}/>, label: 'Workstation' },
    { path: '/reports', icon: <FileBarChart2 size={18}/>, label: 'Reports' },
  ]},
];

function Sidebar() {
  return (
    <aside className="sidebar">
      <div className="sidebar-logo">
        <div className="logo-icon"><Zap size={20} color="white" fill="white"/></div>
        <div>
          <span className="logo-text">NexGate</span>
          <span className="logo-badge">FREE</span>
        </div>
      </div>
      <nav className="sidebar-nav">
        {navItems.map(section => (
          <div className="nav-section" key={section.section}>
            <div className="nav-section-title">{section.section}</div>
            {section.items.map(item => (
              <NavLink
                key={item.path}
                to={item.path}
                end={item.path === '/'}
                className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}
              >
                {item.icon}
                <span>{item.label}</span>
              </NavLink>
            ))}
          </div>
        ))}
      </nav>
      <div className="sidebar-footer">
        <div style={{fontWeight:600,color:'var(--accent)',fontSize:11}}>NexGate v1.0</div>
        <div>Open-source • Free forever</div>
      </div>
    </aside>
  );
}

// ─── App ──────────────────────────────────────────────
export default function App() {
  return (
    <BrowserRouter>
      <ToastProvider>
        <div className="app-layout">
          <Sidebar />
          <main className="main-content">
            <Routes>
              <Route path="/" element={<Dashboard />} />
              <Route path="/connections" element={<Connections />} />
              <Route path="/jobs" element={<Jobs />} />
              <Route path="/prescan" element={<PreScan />} />
              <Route path="/advisor" element={<AIAdvisor />} />
              <Route path="/risk" element={<RiskMatrix />} />
              <Route path="/copilot" element={<CopilotReadiness />} />
              <Route path="/workstation" element={<WorkstationMigration />} />
              <Route path="/reports" element={<Reports />} />
              <Route path="/observability" element={<Observability />} />
              <Route path="/discovery" element={<Discovery />} />
              <Route path="/graph" element={<KnowledgeGraph />} />
              <Route path="/workflows" element={<Modernization />} />
              <Route path="/teams" element={<TeamsMigration />} />
              <Route path="/governance" element={<Governance />} />
            </Routes>
          </main>
        </div>
      </ToastProvider>
    </BrowserRouter>
  );
}
