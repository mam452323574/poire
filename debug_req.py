import requests
import time

try:
    # Need to wait for server to start
    time.sleep(5)
    r = requests.get('http://localhost:3000/topic/new')
    print(f"Status Code: {r.status_code}")
    if r.status_code == 500:
        print("Server returned 500 Error")
except Exception as e:
    print(f"Connection failed: {e}")
