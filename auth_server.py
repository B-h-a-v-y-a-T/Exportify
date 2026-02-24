"""
Exportify Auth + AI Chatbot Server
Runs on port 8000 - handles authentication endpoints + AI chatbot (Ollama LLM)
"""

from fastapi import FastAPI, Depends, Request
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import Optional, Any
import uuid
from sqlalchemy.orm import Session

from database import init_db, get_db, ChatHistory as DBChatHistory, BuyerInteraction, User, ExporterPreference, SwipeFeedback
from auth import router as auth_router
from adaptive_feedback import AdaptiveFeedbackEngine, OnlinePreferenceModel

# Initialize DB tables
init_db()

app = FastAPI(title="Exportify Auth + AI API")

# Include Auth Router
app.include_router(auth_router)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ── LLM Setup ─────────────────────────────────────────────────────────────────

llm_available = False
chain = None

try:
    from langchain_ollama import OllamaLLM
    from langchain_core.prompts import ChatPromptTemplate

    template = """
You are an intelligent multilingual AI assistant for **Exportify**, a trade matchmaking platform for Indian exporters.

{user_info}

About Exportify - use this knowledge to answer questions:
- **Match Engine**: Uses AI scoring algorithms (Intent Score, Credibility, Behavioral signals) to match exporters with relevant global buyers. Shows match confidence percentages.
- **Trade Signals**: Real-time market intelligence showing demand trends, tariff changes, currency fluctuations, and emerging opportunities across regions.
- **Scoring Intelligence**: Analyzes buyer profiles using payment history, order frequency, engagement spikes, hiring growth, funding events, and market presence.
- **Outreach Studio**: Create personalized email/LinkedIn campaigns to reach potential buyers with customizable templates and engagement tracking.
- **Analytics Dashboard**: Comprehensive analytics with intent distribution, revenue breakdown, behavioral signals, risk factors, and geographic/industry breakdown.
- **TradeTracker**: Pipeline management for tracking deals through stages (New Lead → Contacted → Negotiating → Accepted/Rejected), with deal value tracking.
- **Trade Routes**: Real-time shipment tracking with animated cargo movement on maps, sea/air/road route visualization, geo-political risk zones, and ETA calculation.
- **Desktop Match & Mobile Match**: Different UI formats for the same matching engine - desktop for detailed analysis, mobile for quick swipe-based matching.

Instructions:
- Detect the language of the user's question and respond in the SAME language.
- If the user switches language, switch your response language accordingly.
- Give clear, helpful, and specific answers about Exportify features.
- Be conversational and friendly with concise answers.
- Use markdown formatting for emphasis where appropriate.
- If asked about something outside Exportify, acknowledge it but try to relate it back to trade/export context.

Conversation history:
{context}

User Question:
{question}

Answer:
"""

    model = OllamaLLM(model="qwen2.5:7b")
    prompt = ChatPromptTemplate.from_template(template)
    chain = prompt | model
    llm_available = True
    print("✅ Ollama LLM (qwen2.5:7b) loaded successfully - AI chatbot active")
except Exception as e:
    print(f"⚠️  Ollama LLM not available ({e}). Using smart fallback chatbot.")
    llm_available = False

# ── In-memory session store (for anonymous users) ─────────────────────────────
sessions: dict[str, str] = {}

# ── Optional auth dependency (doesn't fail when no token is provided) ─────────
from fastapi.security import OAuth2PasswordBearer
from database import User
import jwt

SECRET_KEY = "exportify-ultra-secret-key-change-this-in-production"
ALGORITHM = "HS256"

# This version does NOT raise on missing token
oauth2_scheme_optional = OAuth2PasswordBearer(tokenUrl="auth/login", auto_error=False)

async def get_current_user_optional(
    token: Optional[str] = Depends(oauth2_scheme_optional),
    db: Session = Depends(get_db)
) -> Optional[User]:
    """Get current user if token provided, else return None (no 401 error)."""
    if not token:
        return None
    try:
        payload = jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM])
        email = payload.get("sub")
        if not email:
            return None
        user = db.query(User).filter(User.email == email).first()
        return user
    except Exception:
        return None

# ── Chatbot Models ─────────────────────────────────────────────────────────────

class SessionResponse(BaseModel):
    session_id: str

class ChatRequest(BaseModel):
    session_id: str
    question: str

class ChatResponse(BaseModel):
    response: str
    session_id: str

# ── Smart Fallback (when Ollama is not running) ───────────────────────────────

def smart_fallback_response(question: str) -> str:
    """Detailed keyword-based responses as fallback when LLM is unavailable."""
    q = question.lower().strip()
    
    if any(w in q for w in ['hello', 'hi', 'hey', 'good morning', 'good evening']):
        return "Hey there! 👋 I'm your Exportify AI assistant. I can help you with buyer matching, trade signals, analytics, shipment tracking, and more. What would you like to know?"
    
    if any(w in q for w in ['match', 'engine', 'matching', 'buyer']):
        return ("The **Match Engine** uses AI-powered scoring to find your ideal buyers. It analyzes:\n\n"
                "• **Intent Score** – How likely a buyer is to purchase\n"
                "• **Credibility** – Payment history, certifications, response rate\n"
                "• **Behavioral Signals** – Engagement spikes, hiring growth, funding events\n\n"
                "You get a **match confidence %** for each buyer. Try the mobile swipe view for quick decisions! 🎯")
    
    if any(w in q for w in ['signal', 'trade signal', 'pulse', 'trend', 'market']):
        return ("**Trade Signals** gives you real-time market intelligence:\n\n"
                "• 📊 Demand trends by region and industry\n"
                "• 💱 Currency fluctuation alerts\n"
                "• 📰 Tariff news and policy changes\n"
                "• 🌍 Emerging opportunities in new markets\n\n"
                "Check the Trade Signals page — data refreshes continuously!")
    
    if any(w in q for w in ['score', 'scoring', 'intelligence']):
        return ("**Scoring Intelligence** ranks buyers using multiple data points:\n\n"
                "• Payment history & creditworthiness\n"
                "• Order frequency and volume trends\n"
                "• Engagement activity (profile visits, inquiries)\n"
                "• Growth indicators (hiring, funding rounds)\n\n"
                "Higher scores = higher priority leads for your exports.")
    
    if any(w in q for w in ['outreach', 'email', 'campaign', 'contact']):
        return ("**Outreach Studio** helps you reach buyers effectively:\n\n"
                "• 📧 Create personalized email campaigns\n"
                "• 📝 Customizable templates for different industries\n"
                "• 📊 Track open rates and engagement metrics\n"
                "• 🎯 Target by match confidence and buyer intent\n\n"
                "Pro tip: Buyers with 70%+ match confidence have the best response rates!")
    
    if any(w in q for w in ['analytics', 'dashboard', 'report', 'stats', 'data']):
        return ("The **Analytics Dashboard** shows your complete trade intelligence:\n\n"
                "• Intent distribution (High/Medium/Low buyers)\n"
                "• Revenue size breakdown\n"
                "• Behavioral signal analysis\n"
                "• Risk factor monitoring\n"
                "• Top countries & industries\n"
                "• AI model performance metrics\n\n"
                "Upload your dataset in Settings to see real data!")
    
    if any(w in q for w in ['track', 'tracker', 'pipeline', 'deal', 'crm']):
        return ("**TradeTracker** is your deal pipeline manager:\n\n"
                "• Track deals through stages: New Lead → Contacted → Negotiating → Won/Lost\n"
                "• Monitor deal values and conversion rates\n"
                "• Auto-generated from your match interactions\n"
                "• Won deals appear in Trade Routes for shipment tracking! 📦")
    
    if any(w in q for w in ['route', 'ship', 'shipment', 'cargo', 'map', 'delivery']):
        return ("**Trade Routes** provides real-time shipment intelligence:\n\n"
                "• 🗺️ Live cargo tracking on interactive maps\n"
                "• ✈️🚢🚛 Air, Sea, and Road route visualization\n"
                "• ⚠️ Geo-political risk zone overlays\n"
                "• ⏱️ ETA calculations based on distance and mode\n"
                "• 📍 Sea waypoints through Suez, Panama, Malacca\n\n"
                "Won deals from TradeTracker automatically appear here!")
    
    if any(w in q for w in ['risk', 'danger', 'war', 'tariff', 'sanction']):
        return ("Exportify monitors several **risk factors** for your trade routes:\n\n"
                "• 🔴 Political instability zones\n"
                "• 📊 Trade restriction levels\n"
                "• ⚠️ Active sanctions\n"
                "• 🚢 Port congestion levels\n"
                "• 💱 Currency volatility\n\n"
                "Toggle the 'Show Risk Zones' button on the Trade Routes page to visualize them on the map.")
    
    if any(w in q for w in ['upload', 'dataset', 'excel', 'csv', 'file']):
        return ("To upload your buyer dataset:\n\n"
                "1. Go to **Settings** (gear icon in sidebar)\n"
                "2. Click the upload area or drag & drop your Excel file (.xlsx)\n"
                "3. The system will automatically score all buyers using AI\n"
                "4. Results appear across Match Engine, Analytics, and other pages\n\n"
                "Your files are saved and will auto-load next time you log in! 💾")
    
    if any(w in q for w in ['how', 'what', 'help', 'feature', 'can you', 'do you']):
        return ("I can help you with all Exportify features:\n\n"
                "• **Match Engine** – Find ideal buyers with AI scoring\n"
                "• **Trade Signals** – Real-time market intelligence\n"
                "• **Analytics** – Deep data insights\n"
                "• **TradeTracker** – Deal pipeline management\n"
                "• **Trade Routes** – Shipment tracking & risk maps\n"
                "• **Outreach Studio** – Email campaign builder\n\n"
                "Just ask me about any of these! 🚀")
    
    if any(w in q for w in ['thank', 'thanks', 'bye', 'goodbye']):
        return "You're welcome! Happy exporting! 🌍 Feel free to ask anytime."
    
    return (f"Great question! While I process that, here's what I can help with:\n\n"
            "• **Match Engine** – AI-powered buyer matching\n"
            "• **Trade Signals** – Market trends & alerts\n"
            "• **Analytics** – Buyer data insights\n"
            "• **Trade Routes** – Shipment tracking\n\n"
            "Try asking about any specific feature for detailed information! 💡")

# ── Endpoints ──────────────────────────────────────────────────────────────────

@app.post("/session", response_model=SessionResponse)
async def create_session():
    """Create a new chat session"""
    session_id = str(uuid.uuid4())
    sessions[session_id] = ""
    return SessionResponse(session_id=session_id)

@app.post("/chat", response_model=ChatResponse)
async def chat(
    req: ChatRequest,
    db: Session = Depends(get_db),
    current_user: Optional[User] = Depends(get_current_user_optional)
):
    """AI-powered chatbot endpoint. Uses Ollama LLM when available, smart fallback otherwise."""
    
    # 1. Build context and user info
    context = ""
    user_info = ""
    
    if current_user:
        user_info = f"You are talking to {current_user.name} (Email: {current_user.email})."
        
        # Load last 15 messages from DB for cross-session memory
        history = db.query(DBChatHistory).filter(
            DBChatHistory.user_id == current_user.id
        ).order_by(DBChatHistory.timestamp.desc()).limit(15).all()
        
        for h in reversed(history):
            prefix = "User" if h.role == 'user' else "AI"
            context += f"{prefix}: {h.message}\n"
    else:
        context = sessions.get(req.session_id, "")

    # 2. Generate response
    if llm_available and chain:
        try:
            response = chain.invoke({
                "user_info": user_info,
                "context": context,
                "question": req.question
            })
        except Exception as e:
            print(f"⚠️  LLM invoke failed: {e}. Using fallback.")
            response = smart_fallback_response(req.question)
    else:
        response = smart_fallback_response(req.question)

    # 3. Save chat history
    if current_user:
        user_msg = DBChatHistory(
            user_id=current_user.id,
            session_id=req.session_id,
            role="user",
            message=req.question
        )
        bot_msg = DBChatHistory(
            user_id=current_user.id,
            session_id=req.session_id,
            role="bot",
            message=response
        )
        db.add(user_msg)
        db.add(bot_msg)
        db.commit()
    else:
        context += f"User: {req.question}\nAI: {response}\n"
        sessions[req.session_id] = context

    return ChatResponse(response=response, session_id=req.session_id)

@app.delete("/session/{session_id}")
async def delete_session(session_id: str):
    """Clear a chat session"""
    sessions.pop(session_id, None)
    return {"status": "ok"}

# ── Buyer Interaction Endpoints ───────────────────────────────────────────────

class BuyerInteractionRequest(BaseModel):
    buyer_name: str
    buyer_company: str = None
    buyer_country: str = None
    buyer_industry: str = None
    interaction_type: str  # 'watchlist' or 'accepted'
    match_confidence: int = None
    buyer_data: dict = {}
    outreach_status: str = 'pending'

@app.get("/api/buyer-interactions")
async def get_buyer_interactions(
    interaction_type: Optional[str] = None,
    db: Session = Depends(get_db),
    current_user: Optional[User] = Depends(get_current_user_optional)
):
    """Get all buyer interactions for the current user"""
    if not current_user:
        return {"error": "Authentication required"}, 401
    
    query = db.query(BuyerInteraction).filter(BuyerInteraction.user_id == current_user.id)
    
    if interaction_type:
        query = query.filter(BuyerInteraction.interaction_type == interaction_type)
    
    interactions = query.order_by(BuyerInteraction.added_at.desc()).all()
    
    return {
        "success": True,
        "interactions": [
            {
                "id": i.id,
                "buyer_name": i.buyer_name,
                "buyer_company": i.buyer_company,
                "buyer_country": i.buyer_country,
                "buyer_industry": i.buyer_industry,
                "interaction_type": i.interaction_type,
                "match_confidence": i.match_confidence,
                "added_at": i.added_at.isoformat() if i.added_at else None,
                "buyer_data": i.buyer_data,
                "outreach_status": i.outreach_status
            }
            for i in interactions
        ]
    }

@app.post("/api/buyer-interactions")
async def add_buyer_interaction(
    req: BuyerInteractionRequest,
    db: Session = Depends(get_db),
    current_user: Optional[User] = Depends(get_current_user_optional)
):
    """Add a buyer to watchlist or accepted list"""
    if not current_user:
        return {"error": "Authentication required"}, 401
    
    # Check if already exists
    existing = db.query(BuyerInteraction).filter(
        BuyerInteraction.user_id == current_user.id,
        BuyerInteraction.buyer_name == req.buyer_name,
        BuyerInteraction.interaction_type == req.interaction_type
    ).first()
    
    if existing:
        return {"success": False, "message": "Buyer already in this list"}
    
    interaction = BuyerInteraction(
        user_id=current_user.id,
        buyer_name=req.buyer_name,
        buyer_company=req.buyer_company,
        buyer_country=req.buyer_country,
        buyer_industry=req.buyer_industry,
        interaction_type=req.interaction_type,
        match_confidence=req.match_confidence,
        buyer_data=req.buyer_data,
        outreach_status=req.outreach_status
    )
    
    db.add(interaction)
    db.commit()
    db.refresh(interaction)
    
    return {
        "success": True,
        "message": f"Buyer added to {req.interaction_type}",
        "id": interaction.id
    }

@app.delete("/api/buyer-interactions/{interaction_id}")
async def delete_buyer_interaction(
    interaction_id: int,
    db: Session = Depends(get_db),
    current_user: Optional[User] = Depends(get_current_user_optional)
):
    """Remove a buyer interaction"""
    if not current_user:
        return {"error": "Authentication required"}, 401
    
    interaction = db.query(BuyerInteraction).filter(
        BuyerInteraction.id == interaction_id,
        BuyerInteraction.user_id == current_user.id
    ).first()
    
    if not interaction:
        return {"success": False, "message": "Interaction not found"}
    
    db.delete(interaction)
    db.commit()
    
    return {"success": True, "message": "Buyer interaction removed"}

# ── Adaptive Feedback Endpoints ───────────────────────────────────────────────

class SwipeFeedbackRequest(BaseModel):
    buyer_id: str
    decision: str  # 'accept', 'reject', 'skip'
    buyer_data: dict
    component_scores: dict  # {'industry_match': 0.8, 'geo_fit': 0.6, ...}
    final_score: float
    rank_position: int
    remaining_buyers: Optional[list] = []  # List of buyers still in the queue

class SwipeFeedbackResponse(BaseModel):
    success: bool
    message: str
    new_weights: Optional[dict] = None
    re_ranked_buyers: Optional[list] = None
    interaction_count: Optional[int] = None

class ExporterPreferenceResponse(BaseModel):
    weights: dict
    interaction_count: int
    last_updated: str
    weight_history: Optional[list] = None

@app.post("/api/adaptive-feedback", response_model=SwipeFeedbackResponse)
async def process_swipe_feedback(
    request: SwipeFeedbackRequest,
    db: Session = Depends(get_db),
    current_user: Optional[User] = Depends(get_current_user_optional)
):
    """
    Process swipe feedback and apply adaptive weight adjustment.
    
    Flow:
    1. Capture swipe decision
    2. Analyze component patterns
    3. Adjust weights based on feedback
    4. Recalculate scores for remaining buyers
    5. Return new weights and re-ranked list
    """
    if not current_user:
        return SwipeFeedbackResponse(
            success=False,
            message="Authentication required"
        )
    
    try:
        engine = AdaptiveFeedbackEngine(db)
        
        # Process feedback and get updated weights + re-ranked buyers
        new_weights, re_ranked = engine.process_swipe_feedback(
            user_id=current_user.id,
            buyer_id=request.buyer_id,
            decision=request.decision,
            buyer_data=request.buyer_data,
            component_scores=request.component_scores,
            final_score=request.final_score,
            rank_position=request.rank_position,
            remaining_buyers=request.remaining_buyers
        )
        
        # Get updated preference stats
        prefs = engine.get_or_create_preferences(current_user.id)
        
        return SwipeFeedbackResponse(
            success=True,
            message=f"Feedback processed. Weights adjusted based on {request.decision} decision.",
            new_weights=new_weights,
            re_ranked_buyers=re_ranked,
            interaction_count=prefs.interaction_count
        )
    
    except Exception as e:
        return SwipeFeedbackResponse(
            success=False,
            message=f"Error processing feedback: {str(e)}"
        )

@app.get("/api/exporter-preferences", response_model=ExporterPreferenceResponse)
async def get_exporter_preferences(
    db: Session = Depends(get_db),
    current_user: Optional[User] = Depends(get_current_user_optional)
):
    """
    Get current adaptive weight preferences for the exporter.
    Loads on session start to apply personalized scoring.
    """
    if not current_user:
        return {"error": "Authentication required"}
    
    engine = AdaptiveFeedbackEngine(db)
    prefs = engine.get_or_create_preferences(current_user.id)
    
    weights = {
        'industry_match': prefs.weight_industry_match,
        'geo_fit': prefs.weight_geo_fit,
        'capacity_match': prefs.weight_capacity_match,
        'buyer_strength': prefs.weight_buyer_strength,
        'cert_compatibility': prefs.weight_cert_compatibility
    }
    
    return ExporterPreferenceResponse(
        weights=weights,
        interaction_count=prefs.interaction_count,
        last_updated=prefs.last_updated.isoformat() if prefs.last_updated else "",
        weight_history=prefs.weight_history[-10:]  # Last 10 snapshots
    )

@app.post("/api/exporter-preferences/reset")
async def reset_exporter_preferences(
    db: Session = Depends(get_db),
    current_user: Optional[User] = Depends(get_current_user_optional)
):
    """Reset exporter preferences to default balanced weights."""
    if not current_user:
        return {"error": "Authentication required"}
    
    prefs = db.query(ExporterPreference).filter(
        ExporterPreference.user_id == current_user.id
    ).first()
    
    if prefs:
        # Reset to defaults
        prefs.weight_industry_match = 0.25
        prefs.weight_geo_fit = 0.20
        prefs.weight_capacity_match = 0.18
        prefs.weight_buyer_strength = 0.25
        prefs.weight_cert_compatibility = 0.12
        prefs.interaction_count = 0
        prefs.weight_history = []
        db.commit()
    
    return {"success": True, "message": "Preferences reset to defaults"}

@app.get("/api/feedback-analytics")
async def get_feedback_analytics(
    db: Session = Depends(get_db),
    current_user: Optional[User] = Depends(get_current_user_optional)
):
    """
    Get analytics about exporter's swipe behavior and learning progress.
    """
    if not current_user:
        return {"error": "Authentication required"}
    
    # Count decisions
    total = db.query(SwipeFeedback).filter(
        SwipeFeedback.user_id == current_user.id
    ).count()
    
    accepts = db.query(SwipeFeedback).filter(
        SwipeFeedback.user_id == current_user.id,
        SwipeFeedback.decision == 'accept'
    ).count()
    
    rejects = db.query(SwipeFeedback).filter(
        SwipeFeedback.user_id == current_user.id,
        SwipeFeedback.decision == 'reject'
    ).count()
    
    skips = db.query(SwipeFeedback).filter(
        SwipeFeedback.user_id == current_user.id,
        SwipeFeedback.decision == 'skip'
    ).count()
    
    # Get preference evolution
    prefs = db.query(ExporterPreference).filter(
        ExporterPreference.user_id == current_user.id
    ).first()
    
    return {
        "total_interactions": total,
        "accepts": accepts,
        "rejects": rejects,
        "skips": skips,
        "acceptance_rate": accepts / total if total > 0 else 0,
        "current_weights": {
            'industry_match': prefs.weight_industry_match if prefs else 0.25,
            'geo_fit': prefs.weight_geo_fit if prefs else 0.20,
            'capacity_match': prefs.weight_capacity_match if prefs else 0.18,
            'buyer_strength': prefs.weight_buyer_strength if prefs else 0.25,
            'cert_compatibility': prefs.weight_cert_compatibility if prefs else 0.12
        },
        "weight_evolution": prefs.weight_history[-20:] if prefs and prefs.weight_history else []
    }

@app.get("/health")
async def health():
    return {
        "status": "healthy",
        "service": "auth+chatbot",
        "llm_active": llm_available
    }

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)
