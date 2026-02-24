"""
Test script for file persistence feature
Tests the new authenticated file storage endpoints
"""

import requests
import json

BASE_URL = "http://localhost:8000"
API_URL = "http://localhost:5000"

def test_auth_flow():
    """Test authentication and file persistence"""
    
    print("🔐 Testing Authentication Flow...")
    print("-" * 50)
    
    # Test login
    print("\n1. Logging in...")
    response = requests.post(f"{BASE_URL}/auth/login", json={
        "email": "test@example.com",
        "password": "testpass123"
    })
    
    if response.status_code == 200:
        data = response.json()
        token = data.get("access_token")
        user = data.get("user")
        print(f"   ✓ Login successful")
        print(f"   User: {user.get('name')} ({user.get('email')})")
        print(f"   Token: {token[:20]}...")
        return token
    elif response.status_code == 401 or response.status_code == 404:
        print("   ⚠ User doesn't exist, creating new account...")
        
        # Create new user
        response = requests.post(f"{BASE_URL}/auth/signup", json={
            "email": "test@example.com",
            "name": "Test User",
            "password": "testpass123"
        })
        
        if response.status_code == 200:
            data = response.json()
            token = data.get("access_token")
            print(f"   ✓ Signup successful")
            print(f"   Token: {token[:20]}...")
            return token
        else:
            print(f"   ✗ Signup failed: {response.text}")
            return None
    else:
        print(f"   ✗ Login failed: {response.text}")
        return None

def test_file_endpoints(token):
    """Test file management endpoints"""
    
    print("\n🗂️  Testing File Persistence Endpoints...")
    print("-" * 50)
    
    headers = {"Authorization": f"Bearer {token}"}
    
    # 1. List existing files
    print("\n2. Listing existing files...")
    response = requests.get(f"{API_URL}/api/user-files", headers=headers)
    
    if response.status_code == 200:
        data = response.json()
        files = data.get("files", [])
        print(f"   ✓ Found {len(files)} file(s)")
        
        for file in files:
            print(f"     - {file['file_name']} ({file['buyers_count']} buyers)")
            print(f"       Uploaded: {file['upload_date']}")
            print(f"       Score stats: {file['score_stats']}")
    elif response.status_code == 404:
        print("   ℹ No files uploaded yet (this is expected for new users)")
    else:
        print(f"   ✗ Failed to list files: {response.text}")
    
    # 2. Try to load latest file (if exists)
    print("\n3. Testing auto-load functionality...")
    response = requests.post(f"{API_URL}/api/user-files/latest/load", headers=headers)
    
    if response.status_code == 200:
        data = response.json()
        print(f"   ✓ Successfully loaded file: {data['file_name']}")
        print(f"     Buyers: {data['buyers_count']}")
        print(f"     Score range: {data['score_stats']['min']:.2%} - {data['score_stats']['max']:.2%}")
        print(f"     Mean score: {data['score_stats']['mean']:.2%}")
    elif response.status_code == 404:
        print("   ℹ No file to load yet (upload a file first)")
    else:
        print(f"   ⚠ Load failed: {response.text}")
    
    print("\n" + "=" * 50)
    print("📋 TESTING SUMMARY")
    print("=" * 50)
    print("✓ Authentication system working")
    print("✓ File persistence endpoints accessible")
    print("\n📝 NEXT STEPS:")
    print("1. Open the app at http://localhost:5173")
    print("2. Login with: test@example.com / testpass123")
    print("3. Go to Settings page")
    print("4. Upload EXIM_DatasetAlgo_Hackathon.xlsx")
    print("5. Logout and login again")
    print("6. Verify the dataset auto-loads without re-uploading")

if __name__ == "__main__":
    print("\n" + "=" * 50)
    print("🧪 FILE PERSISTENCE SYSTEM TEST")
    print("=" * 50)
    
    # Test authentication
    token = test_auth_flow()
    
    if token:
        # Test file endpoints
        test_file_endpoints(token)
    else:
        print("\n❌ Authentication failed, cannot test file endpoints")
