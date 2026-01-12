from fastapi import FastAPI, Request
from fastapi.staticfiles import StaticFiles
from fastapi.responses import FileResponse, StreamingResponse
import os
import uuid
import asyncio
import json

app = FastAPI()

# serve index.html at root
@app.get("/")
async def read_index():
    return FileResponse('index.html')

# Serve static files
app.mount("/static", StaticFiles(directory="static"), name="static")

# --- AI Proxy Endpoints ---
import httpx
from dotenv import load_dotenv

load_dotenv()

# Simple state emulation
class State:
    def __init__(self):
        self.agent_sessions = {}
        self.current_session_error = None

state = State()
USER_ID = "mock_user_123"
AI_SERVICE_URL = os.getenv("AI_SERVICE_URL", "http://localhost:8080")

async def initialize_ai_session(target_agent_id: str):
    url_base = AI_SERVICE_URL
    session_id = str(uuid.uuid4())
    target_url = f"{url_base}/apps/{target_agent_id}/users/{USER_ID}/sessions/{session_id}"
    
    print(f"--- Initializing AI Session: {session_id} ---")
    print(f"Target URL: {target_url}")
    
    try:
        async with httpx.AsyncClient() as client:
            resp = await client.post(target_url, json={}, timeout=10.0)
            
            if resp.status_code in [200, 201]:
                print(f"Session Initialized Successfully: {session_id}")
                state.agent_sessions[target_agent_id] = session_id
                return True, None, session_id
            else:
                error_msg = f"HTTP {resp.status_code}: {resp.text}"
                print(f"Session Init Failed: {error_msg}")
                return False, error_msg, None
                
    except Exception as e:
        print(f"Session Init Error: {e}")
        return False, str(e), None

@app.post("/api/init_session")
async def api_init_session():
    # We init a session for 'system_prompt_agent' as requested
    success, error, session_id = await initialize_ai_session("system_prompt_agent")
    if success:
        return {"session_id": session_id}
    return {"error": error}, 500

@app.post("/api/run_sse")
async def api_run_sse(request: Request):
    data = await request.json()
    session_id = data.get("session_id") # Handled on backend mainly but passed for context
    agent_id = data.get("agent_id", "system_prompt_agent")
    # UPDATED: Use instructions from inputs
    instructions = data.get("inputs", {}).get("instructions", "")
    
    # Ensure session exists (redundant if init called, but good for robustness)
    active_session_id = state.agent_sessions.get(agent_id)
    if not active_session_id:
         success, error, active_session_id = await initialize_ai_session(agent_id)
         if not success:
             return {"error": f"Failed to init session: {error}"}, 500

    # Construct prompt parts - sending the instructions content for refinement/generation
    parts = [{"text": instructions}]
    
    request_body = {
        "appName": agent_id,
        "userId": USER_ID,
        "sessionId": active_session_id,
        "newMessage": {
            "role": "user",
            "parts": parts
        }
    }
    
    url = f"{AI_SERVICE_URL}/run_sse"
    
    async def proxy_generator():
        try:
            async with httpx.AsyncClient() as client:
                async with client.stream("POST", url, json=request_body, timeout=60.0) as response:
                    if response.status_code != 200:
                        yield f"Error: HTTP {response.status_code}"
                        return

                    async for line in response.aiter_lines():
                        if line.startswith("data:"):
                            data_str = line[5:].strip()
                            if not data_str or data_str == "[DONE]":
                                continue
                            
                            try:
                                data_json = json.loads(data_str)
                                chunk_text = ""
                                
                                # Extract text based on various schemas
                                if "content" in data_json:
                                    content = data_json["content"]
                                    if "parts" in content and isinstance(content["parts"], list):
                                        for part in content["parts"]:
                                            if "text" in part:
                                                chunk_text += part["text"]
                                elif "text" in data_json:
                                    result = data_json["text"]
                                    # Handle string or list/dict result
                                    if isinstance(result, str):
                                        chunk_text = result
                                    else:
                                        chunk_text = str(result)

                                if chunk_text:
                                    yield chunk_text
                                    
                            except json.JSONDecodeError:
                                pass
        except Exception as e:
            yield f"Error: {str(e)}"

    return StreamingResponse(proxy_generator(), media_type="text/plain")

@app.post("/api/save")
async def save_diagram(request: Request):
    # Determine path to the diagram file
    # We assume 'static/data/diagram.bpmn' relative to where main.py runs
    file_path = os.path.join("static", "data", "diagram.bpmn")
    
    # Read body (expecting plain XML or wrapped JSON)
    # Let's support text/plain XML for simplicity
    content_type = request.headers.get('content-type', '')
    
    try:
        if 'application/json' in content_type:
            data = await request.json()
            xml_content = data.get('xml', '')
        else:
            # Assume raw body is XML
            body = await request.body()
            xml_content = body.decode('utf-8')
            
        if not xml_content:
            return {"status": "error", "message": "No XML content provided"}, 400

        # BACKUP original (optional but good practice? skipping for prototype speed)
        
        with open(file_path, "w", encoding="utf-8") as f:
            f.write(xml_content)
            
        print("Diagram saved successfully.")
        return {"status": "success"}
    except Exception as e:
        print(f"Error saving diagram: {e}")
        return {"status": "error", "message": str(e)}, 500


if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)
