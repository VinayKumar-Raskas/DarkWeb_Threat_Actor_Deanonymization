import uvicorn
import os
import sys

sys.path.insert(0, os.path.abspath(os.path.dirname(__file__)))

from config import HOST, PORT

if __name__ == "__main__":
    print(f"Starting Dark Web Deanonymizer ML Service on {HOST}:{PORT}...")
    uvicorn.run("main:app", host=HOST, port=PORT, reload=False)
