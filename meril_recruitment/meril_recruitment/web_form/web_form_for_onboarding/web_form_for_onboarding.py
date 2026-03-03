import frappe, requests, time

def get_context(context):
	# do your magic here
	pass

@frappe.whitelist(allow_guest=True)
def get_applicant_details(applicant):
    if not applicant:
        return {}
    applicant_doc = frappe.get_doc('Job Applicant', applicant)	
    return applicant_doc.as_dict()


# # --------------------------------------------
# # Cygnet Fintech API Configuration
# # --------------------------------------------
# aadhaar_api_doc = frappe.get_single("Aadhaar API Settings")

# def safe_getattr(doc, attr_name, default):
#     value = getattr(doc, attr_name, "") or ""
#     return value.strip() or default

# AUTH_URL = safe_getattr(aadhaar_api_doc, 'authentication_url', 
#     "https://api.cygnetfintech.com/iamapi/authenticate/get_token")

# AADHAAR_URL = safe_getattr(aadhaar_api_doc, 'aadhaar_validation_url', 
#     "https://api.cygnetfintech.com/apihub/Fintech/validateaadhaar")

# CLIENT_ID = safe_getattr(aadhaar_api_doc, 'client_id', 
#     "MDYwOWVkNjYtMWJiNy00OTMzLWEwNjQtMTBkNzMwNGQ5MWZi")

# CLIENT_SECRET = safe_getattr(aadhaar_api_doc, 'client_secret', 
#     "OGc2NWg1ZG83MnYxK0hvd3JsYktodz09LGduc1lVeHFzT0JaZXZzbDNBNmlVZ1ZQK1lNeHJyMmNqYklxemJTMmZIZnc9")

# TOKEN_CACHE_KEY = "cygnet_bearer_token"
# TOKEN_EXPIRY_KEY = "cygnet_bearer_token_exp"
# TOKEN_HEADROOM_SECS = 300  # refresh 5 minutes before expiry


# # ---------------- Token cache ----------------
# def get_token_from_cache():
#     """Return cached token if still valid."""
#     cache = frappe.cache()
#     token = cache.get_value(TOKEN_CACHE_KEY)
#     expiry = cache.get_value(TOKEN_EXPIRY_KEY)
#     now = int(time.time())

#     if token and expiry and now < int(expiry) - TOKEN_HEADROOM_SECS:
#         return token
#     return None


# def save_token(token: str, expires_in: int):
#     """Store token and expiry time in cache."""
#     cache = frappe.cache()
#     cache.set_value(TOKEN_CACHE_KEY, token)
#     cache.set_value(TOKEN_EXPIRY_KEY, int(time.time()) + int(expires_in or 3600))


# # ---------------- Fetch token ----------------
# def fetch_token() -> str | None:
#     """Fetch a new bearer token via multipart/form-data like Postman."""
#     try:
#         payload = {
#             "client_id": CLIENT_ID,
#             "client_secret": CLIENT_SECRET,
#         }
#         headers = {}
#         files=[]
#         print("#####"*20,AUTH_URL)
#         response = requests.request("POST", AUTH_URL, headers=headers, data=payload,files=files)
#         print("@"*200)
#         print(response)
#         print(response.status_code,"-------------------\n\n\n\n\n")
#         print(files,"-------------------\n\n\n\n\n")
#         # Parse response (even if 4xx)
#         try:
#             data = response.json() or {}
#             print(data,"-------------------\n\n\n\n\n")
#         except ValueError:
#             data = {}

#         # Success case
#         if response.status_code == 200 and (data.get("result") or {}).get("access_token"):
#             token = data["result"]["access_token"]
#             expires_in = (data["result"].get("expires_in") or 3600)
#             save_token(token, expires_in)
#             return token

#         # Log error if failed
#         frappe.log_error(
#         title="Cygnet Auth Failed",
#         message=f"Status: {response.status_code}\nResponse: {response.text}"
#         )
#         return None

#     except requests.RequestException as e:
#         frappe.log_error(
#             title="Cygnet Auth Request Error",
#             message=str(e)
#         )
#         return None


# def get_valid_token() -> str | None:
#     """Return a valid token, refreshing if needed."""
#     token = get_token_from_cache()
#     return token or fetch_token()


# # ---------------- Aadhaar verify ----------------
# @frappe.whitelist(allow_guest=True)
# def verify_aadhaar(aadhaar: str):
#     aadhaar = (aadhaar or "").strip()
#     print(aadhaar,"-------------------")
#     # 1️⃣ Validate format
#     if not aadhaar.isdigit() or len(aadhaar) != 12:
#         return {"ok": False, "reason": "Invalid Aadhaar format"}

#     try:
#         # 2️⃣ Get bearer token
#         token = get_valid_token()
#         if not token:
#             return {"ok": False, "reason": "Authentication failed"}

#         headers = {"Authorization": f"Bearer {token}", "Content-Type": "application/json"}

#         # 3️⃣ Call Aadhaar validate API
#         resp = requests.post(
#             AADHAAR_URL,
#             json={"id_number": aadhaar},
#             headers=headers,
#             timeout=20,
#         )

#         # Retry once if token expired mid-way
#         if resp.status_code in (401, 403):
#             token = fetch_token()
#             if not token:
#                 return {"ok": False, "reason": "Token refresh failed"}
#             headers["Authorization"] = f"Bearer {token}"
#             resp = requests.post(
#                 AADHAAR_URL,
#                 json={"id_number": aadhaar},
#                 headers=headers,
#                 timeout=20,
#             )

#         try:
#             data = resp.json() or {}
#             print(data,"-------------------")
#         except ValueError:
#             data = {}

#         # 4️⃣ Success
#         if resp.status_code == 200 and data.get("success") is True:
#             return {"ok": True}

#         # 5️⃣ In progress
#         if resp.status_code == 202 or "progress" in str(data).lower():
#             return {"ok": False, "reason": "Verification in progress. Try again."}

#         # 6️⃣ Invalid / failed
#         reason = data.get("message") or data.get("error") or f"Verification failed ({resp.status_code})"
#         return {"ok": False, "reason": reason}

#     except requests.Timeout:
#         return {"ok": False, "reason": "Request timed out. Please try again."}
#     except requests.RequestException as e:
#         frappe.log_error(f"Aadhaar verify network error: {e}")
#         return {"ok": False, "reason": "Network error"}
#     except Exception as e:
#         frappe.log_error(
#             title="Aadhaar Verify Error",
#             message=frappe.get_traceback()
#         )
#         return {"ok": False, "reason": "Server error"}


@frappe.whitelist(allow_guest=True)
def verify_aadhaar(aadhaar: str):
    aadhaar = (aadhaar or "").strip()

    if not aadhaar.isdigit() or len(aadhaar) != 12:
        return {
            "ok": False,
            "reason": "Aadhaar must be exactly 12 digits"
        }

    return {
        "ok": True
    }
