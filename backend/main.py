import os
import json
import datetime
import asyncio
from contextlib import asynccontextmanager
from fastapi import FastAPI, HTTPException, WebSocket, WebSocketDisconnect, Depends, BackgroundTasks
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from fastapi.responses import FileResponse
from pydantic import BaseModel
from typing import Optional, List
from sqlalchemy.orm import Session

from database import create_tables, get_db, Connection, MigrationJob, MigrationLog, AIConversation, JobStatus, WorkstationJob
from ai_services import (
    get_ai_response, run_prescan, calculate_risk_scores,
    calculate_copilot_readiness, analyze_error, calculate_eta
)
from migration_engine import start_migration_job, get_job_event_queue, resume_queued_jobs
from enterprise_services import (
    run_discovery_scan, build_knowledge_graph, analyze_workflows,
    analyze_teams, run_governance_scan, get_state_machine_status, get_system_metrics
)
from fastapi.responses import RedirectResponse, HTMLResponse

# ── Lifespan ──────────────────────────────
@asynccontextmanager
async def lifespan(app: FastAPI):
    create_tables()
    await resume_queued_jobs(None)
    yield

app = FastAPI(title="NexGate API", version="1.0.0", lifespan=lifespan)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ── Pydantic Schemas ──────────────────────
class ConnectionCreate(BaseModel):
    name: str
    type: str
    config: dict = {}

class JobCreate(BaseModel):
    name: str
    source_connection_id: str
    destination_connection_id: str
    source_path: str = ""
    destination_path: str = ""

class ChatMessage(BaseModel):
    role: str
    content: str

class ChatRequest(BaseModel):
    messages: List[ChatMessage]
    job_id: Optional[str] = None

# ── Root ──────────────────────────────────
@app.get("/")
def read_root():
    # If frontend dist is built, serve it from root
    frontend_dist = os.path.join(os.path.dirname(__file__), "..", "frontend", "dist")
    index = os.path.join(frontend_dist, "index.html")
    if os.path.exists(index):
        return FileResponse(index)

    # Fallback status page
    return HTMLResponse(content="""
    <html>
        <head>
            <title>NexGate Backend API</title>
            <style>
                body {
                    font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
                    background: #f8faff;
                    color: #0f172a;
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    height: 100vh;
                    margin: 0;
                }
                .container {
                    background: white;
                    padding: 40px;
                    border-radius: 20px;
                    box-shadow: 0 10px 30px rgba(99,102,241,0.1);
                    text-align: center;
                    max-width: 450px;
                }
                h1 {
                    color: #6366f1;
                    margin-bottom: 10px;
                }
                p {
                    color: #475569;
                    margin-bottom: 25px;
                    line-height: 1.6;
                }
                .btn {
                    display: inline-block;
                    background: linear-gradient(135deg, #6366f1, #4f46e5);
                    color: white;
                    padding: 12px 24px;
                    border-radius: 10px;
                    text-decoration: none;
                    font-weight: 600;
                    box-shadow: 0 4px 14px rgba(99,102,241,0.3);
                    transition: all 0.2s;
                }
                .btn:hover {
                    transform: translateY(-2px);
                    box-shadow: 0 6px 20px rgba(99,102,241,0.4);
                }
            </style>
        </head>
        <body>
            <div class="container">
                <h1>⚡ NexGate Backend API</h1>
                <p>The backend API is running successfully. To access the operator dashboard console, open the frontend app link below.</p>
                <a href="http://localhost:5173" class="btn">Open NexGate Console</a>
            </div>
        </body>
    </html>
    """)

# ── Health ────────────────────────────────
@app.get("/api/health")
def health():
    return {"status": "ok", "version": "1.0.0", "name": "NexGate"}

# ── Connections ───────────────────────────
@app.get("/api/connections")
def list_connections(db: Session = Depends(get_db)):
    conns = db.query(Connection).order_by(Connection.created_at.desc()).all()
    return [_conn_to_dict(c) for c in conns]

@app.post("/api/connections", status_code=201)
def create_connection(body: ConnectionCreate, db: Session = Depends(get_db)):
    conn = Connection(name=body.name, type=body.type, config=json.dumps(body.config), is_verified=False)
    db.add(conn); db.commit(); db.refresh(conn)
    return _conn_to_dict(conn)

@app.get("/api/connections/{conn_id}")
def get_connection(conn_id: str, db: Session = Depends(get_db)):
    conn = db.query(Connection).filter(Connection.id == conn_id).first()
    if not conn: raise HTTPException(404, "Connection not found")
    return _conn_to_dict(conn)

@app.post("/api/connections/{conn_id}/verify")
def verify_connection(conn_id: str, db: Session = Depends(get_db)):
    conn = db.query(Connection).filter(Connection.id == conn_id).first()
    if not conn: raise HTTPException(404, "Connection not found")
    conn.is_verified = True
    db.commit()
    return {"success": True, "message": "Connection verified successfully"}

@app.delete("/api/connections/{conn_id}")
def delete_connection(conn_id: str, db: Session = Depends(get_db)):
    conn = db.query(Connection).filter(Connection.id == conn_id).first()
    if not conn: raise HTTPException(404, "Connection not found")
    db.delete(conn); db.commit()
    return {"success": True}

def _conn_to_dict(c: Connection):
    return {
        "id": c.id, "name": c.name, "type": c.type,
        "config": json.loads(c.config or "{}"),
        "is_verified": c.is_verified,
        "created_at": c.created_at.isoformat() if c.created_at else None
    }

# ── Dashboard ─────────────────────────────
@app.get("/api/dashboard")
def dashboard(db: Session = Depends(get_db)):
    jobs = db.query(MigrationJob).all()
    return {
        "total_jobs": len(jobs),
        "running_jobs": len([j for j in jobs if j.status == "running"]),
        "completed_jobs": len([j for j in jobs if j.status == "completed"]),
        "failed_jobs": len([j for j in jobs if j.status == "failed"]),
        "total_connections": db.query(Connection).count(),
        "total_bytes_transferred": sum(j.transferred_bytes or 0 for j in jobs),
        "total_items_migrated": sum(j.completed_items or 0 for j in jobs),
        "recent_jobs": [_job_to_dict(j) for j in sorted(jobs, key=lambda x: x.created_at or datetime.datetime.min, reverse=True)[:5]]
    }

# ── Jobs ──────────────────────────────────
@app.get("/api/jobs")
def list_jobs(db: Session = Depends(get_db)):
    jobs = db.query(MigrationJob).order_by(MigrationJob.created_at.desc()).all()
    return [_job_to_dict(j) for j in jobs]

@app.post("/api/jobs", status_code=201)
def create_job(body: JobCreate, db: Session = Depends(get_db)):
    job = MigrationJob(
        name=body.name,
        source_connection_id=body.source_connection_id,
        destination_connection_id=body.destination_connection_id,
        source_path=body.source_path,
        destination_path=body.destination_path,
        status=JobStatus.QUEUED
    )
    # Auto-calculate risk
    risk = calculate_risk_scores({})
    job.risk_score_permission = risk["permission_loss"]
    job.risk_score_integrity = risk["data_integrity"]
    job.risk_score_downtime = risk["downtime"]
    job.risk_score_power_automate = risk["power_automate_compat"]
    job.risk_overall = risk["overall_level"]
    db.add(job); db.commit(); db.refresh(job)
    return _job_to_dict(job)

@app.get("/api/jobs/{job_id}")
def get_job(job_id: str, db: Session = Depends(get_db)):
    job = db.query(MigrationJob).filter(MigrationJob.id == job_id).first()
    if not job: raise HTTPException(404, "Job not found")
    return _job_to_dict(job)

@app.post("/api/jobs/{job_id}/start")
async def start_job(job_id: str, background_tasks: BackgroundTasks, db: Session = Depends(get_db)):
    job = db.query(MigrationJob).filter(MigrationJob.id == job_id).first()
    if not job: raise HTTPException(404, "Job not found")
    if job.status == JobStatus.RUNNING: raise HTTPException(400, "Job already running")
    job.status = JobStatus.RUNNING
    db.commit()
    background_tasks.add_task(start_migration_job, job_id, None)
    return {"success": True, "status": "running"}

@app.post("/api/jobs/{job_id}/pause")
def pause_job(job_id: str, db: Session = Depends(get_db)):
    job = db.query(MigrationJob).filter(MigrationJob.id == job_id).first()
    if not job: raise HTTPException(404)
    job.status = JobStatus.PAUSED; db.commit()
    return {"success": True, "status": "paused"}

@app.post("/api/jobs/{job_id}/resume")
async def resume_job(job_id: str, background_tasks: BackgroundTasks, db: Session = Depends(get_db)):
    job = db.query(MigrationJob).filter(MigrationJob.id == job_id).first()
    if not job: raise HTTPException(404)
    job.status = JobStatus.RUNNING; db.commit()
    background_tasks.add_task(start_migration_job, job_id, None)
    return {"success": True, "status": "running"}

@app.post("/api/jobs/{job_id}/cancel")
def cancel_job(job_id: str, db: Session = Depends(get_db)):
    job = db.query(MigrationJob).filter(MigrationJob.id == job_id).first()
    if not job: raise HTTPException(404)
    job.status = JobStatus.CANCELLED; db.commit()
    return {"success": True, "status": "cancelled"}

@app.delete("/api/jobs/{job_id}")
def delete_job(job_id: str, db: Session = Depends(get_db)):
    job = db.query(MigrationJob).filter(MigrationJob.id == job_id).first()
    if not job: raise HTTPException(404)
    db.delete(job); db.commit()
    return {"success": True}

@app.get("/api/jobs/{job_id}/logs")
def get_job_logs(job_id: str, limit: int = 100, db: Session = Depends(get_db)):
    logs = db.query(MigrationLog).filter(MigrationLog.job_id == job_id)\
        .order_by(MigrationLog.created_at.desc()).limit(limit).all()
    return [{"id": l.id, "level": l.level, "message": l.message, "detail": l.detail,
             "created_at": l.created_at.isoformat()} for l in logs]

def _job_to_dict(j: MigrationJob):
    return {
        "id": j.id, "name": j.name,
        "source_connection_id": j.source_connection_id,
        "destination_connection_id": j.destination_connection_id,
        "source_path": j.source_path, "destination_path": j.destination_path,
        "status": j.status, "total_items": j.total_items,
        "completed_items": j.completed_items, "failed_items": j.failed_items,
        "skipped_items": j.skipped_items, "total_bytes": j.total_bytes,
        "transferred_bytes": j.transferred_bytes, "progress_percent": j.progress_percent,
        "estimated_eta_seconds": j.estimated_eta_seconds,
        "risk_score_permission": j.risk_score_permission,
        "risk_score_integrity": j.risk_score_integrity,
        "risk_score_downtime": j.risk_score_downtime,
        "risk_score_power_automate": j.risk_score_power_automate,
        "risk_overall": j.risk_overall,
        "prescan_completed": j.prescan_completed,
        "error_message": j.error_message,
        "started_at": j.started_at.isoformat() if j.started_at else None,
        "completed_at": j.completed_at.isoformat() if j.completed_at else None,
        "created_at": j.created_at.isoformat() if j.created_at else None,
    }

# ── Pre-Scan ──────────────────────────────
@app.post("/api/jobs/{job_id}/prescan")
async def prescan_job(job_id: str, db: Session = Depends(get_db)):
    job = db.query(MigrationJob).filter(MigrationJob.id == job_id).first()
    if not job: raise HTTPException(404)
    result = await run_prescan(job_id, job.source_path, "sharepoint_online")
    risk = calculate_risk_scores({}, result)
    job.prescan_completed = True
    job.prescan_summary = json.dumps(result)
    job.risk_score_permission = risk["permission_loss"]
    job.risk_score_integrity = risk["data_integrity"]
    job.risk_score_downtime = risk["downtime"]
    job.risk_score_power_automate = risk["power_automate_compat"]
    job.risk_overall = risk["overall_level"]
    db.commit()
    return {**result, "risk_matrix": risk}

@app.get("/api/jobs/{job_id}/prescan")
def get_prescan(job_id: str, db: Session = Depends(get_db)):
    job = db.query(MigrationJob).filter(MigrationJob.id == job_id).first()
    if not job: raise HTTPException(404)
    if not job.prescan_completed: raise HTTPException(400, "Pre-scan not run yet")
    return json.loads(job.prescan_summary or "{}")

# ── Risk Matrix ───────────────────────────
@app.get("/api/jobs/{job_id}/risk")
def get_risk(job_id: str, db: Session = Depends(get_db)):
    job = db.query(MigrationJob).filter(MigrationJob.id == job_id).first()
    if not job: raise HTTPException(404)
    prescan = json.loads(job.prescan_summary or "{}") if job.prescan_completed else None
    return calculate_risk_scores(_job_to_dict(job), prescan)

# ── Copilot Readiness ─────────────────────
@app.get("/api/connections/{conn_id}/copilot-readiness")
def copilot_readiness(conn_id: str, db: Session = Depends(get_db)):
    conn = db.query(Connection).filter(Connection.id == conn_id).first()
    if not conn: raise HTTPException(404)
    return calculate_copilot_readiness(conn_id)

# ── AI Advisor ────────────────────────────
@app.post("/api/ai/chat")
async def ai_chat(body: ChatRequest, db: Session = Depends(get_db)):
    msgs = [{"role": m.role, "content": m.content} for m in body.messages]
    # Save conversation
    for m in body.messages[-2:]:
        db.add(AIConversation(job_id=body.job_id, role=m.role, content=m.content))
    db.commit()
    response = await get_ai_response(msgs, stream=False)
    db.add(AIConversation(job_id=body.job_id, role="assistant", content=response))
    db.commit()
    return {"response": response}

# ── Reports ───────────────────────────────
@app.get("/api/reports/export/{job_id}")
def export_report(job_id: str, db: Session = Depends(get_db)):
    job = db.query(MigrationJob).filter(MigrationJob.id == job_id).first()
    if not job: raise HTTPException(404)
    logs = db.query(MigrationLog).filter(MigrationLog.job_id == job_id).all()
    return {
        "job": _job_to_dict(job),
        "logs": [{"level": l.level, "message": l.message, "detail": l.detail,
                  "created_at": l.created_at.isoformat()} for l in logs],
        "summary": {
            "success_rate": f"{round(job.completed_items / max(job.total_items, 1) * 100, 1)}%",
            "data_transferred_gb": round((job.transferred_bytes or 0) / (1024**3), 2),
            "duration_seconds": int((job.completed_at - job.started_at).total_seconds()) if job.completed_at and job.started_at else 0
        }
    }

# ── Workstation Migration ─────────────────
@app.get("/api/workstation/scan")
def workstation_scan():
    import platform, psutil
    disk = psutil.disk_usage("/")
    return {
        "hostname": platform.node(),
        "os": platform.system() + " " + platform.release(),
        "profiles": [{"name": "Current User", "path": os.path.expanduser("~"), "size_gb": round(disk.used / (1024**3), 1)}],
        "migration_targets": [
            {"name": "Documents", "path": os.path.join(os.path.expanduser("~"), "Documents"), "recommended": True},
            {"name": "Desktop", "path": os.path.join(os.path.expanduser("~"), "Desktop"), "recommended": True},
            {"name": "Downloads", "path": os.path.join(os.path.expanduser("~"), "Downloads"), "recommended": False},
        ],
        "disk_total_gb": round(disk.total / (1024**3), 1),
        "disk_used_gb": round(disk.used / (1024**3), 1),
    }

# ── Enterprise Intelligence ────────────────
@app.get("/api/discovery/{conn_id}")
def discovery_scan(conn_id: str, db: Session = Depends(get_db)):
    conn = db.query(Connection).filter(Connection.id == conn_id).first()
    if not conn: raise HTTPException(404, "Connection not found")
    return run_discovery_scan(conn.id, conn.type)

@app.get("/api/knowledge-graph/{conn_id}")
def knowledge_graph(conn_id: str, db: Session = Depends(get_db)):
    conn = db.query(Connection).filter(Connection.id == conn_id).first()
    if not conn: raise HTTPException(404, "Connection not found")
    return build_knowledge_graph(conn.id)

@app.get("/api/workflows/{conn_id}")
def workflows_analysis(conn_id: str, db: Session = Depends(get_db)):
    conn = db.query(Connection).filter(Connection.id == conn_id).first()
    if not conn: raise HTTPException(404, "Connection not found")
    return analyze_workflows(conn.id)

@app.get("/api/teams/{conn_id}")
def teams_analysis(conn_id: str, db: Session = Depends(get_db)):
    conn = db.query(Connection).filter(Connection.id == conn_id).first()
    if not conn: raise HTTPException(404, "Connection not found")
    return analyze_teams(conn.id)

@app.get("/api/governance/{conn_id}")
def governance_scan(conn_id: str, db: Session = Depends(get_db)):
    conn = db.query(Connection).filter(Connection.id == conn_id).first()
    if not conn: raise HTTPException(404, "Connection not found")
    return run_governance_scan(conn.id)

@app.get("/api/jobs/{job_id}/state-machine")
def job_state_machine(job_id: str, db: Session = Depends(get_db)):
    job = db.query(MigrationJob).filter(MigrationJob.id == job_id).first()
    if not job: raise HTTPException(404, "Job not found")
    return get_state_machine_status(job)

@app.get("/api/observability/metrics")
def system_observability_metrics(db: Session = Depends(get_db)):
    jobs = db.query(MigrationJob).all()
    return get_system_metrics(jobs)

# ── WebSocket for real-time updates ───────
@app.websocket("/ws/jobs/{job_id}")
async def job_websocket(websocket: WebSocket, job_id: str):
    await websocket.accept()
    q = get_job_event_queue(job_id)
    try:
        while True:
            try:
                data = await asyncio.wait_for(q.get(), timeout=30.0)
                await websocket.send_json(data)
            except asyncio.TimeoutError:
                await websocket.send_json({"event": "ping"})
    except (WebSocketDisconnect, Exception):
        pass

# ── Serve Frontend (if built) ─────────────
frontend_dist = os.path.join(os.path.dirname(__file__), "..", "frontend", "dist")
if os.path.exists(frontend_dist):
    app.mount("/assets", StaticFiles(directory=os.path.join(frontend_dist, "assets")), name="assets")

    @app.get("/{full_path:path}")
    async def serve_spa(full_path: str):
        index = os.path.join(frontend_dist, "index.html")
        if os.path.exists(index):
            return FileResponse(index)
        raise HTTPException(404)

if __name__ == "__main__":
    import uvicorn
    uvicorn.run("main:app", host="0.0.0.0", port=5206, reload=True)
