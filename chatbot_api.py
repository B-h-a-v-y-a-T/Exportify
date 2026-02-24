import uuid
from typing import Optional, List, Any
from fastapi import FastAPI, Depends, Request
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from sqlalchemy.orm import Session
from langchain_ollama import OllamaLLM
from langchain_core.prompts import ChatPromptTemplate

from database import init_db, get_db, ChatHistory as DBChatHistory
from auth import router as auth_router, get_current_user

# ── App Setup ──────────────────────────────────────────────────────────────────

# Initialize DB tables
init_db()

app = FastAPI(title="Exportify AI Chatbot API")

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

template = """
You are an intelligent multilingual AI assistant for Exportify.
{user_info}
Instructions:
- Detect the language of the user's question.
- Respond in the SAME language as the user.
- If the user switches language, switch your response language accordingly.
- Give clear and helpful answers.

Conversation history:
{context}

User Question:
{question}

Answer:
"""

model = OllamaLLM(model="qwen2.5:7b")
prompt = ChatPromptTemplate.from_template(template)
chain = prompt | model

# ── In-memory session store (for anonymous users) ─────────────────────────────
# Logged-in users will have their history pulled from DB

sessions: dict[str, str] = {}  # session_id -> conversation context string

# ── Request / Response Models ──────────────────────────────────────────────────

class ChatRequest(BaseModel):
    session_id: str
    question: str

class ChatResponse(BaseModel):
    response: str
    session_id: str

class SessionResponse(BaseModel):
    session_id: str

# ── Endpoints ──────────────────────────────────────────────────────────────────

@app.post("/session", response_model=SessionResponse)
async def create_session():
    """Create a new chat session and return its ID."""
    session_id = str(uuid.uuid4())
    sessions[session_id] = ""
    return SessionResponse(session_id=session_id)


@app.post("/chat", response_model=ChatResponse)
async def chat(
    req: ChatRequest, 
    db: Session = Depends(get_db),
    # Optional auth: if token provided, history is tied to user
    current_user: Optional[Any] = Depends(get_current_user)
):
    """Send a message and get an AI response."""
    
    # 1. Determine Context and User Info
    context = ""
    user_info = ""
    
    if current_user:
        user_info = f"You are talking to {current_user.name} (Email: {current_user.email})."
        
        # Load last 15 messages from DB for this user ACROSS ALL SESSIONS
        # This gives the bot "cross-session memory"
        history = db.query(DBChatHistory).filter(
            DBChatHistory.user_id == current_user.id
        ).order_by(DBChatHistory.timestamp.desc()).limit(15).all()
        
        # Reverse to get chronological order
        for h in reversed(history):
            prefix = "User" if h.role == 'user' else "AI"
            context += f"{prefix}: {h.message}\n"
    else:
        # Fallback to in-memory for anonymous
        context = sessions.get(req.session_id, "")

    # 2. Invoke LLM
    response = chain.invoke({
        "user_info": user_info,
        "context": context, 
        "question": req.question
    })

    # 3. Save History
    if current_user:
        # Save User Message
        user_msg = DBChatHistory(
            user_id=current_user.id,
            session_id=req.session_id,
            role="user",
            message=req.question
        )
        # Save Bot Response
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
        # Update in-memory
        context += f"User: {req.question}\nAI: {response}\n"
        sessions[req.session_id] = context

    return ChatResponse(response=response, session_id=req.session_id)


@app.delete("/session/{session_id}")
async def delete_session(session_id: str):
    """Clear a chat session."""
    sessions.pop(session_id, None)
    return {"status": "ok"}


@app.get("/health")
async def health():
    return {"status": "healthy"}
