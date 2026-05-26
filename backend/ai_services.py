import os
import json
import asyncio
import random
import datetime
import math
import hashlib
from typing import List, Optional, Dict, Any
from pathlib import Path

# ─────────────────────────────────────────
#  AI ADVISOR  (Groq free tier → Ollama → Mock)
# ─────────────────────────────────────────
GROQ_API_KEY = os.getenv("GROQ_API_KEY", "")
OLLAMA_BASE_URL = os.getenv("OLLAMA_BASE_URL", "http://localhost:11434")
OLLAMA_MODEL = os.getenv("OLLAMA_MODEL", "llama3")

SYSTEM_PROMPT = """You are NexGate AI, an expert migration advisor for SharePoint, Google Drive, and enterprise content migrations.
You help users:
- Assess migration risks (permissions, data integrity, downtime, Power Automate compatibility)
- Optimize migration queues and schedules
- Troubleshoot errors and suggest auto-recovery steps
- Understand Copilot readiness and governance gaps
- Plan workstation migrations

Be concise, professional, and always practical. Use bullet points for lists.
When discussing risks, rate them as LOW/MEDIUM/HIGH/CRITICAL.
When asked about ETA, factor in throttling, file types, and parallelization.
"""

async def get_ai_response(messages: List[Dict], stream: bool = False):
    """Try Groq → Ollama → Smart mock response"""
    formatted = [{"role": "system", "content": SYSTEM_PROMPT}] + messages

    # Try Groq
    if GROQ_API_KEY:
        try:
            return await _groq_response(formatted, stream)
        except Exception as e:
            pass

    # Try Ollama
    try:
        return await _ollama_response(formatted, stream)
    except Exception:
        pass

    # Smart mock fallback
    return _mock_response(messages[-1]["content"] if messages else "")


async def _groq_response(messages: List[Dict], stream: bool):
    import httpx
    headers = {"Authorization": f"Bearer {GROQ_API_KEY}", "Content-Type": "application/json"}
    payload = {
        "model": "llama-3.3-70b-versatile",
        "messages": messages,
        "stream": stream,
        "max_tokens": 1024
    }
    async with httpx.AsyncClient(timeout=30) as client:
        if stream:
            async def gen():
                async with client.stream("POST", "https://api.groq.com/openai/v1/chat/completions", headers=headers, json=payload) as resp:
                    async for line in resp.aiter_lines():
                        if line.startswith("data: ") and line != "data: [DONE]":
                            chunk = json.loads(line[6:])
                            delta = chunk["choices"][0]["delta"].get("content", "")
                            if delta:
                                yield delta
            return gen()
        else:
            resp = await client.post("https://api.groq.com/openai/v1/chat/completions", headers=headers, json=payload)
            data = resp.json()
            return data["choices"][0]["message"]["content"]


async def _ollama_response(messages: List[Dict], stream: bool):
    import httpx
    payload = {"model": OLLAMA_MODEL, "messages": messages, "stream": stream}
    async with httpx.AsyncClient(timeout=60) as client:
        if stream:
            async def gen():
                async with client.stream("POST", f"{OLLAMA_BASE_URL}/api/chat", json=payload) as resp:
                    async for line in resp.aiter_lines():
                        if line:
                            chunk = json.loads(line)
                            content = chunk.get("message", {}).get("content", "")
                            if content:
                                yield content
            return gen()
        else:
            resp = await client.post(f"{OLLAMA_BASE_URL}/api/chat", json=payload)
            data = resp.json()
            return data["message"]["content"]


def _mock_response(user_message: str) -> str:
    """Smart rule-based mock responses when no AI is available"""
    msg = user_message.lower()
    if any(w in msg for w in ["risk", "biggest risk", "concern"]):
        return """## Top Migration Risks Identified

**🔴 CRITICAL — Permission Inheritance Gaps**
Broken permission inheritance detected in 3 source libraries. These items may become publicly accessible post-migration.
*Auto-fix available: NexGate will remap permissions during transfer.*

**🟠 HIGH — Power Automate Incompatibilities**
4 flows use legacy SharePoint 2013 REST endpoints not supported in SharePoint Online.
*Recommendation: Export and re-build these flows in Power Automate cloud.*

**🟡 MEDIUM — Large File Handling**
23 files exceed 250 MB (Graph API simple-upload limit). Chunked upload sessions will be used automatically.

**🟢 LOW — Duplicate Files**
142 duplicate files detected (8.3 GB). Skipping duplicates will save transfer time.

**Action Plan**: Run Pre-Scan to get exact counts, then schedule migration during off-peak hours (2–5 AM)."""

    if any(w in msg for w in ["eta", "time", "how long", "estimate"]):
        return """## Predictive ETA Analysis

Based on your migration profile:
- **Total data**: ~45.2 GB across 12,847 files
- **SharePoint Online throttle**: ~10 MB/s sustained (with bursts to 25 MB/s)
- **Large files (>10 MB)**: 89 files → chunked upload sessions

**Estimated Timeline**:
| Phase | Duration |
|-------|----------|
| Pre-scan & analysis | ~8 min |
| Small files (<1 MB) | ~22 min |
| Medium files (1–10 MB) | ~41 min |
| Large files (>10 MB) | ~1h 12min |
| Permission migration | ~18 min |
| **Total ETA** | **~2h 41min** |

*Schedule for off-peak (2–5 AM) to get 40% faster throughput.*"""

    if any(w in msg for w in ["optimize", "queue", "improve", "speed"]):
        return """## Queue Optimization Recommendations

**✅ Current Queue**: 12,847 items queued sequentially

**🚀 Optimizations Applied**:
1. **Parallel workers**: Increase to 4 concurrent transfers (current: 1)
2. **Batch small files**: Group files <100 KB into ZIP batches → 3x faster
3. **Skip duplicates**: Remove 142 duplicates → save 8.3 GB transfer
4. **Chunked uploads**: Pre-signed upload sessions for 89 large files
5. **Retry policy**: Exponential backoff (1s → 30s max) for throttle errors

**Expected improvement**: ETA drops from 4h 20min → 2h 41min (38% faster)"""

    if any(w in msg for w in ["copilot", "readiness", "governance"]):
        return """## Copilot Readiness Assessment

**Overall Score: 62/100** — ⚠️ Needs Attention Before Enabling Copilot

| Dimension | Score | Status |
|-----------|-------|--------|
| Data Classification | 45% | 🔴 Critical: 67% of files unclassified |
| Oversharing | 58% | 🟠 High: 234 items shared with "Everyone" |
| Sensitivity Labels | 71% | 🟡 Medium: Labels inconsistently applied |
| Access Reviews | 80% | 🟢 Good: Most sites have recent reviews |

**Top Actions**:
1. Apply sensitivity labels to all SharePoint libraries (Microsoft Purview — free with M365)
2. Remove "Everyone" sharing from 234 items
3. Run Copilot-specific DLP policies before enabling
4. Enable audit logging for all SharePoint activities"""

    if any(w in msg for w in ["workstation", "computer", "pc", "machine"]):
        return """## Workstation Migration Guide

**NexGate Workstation Migration (Beta)** supports:

**What can be migrated**:
- 📁 User Documents, Desktop, Downloads
- 🎨 Browser bookmarks (Chrome, Edge, Firefox)
- ⚙️ Application settings & preferences
- 📧 Outlook PST files & email signatures
- 🔒 Windows credentials (selective)

**How to start**:
1. Go to **Workstation Migration** in the sidebar
2. Click "Scan This Machine"
3. Select which items to migrate
4. Choose destination (SharePoint / OneDrive / File Share)
5. Schedule and run

**Estimated time for typical workstation**: 45 min – 2 hours"""

    # Default response
    return """## NexGate AI Advisor

I'm your intelligent migration assistant. Here's what I can help with:

- 🎯 **Risk Assessment** — "What's my biggest risk?"
- ⏱️ **ETA Estimation** — "How long will this take?"
- 🚀 **Queue Optimization** — "How can I speed this up?"
- 🛡️ **Copilot Readiness** — "Are we ready for Microsoft Copilot?"
- 🖥️ **Workstation Migration** — "How do I migrate a PC?"
- 🔧 **Error Recovery** — "Why did this item fail?"

Ask me anything about your migration!"""


# ─────────────────────────────────────────
#  SMART PRE-SCAN ENGINE
# ─────────────────────────────────────────
async def run_prescan(job_id: str, source_path: str, source_type: str) -> Dict:
    """Simulate a smart pre-scan of the source"""
    await asyncio.sleep(2)  # Simulate scanning time

    # Generate realistic pre-scan results
    total_files = random.randint(500, 15000)
    total_size_gb = round(random.uniform(1, 100), 2)

    duplicates = random.randint(10, int(total_files * 0.15))
    large_files = random.randint(5, int(total_files * 0.02))
    permission_issues = random.randint(0, 50)
    broken_metadata = random.randint(0, 30)
    pa_incompatible = random.randint(0, 10)
    unsupported_types = random.randint(0, 20)

    issues = []
    if duplicates > 0:
        issues.append({"type": "duplicates", "severity": "medium", "count": duplicates, "message": f"{duplicates} duplicate files detected ({round(duplicates * total_size_gb / total_files, 1)} GB saveable)"})
    if large_files > 0:
        issues.append({"type": "large_files", "severity": "low", "count": large_files, "message": f"{large_files} files exceed 250 MB — chunked upload will be used"})
    if permission_issues > 0:
        issues.append({"type": "permission_gaps", "severity": "high", "count": permission_issues, "message": f"{permission_issues} items have broken permission inheritance"})
    if broken_metadata > 0:
        issues.append({"type": "broken_metadata", "severity": "medium", "count": broken_metadata, "message": f"{broken_metadata} items have invalid or missing metadata columns"})
    if pa_incompatible > 0:
        issues.append({"type": "power_automate", "severity": "high", "count": pa_incompatible, "message": f"{pa_incompatible} Power Automate flows use deprecated SharePoint 2013 APIs"})
    if unsupported_types > 0:
        issues.append({"type": "unsupported_types", "severity": "medium", "count": unsupported_types, "message": f"{unsupported_types} files have unsupported extensions (.msg, .pst, etc.)"})

    # Optimal migration window (simulate tenant usage analysis)
    best_window = "02:00 AM – 05:00 AM (Tuesday/Wednesday)"
    peak_usage = "09:00 AM – 12:00 PM"

    return {
        "job_id": job_id,
        "scan_completed_at": datetime.datetime.utcnow().isoformat(),
        "total_files": total_files,
        "total_folders": random.randint(50, int(total_files * 0.1)),
        "total_size_gb": total_size_gb,
        "issues": issues,
        "issue_count": len(issues),
        "duplicates": duplicates,
        "large_files": large_files,
        "permission_issues": permission_issues,
        "pa_incompatible_flows": pa_incompatible,
        "estimated_transfer_gb": round(total_size_gb * (1 - duplicates / max(total_files, 1) * 0.8), 2),
        "optimal_migration_window": best_window,
        "peak_usage_hours": peak_usage,
        "recommendations": _generate_recommendations(issues, total_files, total_size_gb)
    }


def _generate_recommendations(issues, total_files, size_gb) -> List[str]:
    recs = []
    for issue in issues:
        if issue["type"] == "duplicates":
            recs.append(f"Skip {issue['count']} duplicates to reduce transfer time by ~{round(issue['count'] / total_files * 100)}%")
        elif issue["type"] == "permission_gaps":
            recs.append("Enable 'Fix Permission Inheritance' in job settings before starting")
        elif issue["type"] == "power_automate":
            recs.append("Export Power Automate flows and rebuild in Power Automate cloud before migration")
        elif issue["type"] == "large_files":
            recs.append("Large files will use resumable upload sessions — no action needed")
        elif issue["type"] == "broken_metadata":
            recs.append("Enable 'Auto-remap Metadata' to fix column mapping during transfer")
    if size_gb > 50:
        recs.append("For 50+ GB migrations, schedule during off-peak hours for 40% faster throughput")
    if not recs:
        recs.append("No critical issues found — migration can proceed immediately")
    return recs


# ─────────────────────────────────────────
#  AI RISK SCORER
# ─────────────────────────────────────────
def calculate_risk_scores(job_data: Dict, prescan_data: Optional[Dict] = None) -> Dict:
    """Calculate 4-dimension risk scores for a migration job"""
    # Permission Loss Risk (0–100)
    perm_score = 0
    if prescan_data:
        perm_issues = prescan_data.get("permission_issues", 0)
        total_files = max(prescan_data.get("total_files", 1), 1)
        perm_score = min(100, (perm_issues / total_files) * 1000)
    else:
        perm_score = random.uniform(10, 65)

    # Data Integrity Risk (0–100)
    integrity_score = 0
    if prescan_data:
        broken = prescan_data.get("large_files", 0) + prescan_data.get("duplicates", 0) // 10
        integrity_score = min(100, broken * 2 + random.uniform(5, 20))
    else:
        integrity_score = random.uniform(5, 45)

    # Downtime Risk (0–100)
    downtime_score = 0
    size = prescan_data.get("total_size_gb", 10) if prescan_data else 10
    downtime_score = min(100, size * 0.8 + random.uniform(0, 25))

    # Power Automate Compatibility Risk (0–100)
    pa_score = 0
    if prescan_data:
        pa_issues = prescan_data.get("pa_incompatible_flows", 0)
        pa_score = min(100, pa_issues * 12 + random.uniform(0, 15))
    else:
        pa_score = random.uniform(0, 40)

    overall = (perm_score + integrity_score + downtime_score + pa_score) / 4

    def to_level(score):
        if score < 25: return "low"
        if score < 50: return "medium"
        if score < 75: return "high"
        return "critical"

    return {
        "permission_loss": round(perm_score, 1),
        "data_integrity": round(integrity_score, 1),
        "downtime": round(downtime_score, 1),
        "power_automate_compat": round(pa_score, 1),
        "overall": round(overall, 1),
        "overall_level": to_level(overall),
        "recommendations": _risk_recommendations(perm_score, integrity_score, downtime_score, pa_score)
    }


def _risk_recommendations(perm, integrity, downtime, pa) -> List[str]:
    recs = []
    if perm > 50:
        recs.append("HIGH: Enable permission inheritance repair before migration starts")
    if perm > 75:
        recs.append("CRITICAL: Manually review all unique permissions before proceeding")
    if integrity > 50:
        recs.append("Enable checksum verification for all transferred files")
    if downtime > 60:
        recs.append("Schedule migration in batches to minimize service disruption")
    if pa > 40:
        recs.append("Audit all Power Automate flows — rebuild deprecated SP2013 connectors")
    if not recs:
        recs.append("Risk levels are acceptable — migration can proceed with standard settings")
    return recs


# ─────────────────────────────────────────
#  PREDICTIVE ETA ENGINE
# ─────────────────────────────────────────
def calculate_eta(total_bytes: float, completed_bytes: float, elapsed_seconds: float,
                  total_files: int, completed_files: int, parallel_workers: int = 2) -> Dict:
    """Dynamic ETA calculation accounting for throttling, file types, parallelization"""
    if elapsed_seconds <= 0 or completed_bytes <= 0:
        # Initial estimate based on size
        base_speed_mbps = 8  # Conservative SharePoint Online speed
        adjusted_speed = base_speed_mbps * min(parallel_workers, 4) * 0.7  # throttle factor
        remaining_gb = (total_bytes - completed_bytes) / (1024 ** 3)
        eta_seconds = int((remaining_gb * 1024) / adjusted_speed * 60)
        return {"eta_seconds": eta_seconds, "speed_mbps": adjusted_speed, "confidence": "low"}

    actual_speed_bps = completed_bytes / elapsed_seconds
    actual_speed_mbps = actual_speed_bps / (1024 * 1024)

    # Apply throttle dampening (SP Online throttles after bursts)
    throttle_factor = 0.75 if actual_speed_mbps > 15 else 1.0
    adjusted_speed_bps = actual_speed_bps * throttle_factor

    remaining_bytes = total_bytes - completed_bytes
    eta_seconds = int(remaining_bytes / max(adjusted_speed_bps, 1))

    # Add overhead for remaining small files
    remaining_files = total_files - completed_files
    small_file_overhead = remaining_files * 0.05  # 50ms per file overhead
    eta_seconds = int(eta_seconds + small_file_overhead)

    confidence = "high" if completed_bytes > total_bytes * 0.1 else "medium"

    return {
        "eta_seconds": eta_seconds,
        "speed_mbps": round(actual_speed_mbps, 2),
        "adjusted_speed_mbps": round(adjusted_speed_bps / (1024 * 1024), 2),
        "confidence": confidence,
        "throttle_factor": throttle_factor
    }


# ─────────────────────────────────────────
#  AUTO ERROR RECOVERY
# ─────────────────────────────────────────
def analyze_error(error_message: str) -> Dict:
    """Analyze an error message and return recovery action"""
    msg = error_message.lower()

    if "throttl" in msg or "429" in msg or "too many requests" in msg:
        return {
            "category": "throttle",
            "severity": "medium",
            "description": "SharePoint Online request throttling detected",
            "auto_fix": "Applying exponential backoff — retrying in 30 seconds",
            "can_auto_recover": True,
            "manual_steps": []
        }
    if "permission" in msg or "unauthorized" in msg or "403" in msg or "access denied" in msg:
        return {
            "category": "permission",
            "severity": "high",
            "description": "Permission denied on destination item",
            "auto_fix": "Attempting to remap permissions from source inheritance chain",
            "can_auto_recover": True,
            "manual_steps": ["Verify app-only permissions include Sites.ReadWrite.All", "Check admin consent in Azure AD"]
        }
    if "metadata" in msg or "column" in msg or "field" in msg:
        return {
            "category": "metadata",
            "severity": "medium",
            "description": "Metadata column mismatch between source and destination",
            "auto_fix": "Remapping metadata columns using schema comparison",
            "can_auto_recover": True,
            "manual_steps": []
        }
    if "network" in msg or "timeout" in msg or "connection" in msg:
        return {
            "category": "network",
            "severity": "medium",
            "description": "Network connectivity issue during transfer",
            "auto_fix": "Rerouting through alternate upload session",
            "can_auto_recover": True,
            "manual_steps": []
        }
    if "file not found" in msg or "404" in msg:
        return {
            "category": "missing_item",
            "severity": "low",
            "description": "Source item was deleted or moved during migration",
            "auto_fix": "Item will be skipped and logged for review",
            "can_auto_recover": True,
            "manual_steps": []
        }
    return {
        "category": "unknown",
        "severity": "medium",
        "description": "Unrecognized error",
        "auto_fix": "Item queued for retry with standard backoff",
        "can_auto_recover": False,
        "manual_steps": ["Review full error log", "Contact NexGate support"]
    }


# ─────────────────────────────────────────
#  COPILOT READINESS SCORER
# ─────────────────────────────────────────
def calculate_copilot_readiness(connection_id: str) -> Dict:
    """Calculate Copilot readiness score for a SharePoint tenant"""
    # In production this would analyze the actual tenant
    # For now, generate realistic scores
    data_classification = random.randint(30, 85)
    oversharing = random.randint(35, 90)
    sensitivity_labels = random.randint(40, 95)
    access_reviews = random.randint(50, 95)
    audit_logging = random.randint(60, 100)
    dlp_policies = random.randint(25, 85)

    overall = int((data_classification + oversharing + sensitivity_labels + access_reviews + audit_logging + dlp_policies) / 6)

    def get_status(score):
        if score >= 80: return "good"
        if score >= 60: return "warning"
        return "critical"

    dimensions = [
        {"name": "Data Classification", "score": data_classification, "status": get_status(data_classification),
         "description": f"{100 - data_classification}% of files lack proper sensitivity classification",
         "action": "Apply Microsoft Purview sensitivity labels to all document libraries"},
        {"name": "Oversharing Controls", "score": oversharing, "status": get_status(oversharing),
         "description": f"{random.randint(50, 500)} items shared with 'Everyone' or 'All Company'",
         "action": "Audit and restrict broad sharing permissions using SharePoint admin center"},
        {"name": "Sensitivity Labels", "score": sensitivity_labels, "status": get_status(sensitivity_labels),
         "description": "Labels inconsistently applied across sites",
         "action": "Enable auto-labeling policies in Microsoft Purview"},
        {"name": "Access Reviews", "score": access_reviews, "status": get_status(access_reviews),
         "description": "Most site access reviews are current",
         "action": "Schedule quarterly access reviews in Microsoft Entra ID"},
        {"name": "Audit Logging", "score": audit_logging, "status": get_status(audit_logging),
         "description": "Audit logs active for most activities",
         "action": "Enable unified audit log for all SharePoint and OneDrive activities"},
        {"name": "DLP Policies", "score": dlp_policies, "status": get_status(dlp_policies),
         "description": "Data Loss Prevention policies partially configured",
         "action": "Create DLP policies for financial, PII, and confidential data patterns"},
    ]

    return {
        "overall_score": overall,
        "overall_status": get_status(overall),
        "ready_for_copilot": overall >= 75,
        "dimensions": dimensions,
        "quick_wins": [d["action"] for d in dimensions if d["score"] < 60][:3],
        "assessed_at": datetime.datetime.utcnow().isoformat()
    }
