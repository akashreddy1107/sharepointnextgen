from sqlalchemy import create_engine, Column, String, Integer, Float, DateTime, Text, Boolean, Enum as SAEnum, ForeignKey
from sqlalchemy.ext.declarative import declarative_base
from sqlalchemy.orm import sessionmaker, relationship
import uuid
import datetime
import enum

DATABASE_URL = "sqlite:///./nexgate.db"
engine = create_engine(DATABASE_URL, connect_args={"check_same_thread": False})
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
Base = declarative_base()

def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()

def generate_id():
    return str(uuid.uuid4())

class ConnectionType(str, enum.Enum):
    SHAREPOINT_ONLINE = "sharepoint_online"
    SHAREPOINT_ONPREM = "sharepoint_onprem"
    GOOGLE_DRIVE = "google_drive"
    FILE_SHARE = "file_share"
    WORKSTATION = "workstation"

class JobStatus(str, enum.Enum):
    QUEUED = "queued"
    RUNNING = "running"
    PAUSED = "paused"
    COMPLETED = "completed"
    FAILED = "failed"
    CANCELLED = "cancelled"

class ItemStatus(str, enum.Enum):
    PENDING = "pending"
    RUNNING = "running"
    COMPLETED = "completed"
    FAILED = "failed"
    SKIPPED = "skipped"

class RiskLevel(str, enum.Enum):
    LOW = "low"
    MEDIUM = "medium"
    HIGH = "high"
    CRITICAL = "critical"

class Connection(Base):
    __tablename__ = "connections"
    id = Column(String, primary_key=True, default=generate_id)
    name = Column(String, nullable=False)
    type = Column(String, nullable=False)
    config = Column(Text, nullable=False, default="{}")  # JSON config
    is_verified = Column(Boolean, default=False)
    created_at = Column(DateTime, default=datetime.datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.datetime.utcnow, onupdate=datetime.datetime.utcnow)
    jobs_as_source = relationship("MigrationJob", foreign_keys="MigrationJob.source_connection_id", back_populates="source_connection")
    jobs_as_dest = relationship("MigrationJob", foreign_keys="MigrationJob.destination_connection_id", back_populates="destination_connection")

class MigrationJob(Base):
    __tablename__ = "migration_jobs"
    id = Column(String, primary_key=True, default=generate_id)
    name = Column(String, nullable=False)
    source_connection_id = Column(String, ForeignKey("connections.id"))
    destination_connection_id = Column(String, ForeignKey("connections.id"))
    source_path = Column(String, default="")
    destination_path = Column(String, default="")
    status = Column(String, default=JobStatus.QUEUED)
    total_items = Column(Integer, default=0)
    completed_items = Column(Integer, default=0)
    failed_items = Column(Integer, default=0)
    skipped_items = Column(Integer, default=0)
    total_bytes = Column(Float, default=0)
    transferred_bytes = Column(Float, default=0)
    progress_percent = Column(Float, default=0)
    estimated_eta_seconds = Column(Integer, default=0)
    risk_score_permission = Column(Float, default=0)
    risk_score_integrity = Column(Float, default=0)
    risk_score_downtime = Column(Float, default=0)
    risk_score_power_automate = Column(Float, default=0)
    risk_overall = Column(String, default=RiskLevel.LOW)
    prescan_completed = Column(Boolean, default=False)
    prescan_summary = Column(Text, default="{}")
    error_message = Column(Text, default="")
    started_at = Column(DateTime)
    completed_at = Column(DateTime)
    created_at = Column(DateTime, default=datetime.datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.datetime.utcnow, onupdate=datetime.datetime.utcnow)
    source_connection = relationship("Connection", foreign_keys=[source_connection_id], back_populates="jobs_as_source")
    destination_connection = relationship("Connection", foreign_keys=[destination_connection_id], back_populates="jobs_as_dest")
    items = relationship("MigrationItem", back_populates="job")
    logs = relationship("MigrationLog", back_populates="job")

class MigrationItem(Base):
    __tablename__ = "migration_items"
    id = Column(String, primary_key=True, default=generate_id)
    job_id = Column(String, ForeignKey("migration_jobs.id"))
    source_path = Column(String, nullable=False)
    destination_path = Column(String, nullable=False)
    item_type = Column(String, default="file")  # file, folder, list, site
    size_bytes = Column(Float, default=0)
    status = Column(String, default=ItemStatus.PENDING)
    error_message = Column(Text, default="")
    retry_count = Column(Integer, default=0)
    created_at = Column(DateTime, default=datetime.datetime.utcnow)
    completed_at = Column(DateTime)
    job = relationship("MigrationJob", back_populates="items")

class MigrationLog(Base):
    __tablename__ = "migration_logs"
    id = Column(String, primary_key=True, default=generate_id)
    job_id = Column(String, ForeignKey("migration_jobs.id"))
    level = Column(String, default="info")  # info, warning, error, success
    message = Column(Text, nullable=False)
    detail = Column(Text, default="")
    created_at = Column(DateTime, default=datetime.datetime.utcnow)
    job = relationship("MigrationJob", back_populates="logs")

class WorkstationJob(Base):
    __tablename__ = "workstation_jobs"
    id = Column(String, primary_key=True, default=generate_id)
    name = Column(String, nullable=False)
    source_machine = Column(String, default="localhost")
    destination_connection_id = Column(String, ForeignKey("connections.id"))
    migration_profile = Column(Text, default="{}")  # JSON: which items to migrate
    status = Column(String, default=JobStatus.QUEUED)
    progress_percent = Column(Float, default=0)
    created_at = Column(DateTime, default=datetime.datetime.utcnow)

class AIConversation(Base):
    __tablename__ = "ai_conversations"
    id = Column(String, primary_key=True, default=generate_id)
    job_id = Column(String, nullable=True)
    role = Column(String, nullable=False)  # user | assistant
    content = Column(Text, nullable=False)
    created_at = Column(DateTime, default=datetime.datetime.utcnow)

def create_tables():
    Base.metadata.create_all(bind=engine)
