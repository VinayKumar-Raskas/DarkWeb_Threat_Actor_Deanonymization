import urllib.request
import urllib.error
import json
import ssl

print("=== 1. Testing Ransomware.live /groups (Default SSL) ===")
try:
    req = urllib.request.Request(
        'https://api.ransomware.live/v2/groups',
        headers={'User-Agent': 'Mozilla/5.0'}
    )
    with urllib.request.urlopen(req, timeout=12) as r:
        data = json.loads(r.read().decode('utf-8'))
        print(f"Status Code: {r.status}")
        print(f"Retrieved groups count: {len(data)}")
except Exception as e:
    print(f"Default SSL error: {e}")

print("\n=== 1B. Testing Ransomware.live /groups (Unverified SSL context) ===")
try:
    ctx = ssl._create_unverified_context()
    req = urllib.request.Request(
        'https://api.ransomware.live/v2/groups',
        headers={'User-Agent': 'Mozilla/5.0'}
    )
    with urllib.request.urlopen(req, context=ctx, timeout=12) as r:
        data = json.loads(r.read().decode('utf-8'))
        print(f"Status Code: {r.status}")
        print(f"Retrieved groups count: {len(data)}")
        if data and isinstance(data, list):
            sample = [g.get('name') for g in data[:5] if isinstance(g, dict)]
            print(f"Sample 5 live ransomware groups: {sample}")
except Exception as e:
    print(f"Unverified SSL error: {e}")

print("\n=== 1C. Testing Ransomware.live /recentvictims (Unverified SSL) ===")
try:
    ctx = ssl._create_unverified_context()
    req = urllib.request.Request(
        'https://api.ransomware.live/v2/recentvictims',
        headers={'User-Agent': 'Mozilla/5.0'}
    )
    with urllib.request.urlopen(req, context=ctx, timeout=12) as r:
        data = json.loads(r.read().decode('utf-8'))
        print(f"Status Code: {r.status}")
        print(f"Retrieved victims count: {len(data)}")
        if data and isinstance(data, list):
            sample = [{'victim': v.get('victim'), 'group': v.get('group')} for v in data[:3] if isinstance(v, dict)]
            print(f"Sample victims: {sample}")
except Exception as e:
    print(f"Victims error: {e}")

print("\n=== 2. Testing AlienVault OTX (Subscribed Pulses) ===")
try:
    req = urllib.request.Request(
        'https://otx.alienvault.com/api/v1/pulses/subscribed?limit=25',
        headers={'User-Agent': 'Mozilla/5.0'}
    )
    with urllib.request.urlopen(req, timeout=12) as r:
        print(f"Status Code: {r.status}")
except urllib.error.HTTPError as e:
    print(f"Actual HTTP Status Code: {e.code} ({e.reason})")
    print(f"Headers: {dict(e.headers)}")
except Exception as e:
    print(f"OTX Exception: {e}")

print("\n=== 3. Testing ThreatFox abuse.ch ===")
try:
    payload = json.dumps({'query': 'tag_info', 'tag': 'ransomware', 'limit': 10}).encode('utf-8')
    req = urllib.request.Request(
        'https://threatfox-api.abuse.ch/api/v1/',
        data=payload,
        headers={'Content-Type': 'application/json', 'User-Agent': 'Mozilla/5.0'}
    )
    with urllib.request.urlopen(req, timeout=12) as r:
        resp = json.loads(r.read().decode('utf-8'))
        print(f"Status Code: {r.status}")
        print(f"API query_status: {resp.get('query_status')}")
except urllib.error.HTTPError as e:
    print(f"Actual HTTP Status Code: {e.code} ({e.reason})")
    body = e.read().decode('utf-8', errors='replace')
    print(f"Response Body: {body}")
except Exception as e:
    print(f"ThreatFox Exception: {e}")
