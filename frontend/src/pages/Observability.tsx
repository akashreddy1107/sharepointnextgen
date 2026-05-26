import React, { useState, useEffect } from 'react';
import { Activity, Cpu, HardDrive, RefreshCw, Layers, Database, Compass, Radio } from 'lucide-react';
import { apiGet } from '../api';
import { useToast } from '../App';

interface SystemMetrics {
  cpu_percent: number;
  memory_percent: number;
  memory_used_gb: number;
  disk_percent: number;
  disk_used_gb: number;
}

interface MigrationMetrics {
  total_jobs: number;
  running_jobs: number;
  completed_jobs: number;
  failed_jobs: number;
  total_gb_transferred: number;
  avg_success_rate: number;
  total_items_processed: number;
}

interface HealthCheck {
  name: string;
  status: string;
  latency_ms: number;
}

interface MetricsData {
  system: SystemMetrics;
  migration: MigrationMetrics;
  timeline_24h: Array<{ hour: string; transfers: number; errors: number }>;
  health_checks: HealthCheck[];
}

export default function Observability() {
  const [data, setData] = useState<MetricsData | null>(null);
  const [loading, setLoading] = useState(false);
  const { toast } = useToast();

  const fetchMetrics = () => {
    setLoading(true);
    apiGet('/api/observability/metrics')
      .then((res: any) => setData(res))
      .catch(() => toast('error', 'Failed to retrieve telemetry metrics'))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    fetchMetrics();
    const interval = setInterval(fetchMetrics, 10000);
    return () => clearInterval(interval);
  }, []);

  return (
    <div className="page-container animate-fade-in">
      <div className="page-header" style={{ marginBottom: 24, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div>
          <h1 className="page-title">Observability & Telemetry</h1>
          <p className="page-subtitle">Real-time CPU, memory, API latency, and migration throughput tracking</p>
        </div>
        <button
          onClick={fetchMetrics}
          disabled={loading}
          className="btn btn-secondary"
          style={{ display: 'flex', alignItems: 'center', gap: 8, height: 38 }}
        >
          <RefreshCw size={14} className={loading ? 'animate-spin' : ''} />
          Refresh
        </button>
      </div>

      {data && (
        <div className="animate-fade-in">
          {/* Main Resource Grid */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: 20, marginBottom: 24 }}>
            {/* CPU */}
            <div className="card glass-card" style={{ padding: 20, display: 'flex', alignItems: 'center', gap: 16 }}>
              <div style={{ padding: 12, borderRadius: 10, background: 'rgba(99,102,241,0.1)', color: 'var(--primary)' }}>
                <Cpu size={24} />
              </div>
              <div style={{ flex: 1 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, color: 'var(--text-muted)', marginBottom: 4 }}>
                  <span>CPU Usage</span>
                  <span style={{ fontWeight: 'bold', color: 'var(--text)' }}>{data.system.cpu_percent}%</span>
                </div>
                <div style={{ width: '100%', height: 6, background: 'rgba(0,0,0,0.05)', borderRadius: 3, overflow: 'hidden' }}>
                  <div style={{ height: '100%', width: `${data.system.cpu_percent}%`, background: 'var(--primary)', borderRadius: 3 }} />
                </div>
              </div>
            </div>

            {/* Memory */}
            <div className="card glass-card" style={{ padding: 20, display: 'flex', alignItems: 'center', gap: 16 }}>
              <div style={{ padding: 12, borderRadius: 10, background: 'rgba(236,72,153,0.1)', color: '#ec4899' }}>
                <Layers size={24} />
              </div>
              <div style={{ flex: 1 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, color: 'var(--text-muted)', marginBottom: 4 }}>
                  <span>Memory ({data.system.memory_used_gb} GB)</span>
                  <span style={{ fontWeight: 'bold', color: 'var(--text)' }}>{data.system.memory_percent}%</span>
                </div>
                <div style={{ width: '100%', height: 6, background: 'rgba(0,0,0,0.05)', borderRadius: 3, overflow: 'hidden' }}>
                  <div style={{ height: '100%', width: `${data.system.memory_percent}%`, background: '#ec4899', borderRadius: 3 }} />
                </div>
              </div>
            </div>

            {/* Disk */}
            <div className="card glass-card" style={{ padding: 20, display: 'flex', alignItems: 'center', gap: 16 }}>
              <div style={{ padding: 12, borderRadius: 10, background: 'rgba(16,185,129,0.1)', color: '#10b981' }}>
                <HardDrive size={24} />
              </div>
              <div style={{ flex: 1 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, color: 'var(--text-muted)', marginBottom: 4 }}>
                  <span>Disk ({data.system.disk_used_gb} GB Used)</span>
                  <span style={{ fontWeight: 'bold', color: 'var(--text)' }}>{data.system.disk_percent}%</span>
                </div>
                <div style={{ width: '100%', height: 6, background: 'rgba(0,0,0,0.05)', borderRadius: 3, overflow: 'hidden' }}>
                  <div style={{ height: '100%', width: `${data.system.disk_percent}%`, background: '#10b981', borderRadius: 3 }} />
                </div>
              </div>
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: 24, marginBottom: 24 }}>
            {/* 24h timeline throughput block */}
            <div className="card glass-card" style={{ padding: 24 }}>
              <h3 style={{ marginTop: 0, marginBottom: 16, display: 'flex', alignItems: 'center', gap: 8 }}>
                <Activity size={18} color="var(--primary)" /> 24-Hour Migration Activity
              </h3>
              
              <div style={{ display: 'flex', height: 160, alignItems: 'flex-end', gap: 4, paddingBottom: 10, borderBottom: '1px solid var(--border)' }}>
                {data.timeline_24h.map((bar, idx) => (
                  <div key={idx} style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', height: '100%' }}>
                    <div style={{ display: 'flex', flexDirection: 'column', justifyContent: 'flex-end', height: '100%', width: '100%' }}>
                      <div
                        title={`${bar.hour}: ${bar.transfers} transfers, ${bar.errors} errors`}
                        style={{
                          height: `${Math.min(100, (bar.transfers / 500) * 100)}%`,
                          background: 'linear-gradient(to top, var(--primary), var(--accent))',
                          borderRadius: '2px 2px 0 0',
                          width: '100%'
                        }}
                      />
                    </div>
                  </div>
                ))}
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 10, color: 'var(--text-muted)', marginTop: 8 }}>
                <span>24 hours ago</span>
                <span>Now</span>
              </div>
            </div>

            {/* Health & Latency indicators */}
            <div className="card glass-card" style={{ padding: 24 }}>
              <h3 style={{ marginTop: 0, marginBottom: 16, display: 'flex', alignItems: 'center', gap: 8 }}>
                <Radio size={18} color="var(--accent)" /> Service Latencies
              </h3>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                {data.health_checks.map((check, idx) => (
                  <div key={idx} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 13 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <span style={{ width: 8, height: 8, borderRadius: '50%', background: check.status === 'healthy' ? '#10b981' : '#f59e0b' }} />
                      <span>{check.name}</span>
                    </div>
                    <span style={{ fontWeight: 600, color: 'var(--text-muted)' }}>
                      {check.latency_ms > 0 ? `${check.latency_ms} ms` : check.status.toUpperCase()}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
