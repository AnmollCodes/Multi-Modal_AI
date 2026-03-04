
import os
import requests
import json

API_KEY = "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"

try:
    response = requests.get(
        "https://openrouter.ai/api/v1/models",
        headers={
            "Authorization": f"Bearer {API_KEY}",
            "HTTP-Referer": "http://localhost:5173",
            "X-Title": "MultiModalDocIntel"
        }
    )
    
    if response.status_code == 200:
        d = response.json()
        print("Success! Found models:")
        # Filter for free ones
        free_models = [m['id'] for m in d['data'] if ':free' in m['id']]
        print(json.dumps(free_models, indent=2))
        
        # Also print first 5 regular models to verify access
        print("\nTop 5 non-free models:")
        print(json.dumps([m['id'] for m in d['data'][:5]], indent=2))
    else:
        print(f"Failed: {response.status_code} - {response.text}")

except Exception as e:
    print(e)
