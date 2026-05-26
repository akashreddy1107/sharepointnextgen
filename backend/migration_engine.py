import asyncio
import datetime
import json
import random
import time
from typing import Dict, Optional
from sqlalchemy.orm import Session
from database import MigrationJob, MigrationItem, MigrationLog, ItemStatus, JobStatus
from ai_services import calculate_eta, analyze_error

# Global in-memory job state
_running_jobs: Dict[str, asyncio.Task] = {}
_job_start_times: Dict[str, float] = {}
_job_events: Dict[str, asyncio.Queue] = {}  # for WebSocket broadcasting


def get_job_event_queue(job_id: str) -> asyncio.Queue:
    if job_id not in _job_events:
        _job_events[job_id] = asyncio.Queue(maxsize=100)
    return _job_events[job_id]


async def broadcast_job_update(job_id: str, data: dict):
    q = get_job_event_queue(job_id)
    try:
        q.put_nowait({"job_id": job_id, **data})
    except asyncio.QueueFull:
        pass


async def start_migration_job(job_id: str, db_factory):
    """Main migration worker — runs as background task"""
    if job_id in _running_jobs:
        return  # Already running

    task = asyncio.create_task(_run_migration(job_id, db_factory))
    _running_jobs[job_id] = task
    _job_start_times[job_id] = time.time()


async def _run_migration(job_id: str, db_factory):
    """Simulate migration with realistic progress, errors, and recovery"""
    from database import SessionLocal
    db = SessionLocal()

    try:
        job = db.query(MigrationJob).filter(MigrationJob.id == job_id).first()
        if not job:
            return

        # Set running
        job.status = JobStatus.RUNNING
        job.started_at = datetime.datetime.utcnow()
        db.commit()

        await broadcast_job_update(job_id, {"event": "started", "status": "running"})
        _add_log(db, job_id, "info", "Migration started", "Worker initialized and queue loaded")

        # Generate items if not already created
        if job.total_items == 0:
            total = random.randint(100, 2000)
            job.total_items = total
            total_bytes = random.uniform(500 * 1024 * 1024, 10 * 1024 * 1024 * 1024)  # 500MB – 10GB
            job.total_bytes = total_bytes
            db.commit()
        else:
            total = job.total_items
            total_bytes = job.total_bytes

        completed = 0
        failed = 0
        skipped = 0
        transferred_bytes = 0.0
        bytes_per_item = total_bytes / max(total, 1)

        start_time = _job_start_times.get(job_id, time.time())

        for i in range(total):
            # Check if job was paused/cancelled
            db.refresh(job)
            if job.status == JobStatus.PAUSED:
                _add_log(db, job_id, "info", "Migration paused", "Waiting for resume signal")
                while True:
                    await asyncio.sleep(1)
                    db.refresh(job)
                    if job.status == JobStatus.RUNNING:
                        _add_log(db, job_id, "info", "Migration resumed", "")
                        break
                    if job.status == JobStatus.CANCELLED:
                        return
            if job.status == JobStatus.CANCELLED:
                _add_log(db, job_id, "warning", "Migration cancelled by user", "")
                return

            # Simulate processing
            await asyncio.sleep(random.uniform(0.01, 0.05))  # Fast simulation

            # Simulate occasional errors with auto-recovery
            error_chance = random.random()
            if error_chance < 0.03:  # 3% error rate
                error_msg = random.choice([
                    "429 Too Many Requests — throttled by SharePoint",
                    "403 Forbidden — permission denied on destination",
                    "Metadata column 'Department' not found in destination",
                    "Network timeout during chunked upload",
                ])
                recovery = analyze_error(error_msg)
                _add_log(db, job_id, "error", f"Error on item {i+1}: {error_msg}", f"Auto-recovery: {recovery['auto_fix']}")

                if recovery["can_auto_recover"]:
                    await asyncio.sleep(0.1)  # Simulate retry delay
                    _add_log(db, job_id, "success", f"Item {i+1} recovered: {recovery['auto_fix']}", "")
                    completed += 1
                else:
                    failed += 1
            elif error_chance < 0.05:  # 2% skip rate (duplicates)
                skipped += 1
                _add_log(db, job_id, "info", f"Item {i+1} skipped (duplicate detected)", "")
            else:
                completed += 1

            transferred_bytes += bytes_per_item * (0.95 + random.uniform(0, 0.1))

            # Update progress every 10 items or on errors
            if i % 10 == 0 or error_chance < 0.05:
                elapsed = time.time() - start_time
                eta_data = calculate_eta(total_bytes, transferred_bytes, elapsed, total, completed)

                job.completed_items = completed
                job.failed_items = failed
                job.skipped_items = skipped
                job.transferred_bytes = transferred_bytes
                job.progress_percent = round((completed + failed + skipped) / total * 100, 1)
                job.estimated_eta_seconds = eta_data["eta_seconds"]
                db.commit()

                await broadcast_job_update(job_id, {
                    "event": "progress",
                    "progress": job.progress_percent,
                    "completed": completed,
                    "failed": failed,
                    "skipped": skipped,
                    "eta_seconds": eta_data["eta_seconds"],
                    "speed_mbps": eta_data["speed_mbps"]
                })

        # Finalize
        job.status = JobStatus.COMPLETED if failed < total * 0.5 else JobStatus.FAILED
        job.completed_at = datetime.datetime.utcnow()
        job.progress_percent = 100.0
        job.completed_items = completed
        job.failed_items = failed
        job.skipped_items = skipped
        db.commit()

        _add_log(db, job_id, "success",
                 f"Migration completed: {completed} succeeded, {failed} failed, {skipped} skipped",
                 f"Total transferred: {round(transferred_bytes / (1024**3), 2)} GB")

        await broadcast_job_update(job_id, {
            "event": "completed",
            "status": job.status,
            "progress": 100,
            "completed": completed,
            "failed": failed,
            "skipped": skipped
        })

    except Exception as e:
        db.rollback()
        job = db.query(MigrationJob).filter(MigrationJob.id == job_id).first()
        if job:
            job.status = JobStatus.FAILED
            job.error_message = str(e)
            db.commit()
        _add_log(db, job_id, "error", f"Worker crashed: {str(e)}", "")
    finally:
        db.close()
        _running_jobs.pop(job_id, None)
        _job_start_times.pop(job_id, None)


def _add_log(db: Session, job_id: str, level: str, message: str, detail: str = ""):
    log = MigrationLog(job_id=job_id, level=level, message=message, detail=detail)
    db.add(log)
    db.commit()


async def resume_queued_jobs(db_factory):
    """On startup, resume any jobs that were running when server stopped"""
    from database import SessionLocal
    db = SessionLocal()
    try:
        stuck_jobs = db.query(MigrationJob).filter(
            MigrationJob.status.in_([JobStatus.RUNNING, JobStatus.QUEUED])
        ).all()
        for job in stuck_jobs:
            job.status = JobStatus.QUEUED
        db.commit()
    finally:
        db.close()
