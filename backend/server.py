from fastapi import FastAPI, APIRouter, HTTPException
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from pydantic import BaseModel, Field
from typing import List, Optional, Dict, Any
import uuid
from datetime import datetime
from emergentintegrations.llm.chat import LlmChat, UserMessage

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

# Create the main app without a prefix
app = FastAPI()

# Create a router with the /api prefix
api_router = APIRouter(prefix="/api")

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

# ==================== Models ====================

class MedicineInfoRequest(BaseModel):
    medicine_name: str
    language: str = "english"  # english or hindi
    user_id: Optional[str] = None

class SymptomAnalysisRequest(BaseModel):
    symptoms: str
    age_group: Optional[str] = None  # child, adult, elderly
    gender: Optional[str] = None
    language: str = "english"
    user_id: Optional[str] = None

class BookmarkRequest(BaseModel):
    user_id: str
    medicine_name: str
    medicine_info: Dict[str, Any]

class HistoryItem(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    user_id: str
    query_type: str  # "medicine" or "symptom"
    query: str
    response: Dict[str, Any]
    language: str
    timestamp: datetime = Field(default_factory=datetime.utcnow)

class Bookmark(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    user_id: str
    medicine_name: str
    medicine_info: Dict[str, Any]
    timestamp: datetime = Field(default_factory=datetime.utcnow)

# ==================== Helper Functions ====================

def get_medicine_info_prompt(medicine_name: str, language: str) -> str:
    """Generate detailed medicine information prompt"""
    base_prompt = f"""
You are MedGuide AI, a highly reliable, evidence-based medicine information assistant.

Provide comprehensive information about the medicine: {medicine_name}

Structure your response as a detailed JSON object with these sections:

1. BASIC INFORMATION
   - medicine_name: Generic + Brand names
   - category: Medicine category (e.g., analgesic, antibiotic)
   - common_uses: What the medicine is commonly used for

2. HOW TO TAKE
   - best_time: When to take (Morning/Afternoon/Evening/Night)
   - food_relation: Before or after food
   - with_what: With water/milk/avoid alcohol
   - frequency: How often (once daily, twice daily, etc.)

3. DOSAGE INFORMATION (SAFE RANGE ONLY)
   - child_dose: Typical range for children
   - adult_dose: Typical range for adults
   - elderly_dose: Typical range for elderly
   - max_daily_dose: Maximum safe daily dose
   - important_note: "⚠️ Exact dosage may vary. Always follow doctor or label instructions."

4. WHO CAN TAKE THIS
   - eligible_groups: List who can take (boys/girls/men/women/elderly)
   - pregnancy: Allowed/Avoid/Only if prescribed
   - breastfeeding: Allowed/Avoid/Only if prescribed
   - conditions: People with common conditions (diabetes, BP, liver, kidney)

5. SIDE EFFECTS & WARNINGS
   - common_side_effects: List common side effects
   - serious_side_effects: List serious side effects if any
   - when_to_stop: When to stop and see a doctor
   - drug_interactions: Commonly known interactions

6. IMPORTANT SAFETY NOTE
   - Always include: "This information is for educational purposes only and does not replace professional medical advice. Always consult a qualified doctor or pharmacist before taking any medicine."

Provide accurate, safe, and responsible medical guidance. Return ONLY valid JSON.
"""
    
    if language.lower() == "hindi":
        base_prompt += "\n\nIMPORTANT: Provide all information in Hindi language. Medical terms should be in simple Hindi."
    
    return base_prompt

def get_symptom_analysis_prompt(symptoms: str, age_group: Optional[str], gender: Optional[str], language: str) -> str:
    """Generate symptom analysis and medicine suggestion prompt"""
    context = f"Symptoms: {symptoms}"
    if age_group:
        context += f"\nAge Group: {age_group}"
    if gender:
        context += f"\nGender: {gender}"
    
    base_prompt = f"""
You are MedGuide AI, a cautious and evidence-based medical guidance assistant.

{context}

Provide symptom analysis and medicine suggestions following these CRITICAL RULES:

1. SYMPTOM ANALYSIS
   - List possible common causes (NOT a diagnosis)
   - Clearly state: "This is not a diagnosis. A doctor consultation is recommended."

2. MEDICINE SUGGESTION STRATEGY (VERY IMPORTANT)
   - Show SAFEST and MOST RECOMMENDED options FIRST
   - DO NOT recommend Paracetamol as the first option
   - Prefer newer/safer medicines
   - Show alternatives first, then common/older medicines at the bottom with warnings

3. FOR EACH SUGGESTED MEDICINE:
   - Medicine name (generic + brand)
   - When to take
   - Before/after food
   - Dosage range (NEVER exact prescription)
   - Maximum daily limit
   - Age & gender eligibility
   - Pregnancy safety status
   - Why this medicine is recommended

4. PARACETAMOL RULE
   - If included, place it at the BOTTOM
   - Clearly mention: overuse risks, liver damage warning, maximum daily dose

5. URGENT CARE WARNING
   - If symptoms are serious (chest pain, breathing issues, bleeding, high fever), immediately advise emergency medical care

Structure your response as JSON:
{{
  "symptom_analysis": {{
    "possible_causes": ["cause1", "cause2"],
    "disclaimer": "This is not a diagnosis. A doctor consultation is recommended.",
    "urgency_level": "low/medium/high"
  }},
  "recommended_medicines": [
    {{
      "priority": "first_choice/alternative/common_option",
      "medicine_name": "name",
      "category": "category",
      "why_recommended": "explanation",
      "how_to_take": {{
        "timing": "when",
        "food_relation": "before/after",
        "frequency": "how often"
      }},
      "dosage": {{
        "range": "dosage range",
        "max_daily": "max dose"
      }},
      "safety": {{
        "pregnancy": "status",
        "age_suitability": "who can take",
        "warnings": ["warning1", "warning2"]
      }}
    }}
  ],
  "non_drug_remedies": ["remedy1", "remedy2"],
  "when_to_see_doctor": ["situation1", "situation2"],
  "safety_disclaimer": "This information is for educational purposes only..."
}}

Provide accurate, cautious, and trustworthy guidance. Return ONLY valid JSON.
"""
    
    if language.lower() == "hindi":
        base_prompt += "\n\nIMPORTANT: Provide all information in Hindi language. Medical terms should be in simple Hindi."
    
    return base_prompt

async def call_llm(prompt: str, session_id: str) -> str:
    """Call LLM with the given prompt"""
    try:
        api_key = os.environ.get('EMERGENT_LLM_KEY')
        if not api_key:
            raise ValueError("EMERGENT_LLM_KEY not found in environment")
        
        # Initialize LLM chat
        chat = LlmChat(
            api_key=api_key,
            session_id=session_id,
            system_message="You are MedGuide AI, a highly reliable medical information assistant. Always provide accurate, safe, and responsible medical guidance. Return responses in valid JSON format."
        )
        
        # Use OpenAI GPT-5.2
        chat.with_model("openai", "gpt-5.2")
        
        # Create user message
        user_message = UserMessage(text=prompt)
        
        # Get response
        response = await chat.send_message(user_message)
        
        logger.info(f"LLM Response: {response[:200]}...")
        return response
        
    except Exception as e:
        logger.error(f"Error calling LLM: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Error processing request: {str(e)}")

# ==================== API Routes ====================

@api_router.get("/")
async def root():
    return {"message": "MedGuide AI API is running", "version": "1.0.0"}

@api_router.post("/medicine-info")
async def get_medicine_info(request: MedicineInfoRequest):
    """
    Get comprehensive medicine information
    """
    try:
        logger.info(f"Medicine info request: {request.medicine_name}")
        
        # Generate prompt
        prompt = get_medicine_info_prompt(request.medicine_name, request.language)
        
        # Call LLM
        session_id = f"medicine_{request.user_id or 'anonymous'}_{uuid.uuid4()}"
        response_text = await call_llm(prompt, session_id)
        
        # Parse JSON response
        import json
        try:
            # Try to extract JSON from response
            if "```json" in response_text:
                json_start = response_text.find("```json") + 7
                json_end = response_text.find("```", json_start)
                response_text = response_text[json_start:json_end].strip()
            elif "```" in response_text:
                json_start = response_text.find("```") + 3
                json_end = response_text.find("```", json_start)
                response_text = response_text[json_start:json_end].strip()
            
            medicine_info = json.loads(response_text)
        except json.JSONDecodeError:
            # If JSON parsing fails, return raw response
            medicine_info = {"raw_response": response_text}
        
        # Save to history
        if request.user_id:
            history_item = HistoryItem(
                user_id=request.user_id,
                query_type="medicine",
                query=request.medicine_name,
                response=medicine_info,
                language=request.language
            )
            await db.history.insert_one(history_item.dict())
        
        return {
            "success": True,
            "medicine_name": request.medicine_name,
            "data": medicine_info
        }
        
    except Exception as e:
        logger.error(f"Error in medicine info: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))

@api_router.post("/symptom-analysis")
async def analyze_symptoms(request: SymptomAnalysisRequest):
    """
    Analyze symptoms and suggest appropriate medicines
    """
    try:
        logger.info(f"Symptom analysis request: {request.symptoms}")
        
        # Generate prompt
        prompt = get_symptom_analysis_prompt(
            request.symptoms,
            request.age_group,
            request.gender,
            request.language
        )
        
        # Call LLM
        session_id = f"symptom_{request.user_id or 'anonymous'}_{uuid.uuid4()}"
        response_text = await call_llm(prompt, session_id)
        
        # Parse JSON response
        import json
        try:
            # Try to extract JSON from response
            if "```json" in response_text:
                json_start = response_text.find("```json") + 7
                json_end = response_text.find("```", json_start)
                response_text = response_text[json_start:json_end].strip()
            elif "```" in response_text:
                json_start = response_text.find("```") + 3
                json_end = response_text.find("```", json_start)
                response_text = response_text[json_start:json_end].strip()
            
            analysis_result = json.loads(response_text)
        except json.JSONDecodeError:
            # If JSON parsing fails, return raw response
            analysis_result = {"raw_response": response_text}
        
        # Save to history
        if request.user_id:
            history_item = HistoryItem(
                user_id=request.user_id,
                query_type="symptom",
                query=request.symptoms,
                response=analysis_result,
                language=request.language
            )
            await db.history.insert_one(history_item.dict())
        
        return {
            "success": True,
            "symptoms": request.symptoms,
            "data": analysis_result
        }
        
    except Exception as e:
        logger.error(f"Error in symptom analysis: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))

@api_router.get("/history/{user_id}")
async def get_history(user_id: str, limit: int = 20):
    """
    Get user's search history
    """
    try:
        history_items = await db.history.find(
            {"user_id": user_id}
        ).sort("timestamp", -1).limit(limit).to_list(limit)
        
        return {
            "success": True,
            "history": history_items
        }
    except Exception as e:
        logger.error(f"Error fetching history: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))

@api_router.post("/bookmark")
async def add_bookmark(request: BookmarkRequest):
    """
    Add a medicine to bookmarks
    """
    try:
        # Check if already bookmarked
        existing = await db.bookmarks.find_one({
            "user_id": request.user_id,
            "medicine_name": request.medicine_name
        })
        
        if existing:
            return {
                "success": True,
                "message": "Already bookmarked",
                "bookmark_id": existing["id"]
            }
        
        # Create bookmark
        bookmark = Bookmark(
            user_id=request.user_id,
            medicine_name=request.medicine_name,
            medicine_info=request.medicine_info
        )
        
        await db.bookmarks.insert_one(bookmark.dict())
        
        return {
            "success": True,
            "message": "Bookmark added",
            "bookmark_id": bookmark.id
        }
    except Exception as e:
        logger.error(f"Error adding bookmark: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))

@api_router.get("/bookmarks/{user_id}")
async def get_bookmarks(user_id: str):
    """
    Get user's bookmarked medicines
    """
    try:
        bookmarks = await db.bookmarks.find(
            {"user_id": user_id}
        ).sort("timestamp", -1).to_list(100)
        
        return {
            "success": True,
            "bookmarks": bookmarks
        }
    except Exception as e:
        logger.error(f"Error fetching bookmarks: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))

@api_router.delete("/bookmark/{bookmark_id}")
async def delete_bookmark(bookmark_id: str, user_id: str):
    """
    Delete a bookmark
    """
    try:
        result = await db.bookmarks.delete_one({
            "id": bookmark_id,
            "user_id": user_id
        })
        
        if result.deleted_count == 0:
            raise HTTPException(status_code=404, detail="Bookmark not found")
        
        return {
            "success": True,
            "message": "Bookmark deleted"
        }
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error deleting bookmark: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))

# Include the router in the main app
app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()