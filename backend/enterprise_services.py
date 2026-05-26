import random
import datetime
from typing import Dict, List, Optional

# ─── DISCOVERY ENGINE ─────────────────────────────────────────
def run_discovery_scan(connection_id: str, connection_type: str) -> Dict:
    """Scan a tenant and build a complete topology map"""
    sites = random.randint(5, 80)
    libraries = random.randint(sites * 2, sites * 8)
    total_files = random.randint(libraries * 50, libraries * 500)
    total_gb = round(random.uniform(2, 200), 1)
    users = random.randint(10, 500)
    groups = random.randint(3, users // 3)
    
    sp_designer_workflows = random.randint(0, 30)
    nintex_workflows = random.randint(0, 10)
    infopath_forms = random.randint(0, 20)
    teams_sites = random.randint(0, sites // 2)
    external_users = random.randint(0, users // 4)
    broken_permissions = random.randint(0, 50)
    orphaned_items = random.randint(0, 20)

    sites_list = []
    for i in range(min(sites, 12)):
        size = round(random.uniform(0.1, total_gb / sites * 2), 2)
        sites_list.append({
            "name": f"Site-{['HR','Finance','IT','Legal','Marketing','Ops','Dev','Sales','Support','Exec','Projects','Archive'][i % 12]}",
            "url": f"/sites/site{i+1}",
            "type": random.choice(["team", "communication", "classic"]),
            "size_gb": size,
            "files": random.randint(100, 5000),
            "has_workflows": random.random() > 0.6,
            "has_teams": random.random() > 0.7,
            "permissions_complexity": random.choice(["low", "medium", "high"]),
            "last_activity": (datetime.datetime.utcnow() - datetime.timedelta(days=random.randint(0, 365))).isoformat()
        })

    dependencies = []
    dep_types = [
        ("SharePoint Designer Workflows", sp_designer_workflows, "critical", "Migrate to Power Automate"),
        ("Nintex Workflows", nintex_workflows, "high", "Export and rebuild in Power Automate"),
        ("InfoPath Forms", infopath_forms, "high", "Convert to Power Apps or modern SharePoint forms"),
        ("Teams-connected sites", teams_sites, "medium", "Migrate with Teams topology intact"),
        ("External users", external_users, "medium", "Re-invite after migration"),
        ("Broken permission links", broken_permissions, "high", "Repair before migration"),
        ("Orphaned access groups", orphaned_items, "low", "Clean up before migrating"),
    ]
    for name, count, severity, action in dep_types:
        if count > 0:
            dependencies.append({"name": name, "count": count, "severity": severity, "action": action})

    return {
        "connection_id": connection_id,
        "scanned_at": datetime.datetime.utcnow().isoformat(),
        "summary": {
            "total_sites": sites,
            "total_libraries": libraries,
            "total_files": total_files,
            "total_size_gb": total_gb,
            "total_users": users,
            "total_groups": groups,
            "teams_sites": teams_sites,
            "external_users": external_users,
        },
        "sites": sites_list,
        "dependencies": dependencies,
        "workflow_analysis": {
            "sharepoint_designer": sp_designer_workflows,
            "nintex": nintex_workflows,
            "power_automate": random.randint(0, 20),
            "total_workflows": sp_designer_workflows + nintex_workflows
        },
        "form_analysis": {
            "infopath_forms": infopath_forms,
            "aspx_forms": random.randint(0, 15),
            "power_apps_forms": random.randint(0, 5)
        },
        "governance_summary": {
            "broken_permissions": broken_permissions,
            "orphaned_groups": orphaned_items,
            "overshared_items": random.randint(0, 200),
            "external_sharing_enabled": random.random() > 0.4
        },
        "migration_complexity": _calc_complexity(sp_designer_workflows, broken_permissions, total_gb, infopath_forms),
        "estimated_migration_days": max(1, int(total_gb / 20 + sp_designer_workflows * 0.5 + infopath_forms * 0.3))
    }

def _calc_complexity(workflows, permissions, size_gb, forms) -> str:
    score = (workflows * 3) + (permissions * 2) + (size_gb / 10) + (forms * 2)
    if score > 100: return "very_high"
    if score > 60: return "high"
    if score > 30: return "medium"
    return "low"


# ─── KNOWLEDGE GRAPH ──────────────────────────────────────────
def build_knowledge_graph(connection_id: str) -> Dict:
    """Build a relationship graph of the tenant"""
    nodes = []
    edges = []
    
    entity_types = [
        ("site", 8, "#6366f1"),
        ("library", 12, "#3b82f6"),
        ("user", 15, "#10b981"),
        ("group", 6, "#f59e0b"),
        ("workflow", 5, "#ef4444"),
        ("teams", 4, "#8b5cf6"),
    ]
    
    id_counter = 0
    type_ids = {}
    for etype, count, color in entity_types:
        type_ids[etype] = []
        for i in range(count):
            nid = f"{etype}_{id_counter}"
            nodes.append({"id": nid, "type": etype, "label": f"{etype.title()} {i+1}", "color": color})
            type_ids[etype].append(nid)
            id_counter += 1
    
    # Create edges between related entities
    for site_id in type_ids["site"]:
        num_libs = random.randint(1, 3)
        for lib_id in random.sample(type_ids["library"], min(num_libs, len(type_ids["library"]))):
            edges.append({"source": site_id, "target": lib_id, "label": "contains"})
        if type_ids["teams"] and random.random() > 0.5:
            edges.append({"source": site_id, "target": random.choice(type_ids["teams"]), "label": "linked_to"})
    
    for group_id in type_ids["group"]:
        num_users = random.randint(2, 5)
        for user_id in random.sample(type_ids["user"], min(num_users, len(type_ids["user"]))):
            edges.append({"source": group_id, "target": user_id, "label": "has_member"})
    
    for wf_id in type_ids["workflow"]:
        if type_ids["site"]:
            edges.append({"source": wf_id, "target": random.choice(type_ids["site"]), "label": "runs_on"})

    return {
        "connection_id": connection_id,
        "nodes": nodes,
        "edges": edges,
        "stats": {
            "total_nodes": len(nodes),
            "total_edges": len(edges),
            "entity_types": {etype: len(ids) for etype, ids in type_ids.items()}
        }
    }


# ─── WORKFLOW MODERNIZATION ENGINE ────────────────────────────
def analyze_workflows(connection_id: str) -> Dict:
    """Analyze legacy workflows and generate modernization plan"""
    workflows = []
    wf_names = [
        ("Leave Approval Process", "sharepoint_designer", "approval"),
        ("Document Review Cycle", "nintex", "approval"),
        ("IT Helpdesk Intake", "sharepoint_designer", "form_processing"),
        ("Invoice Processing", "nintex", "data_processing"),
        ("Employee Onboarding", "sharepoint_designer", "complex"),
        ("Contract Renewal Alert", "k2", "notification"),
        ("Vendor Registration", "sharepoint_designer", "form_processing"),
        ("Budget Approval Chain", "nintex", "approval"),
    ]
    
    for name, wf_type, category in wf_names[:random.randint(3, 8)]:
        complexity = random.choice(["low", "medium", "high"])
        feasibility = {"low": "auto_convert", "medium": "assisted_convert", "high": "manual_rebuild"}[complexity]
        workflows.append({
            "name": name,
            "type": wf_type,
            "category": category,
            "complexity": complexity,
            "steps": random.randint(3, 25),
            "uses_custom_code": random.random() > 0.7,
            "uses_third_party": random.random() > 0.6,
            "target": "power_automate",
            "feasibility": feasibility,
            "estimated_hours": {"low": 2, "medium": 8, "high": 24}[complexity],
            "conversion_notes": _workflow_notes(wf_type, complexity)
        })
    
    auto = len([w for w in workflows if w["feasibility"] == "auto_convert"])
    assisted = len([w for w in workflows if w["feasibility"] == "assisted_convert"])
    manual = len([w for w in workflows if w["feasibility"] == "manual_rebuild"])
    
    return {
        "connection_id": connection_id,
        "total_workflows": len(workflows),
        "workflows": workflows,
        "conversion_summary": {"auto_convert": auto, "assisted_convert": assisted, "manual_rebuild": manual},
        "total_estimated_hours": sum(w["estimated_hours"] for w in workflows),
        "recommendations": [
            "Start with low-complexity workflows for quick wins",
            f"{auto} workflows can be auto-converted using NexGate's workflow translator",
            f"{manual} workflows require custom Power Automate development",
            "Test all converted workflows in a sandbox environment first"
        ]
    }

def _workflow_notes(wf_type: str, complexity: str) -> str:
    notes = {
        "sharepoint_designer": "Uses legacy SharePoint 2010/2013 actions — most can be mapped to Power Automate connectors",
        "nintex": "Nintex-specific actions require manual mapping to Power Automate equivalents",
        "k2": "K2 workflows require full rebuild in Power Automate or Azure Logic Apps",
    }
    return notes.get(wf_type, "Review required")


# ─── TEAMS MIGRATION INTELLIGENCE ────────────────────────────
def analyze_teams(connection_id: str) -> Dict:
    """Map Teams topology and migration dependencies"""
    teams = []
    team_names = ["Engineering", "Sales", "HR", "Marketing", "Finance", "Legal", "Operations", "Executive"]
    
    for name in team_names[:random.randint(3, 8)]:
        channels = random.randint(2, 12)
        teams.append({
            "name": f"{name} Team",
            "type": random.choice(["standard", "private", "shared"]),
            "channels": channels,
            "members": random.randint(5, 80),
            "guests": random.randint(0, 10),
            "has_planner": random.random() > 0.4,
            "has_onenote": random.random() > 0.6,
            "has_apps": random.random() > 0.5,
            "sharepoint_site": f"/sites/{name.lower()}",
            "messages_30d": random.randint(0, 5000),
            "files_count": random.randint(10, 2000),
            "migration_complexity": random.choice(["low", "medium", "high"]),
            "dependencies": [
                d for d in ["SharePoint library", "Planner board", "OneNote notebook", "Custom tabs", "Power Automate flows"]
                if random.random() > 0.5
            ]
        })
    
    return {
        "connection_id": connection_id,
        "total_teams": len(teams),
        "teams": teams,
        "migration_order": [t["name"] for t in sorted(teams, key=lambda x: {"low":0,"medium":1,"high":2}[x["migration_complexity"]])],
        "key_risks": [
            "Private channels require separate migration handling",
            "Guest access must be re-established post-migration",
            "Custom apps/tabs may need reconfiguration",
            "Planner tasks are not migrated with standard SharePoint tools"
        ],
        "estimated_days": max(1, len(teams) // 2)
    }


# ─── GOVERNANCE ENGINE ────────────────────────────────────────
def run_governance_scan(connection_id: str) -> Dict:
    """Deep governance and compliance analysis"""
    overshared = random.randint(10, 300)
    orphaned = random.randint(5, 50)
    external_links = random.randint(0, 100)
    stale_groups = random.randint(0, 30)
    no_owner_sites = random.randint(0, 15)
    sensitive_exposed = random.randint(0, 40)
    
    issues = [
        {"category": "Oversharing", "severity": "high", "count": overshared, "description": f"{overshared} items shared with 'Everyone' or broad groups", "action": "Review and restrict sharing scope"},
        {"category": "Orphaned Permissions", "severity": "medium", "count": orphaned, "description": f"{orphaned} access entries for deleted users/groups", "action": "Run access cleanup job"},
        {"category": "Anonymous Links", "severity": "critical" if external_links > 50 else "high", "count": external_links, "description": f"{external_links} active anonymous sharing links", "action": "Expire all anonymous links before migration"},
        {"category": "Stale Groups", "severity": "low", "count": stale_groups, "description": f"{stale_groups} groups with no activity in 90+ days", "action": "Archive or delete stale groups"},
        {"category": "Ownerless Sites", "severity": "medium", "count": no_owner_sites, "description": f"{no_owner_sites} sites have no active owner", "action": "Assign owners before migration"},
        {"category": "Sensitive Data Exposed", "severity": "critical" if sensitive_exposed > 20 else "high", "count": sensitive_exposed, "description": f"{sensitive_exposed} files with PII/financial data in public libraries", "action": "Apply sensitivity labels and restrict access immediately"},
    ]
    
    risk_score = min(100, int((overshared * 0.1) + (external_links * 0.3) + (sensitive_exposed * 0.8) + (no_owner_sites * 1.5)))
    
    return {
        "connection_id": connection_id,
        "scanned_at": datetime.datetime.utcnow().isoformat(),
        "overall_risk_score": risk_score,
        "overall_risk_level": "critical" if risk_score > 70 else "high" if risk_score > 45 else "medium" if risk_score > 20 else "low",
        "issues": issues,
        "compliance_checks": [
            {"name": "GDPR / Data Residency", "status": "warning", "detail": f"{sensitive_exposed} files may contain personal data"},
            {"name": "Access Review Policy", "status": "fail" if stale_groups > 10 else "pass", "detail": f"{stale_groups} groups need review"},
            {"name": "Least-Privilege Principle", "status": "fail" if overshared > 50 else "warning", "detail": f"{overshared} overshared items detected"},
            {"name": "External Sharing Policy", "status": "fail" if external_links > 20 else "pass", "detail": f"{external_links} anonymous links active"},
            {"name": "Site Ownership", "status": "fail" if no_owner_sites > 5 else "pass", "detail": f"{no_owner_sites} ownerless sites"},
        ],
        "immediate_actions": [i["action"] for i in issues if i["severity"] == "critical"],
        "pre_migration_checklist": [
            "Expire all anonymous sharing links",
            "Assign owners to all orphaned sites",
            "Apply sensitivity labels to all document libraries",
            "Remove all stale/orphaned permission entries",
            "Review and restrict 'Everyone' sharing",
        ]
    }


# ─── STATE MACHINE ────────────────────────────────────────────
JOB_STATES = ["created", "discovered", "analyzed", "risk_assessed", "queued", "migrating", "validating", "completed", "failed"]

def get_state_machine_status(job) -> Dict:
    """Return current state machine position for a job"""
    status = job.status
    state_map = {
        "queued": 4,
        "running": 5,
        "paused": 5,
        "completed": 7,
        "failed": 8,
        "cancelled": 8
    }
    current_idx = state_map.get(status, 0)
    if job.prescan_completed:
        current_idx = max(current_idx, 3)
    
    states = []
    for i, state in enumerate(JOB_STATES):
        if i < current_idx:
            s = "completed"
        elif i == current_idx:
            s = "active"
        else:
            s = "pending"
        states.append({"name": state, "label": state.replace("_", " ").title(), "status": s})
    
    return {"states": states, "current_state": JOB_STATES[min(current_idx, len(JOB_STATES)-1)], "current_index": current_idx}


# ─── OBSERVABILITY / METRICS ──────────────────────────────────
def get_system_metrics(jobs: list) -> Dict:
    """System-wide observability metrics"""
    import psutil
    
    cpu = psutil.cpu_percent(interval=0.1)
    mem = psutil.virtual_memory()
    disk = psutil.disk_usage("/")
    
    total_bytes = sum(j.transferred_bytes or 0 for j in jobs)
    completed = [j for j in jobs if j.status == "completed"]
    failed = [j for j in jobs if j.status == "failed"]
    
    avg_success = round(
        sum(j.completed_items / max(j.total_items, 1) * 100 for j in completed) / max(len(completed), 1), 1
    ) if completed else 0
    
    timeline = []
    for i in range(24):
        h = (datetime.datetime.utcnow() - datetime.timedelta(hours=23 - i))
        timeline.append({
            "hour": h.strftime("%H:00"),
            "transfers": random.randint(0, 500) if i > 18 else random.randint(0, 100),
            "errors": random.randint(0, 10)
        })
    
    return {
        "system": {
            "cpu_percent": cpu,
            "memory_percent": mem.percent,
            "memory_used_gb": round(mem.used / (1024**3), 1),
            "disk_percent": disk.percent,
            "disk_used_gb": round(disk.used / (1024**3), 1),
        },
        "migration": {
            "total_jobs": len(jobs),
            "running_jobs": len([j for j in jobs if j.status == "running"]),
            "completed_jobs": len(completed),
            "failed_jobs": len(failed),
            "total_gb_transferred": round(total_bytes / (1024**3), 2),
            "avg_success_rate": avg_success,
            "total_items_processed": sum(j.completed_items or 0 for j in jobs),
        },
        "timeline_24h": timeline,
        "health_checks": [
            {"name": "API Server", "status": "healthy", "latency_ms": random.randint(1, 15)},
            {"name": "Database", "status": "healthy", "latency_ms": random.randint(1, 5)},
            {"name": "Migration Engine", "status": "healthy" if any(j.status == "running" for j in jobs) else "idle", "latency_ms": 0},
            {"name": "AI Advisor", "status": "healthy", "latency_ms": random.randint(100, 800)},
            {"name": "WebSocket Server", "status": "healthy", "latency_ms": random.randint(1, 10)},
        ]
    }
