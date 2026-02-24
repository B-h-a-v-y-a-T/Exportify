import datetime
import json
from typing import Any
from sqlalchemy import create_engine, Column, Integer, String, DateTime, Text, ForeignKey, JSON, LargeBinary, Float
from sqlalchemy.ext.declarative import declarative_base
from sqlalchemy.orm import sessionmaker, relationship

# Database URL - SQLite for simplicity and no setup required
SQLALCHEMY_DATABASE_URL = "sqlite:///./exportify.db"

# Create Engine
engine = create_engine(
    SQLALCHEMY_DATABASE_URL, connect_args={"check_same_thread": False}
)

# Create SessionLocal class
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)

# Base class for models
Base = declarative_base()

class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True)
    email = Column(String, unique=True, index=True, nullable=False)
    name = Column(String, nullable=False)
    password_hash = Column(String, nullable=False)
    created_at = Column(DateTime, default=datetime.datetime.utcnow)
    
    # Flexible JSON column for future-proof user data
    # Can store things like {"company": "...", "preferences": {...}, "role": "..."}
    extra_data = Column(JSON, default={})

    chat_histories = relationship("ChatHistory", back_populates="user")
    user_files = relationship("UserFile", back_populates="user")
    buyer_interactions = relationship("BuyerInteraction", back_populates="user")

class ChatHistory(Base):
    __tablename__ = "chat_histories"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"))
    session_id = Column(String, index=True)
    role = Column(String)  # 'user' or 'bot'
    message = Column(Text)
    timestamp = Column(DateTime, default=datetime.datetime.utcnow)

    user = relationship("User", back_populates="chat_histories")

class UserFile(Base):
    __tablename__ = "user_files"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), index=True, nullable=False)
    file_name = Column(String, nullable=False)
    file_type = Column(String, nullable=False)  # 'csv', 'xlsx', etc.
    file_size = Column(Integer, nullable=False)  # Size in bytes
    file_data = Column(LargeBinary, nullable=False)  # Store file as blob
    buyers_count = Column(Integer, default=0)  # Number of buyers in dataset
    upload_date = Column(DateTime, default=datetime.datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.datetime.utcnow, onupdate=datetime.datetime.utcnow)
    
    # Metadata about the scored dataset
    score_stats = Column(JSON, default={})  # Store min/max/mean scores
    
    user = relationship("User", back_populates="user_files")

class BuyerInteraction(Base):
    """Track user interactions with buyers (watchlist, accepted, rejected)"""
    __tablename__ = "buyer_interactions"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), index=True, nullable=False)
    
    # Buyer identification
    buyer_name = Column(String, nullable=False, index=True)
    buyer_company = Column(String)
    buyer_country = Column(String)
    buyer_industry = Column(String)
    
    # Interaction type: 'watchlist' or 'accepted'
    interaction_type = Column(String, nullable=False, index=True)
    
    # Additional metadata
    match_confidence = Column(Integer)  # Score at time of interaction
    added_at = Column(DateTime, default=datetime.datetime.utcnow)
    
    # Store full buyer data as JSON for reference
    buyer_data = Column(JSON, default={})
    
    # Outreach status (for accepted buyers)
    outreach_status = Column(String, default='pending')  # 'pending', 'contacted', 'responded'
    
    user = relationship("User", back_populates="buyer_interactions")

class ExporterPreference(Base):
    """Store adaptive weight preferences for each exporter"""
    __tablename__ = "exporter_preferences"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), index=True, nullable=False, unique=True)
    
    # Component weights (normalized to sum = 1)
    weight_industry_match = Column(Float, default=0.25)
    weight_geo_fit = Column(Float, default=0.20)
    weight_capacity_match = Column(Float, default=0.18)
    weight_buyer_strength = Column(Float, default=0.25)
    weight_cert_compatibility = Column(Float, default=0.12)
    
    # Metadata
    interaction_count = Column(Integer, default=0)
    last_updated = Column(DateTime, default=datetime.datetime.utcnow, onupdate=datetime.datetime.utcnow)
    
    # Learning parameters
    learning_rate = Column(Float, default=0.03)
    
    # Store full weight history as JSON for analysis
    weight_history = Column(JSON, default=[])

class SwipeFeedback(Base):
    """Store detailed feedback from swipe decisions"""
    __tablename__ = "swipe_feedback"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), index=True, nullable=False)
    
    # Buyer identification
    buyer_id = Column(String, nullable=False, index=True)
    buyer_name = Column(String)
    buyer_company = Column(String)
    buyer_country = Column(String)
    buyer_industry = Column(String)
    
    # Swipe decision: 'accept' (right), 'reject' (left), 'skip' (up)
    decision = Column(String, nullable=False, index=True)
    
    # Component scores at time of decision
    score_industry_match = Column(Float)
    score_geo_fit = Column(Float)
    score_capacity_match = Column(Float)
    score_buyer_strength = Column(Float)
    score_cert_compatibility = Column(Float)
    
    # Overall score and rank
    final_score = Column(Float)
    rank_position = Column(Integer)  # Position in the ranked list
    
    # Full feature vector and buyer data
    feature_vector = Column(JSON, default={})
    buyer_data = Column(JSON, default={})
    
    # Timestamp
    timestamp = Column(DateTime, default=datetime.datetime.utcnow, index=True)

# Dependency to get the database session
def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()

# Create tables
def init_db():
    Base.metadata.create_all(bind=engine)
