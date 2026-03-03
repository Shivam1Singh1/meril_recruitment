# Copyright (c) 2025, Prathamesh Jadhav and contributors
# For license information, please see license.txt

import frappe
from frappe.model.document import Document


class EmpOnboardingPayload(Document):
	pass

@frappe.whitelist(allow_guest=True)
def save_or_update_method(job_offer, job_applicant, payload):
	"""Save or update payload for a specific job_offer and job_applicant."""
	doc = frappe.db.exists("Emp Onboarding Payload", {"job_offer": job_offer, "job_applicant": job_applicant})
	if doc:
		# Update existing record
		existing_doc = frappe.get_doc("Emp Onboarding Payload", doc)
		existing_doc.payload = payload
		existing_doc.save(ignore_permissions=True)
		return "Record updated successfully"
	else:
		# Create new record
		new_doc = frappe.get_doc({
			"doctype": "Emp Onboarding Payload",
			"job_offer": job_offer,
			"job_applicant": job_applicant,
			"payload": payload,
		})
		new_doc.insert(ignore_permissions=True)
		return "New record created successfully"

@frappe.whitelist(allow_guest=True)
def fetch_method(job_offer, job_applicant):
    """Fetch payload for a specific job_offer and job_applicant."""
    doc = frappe.db.exists("Emp Onboarding Payload", {"job_offer": job_offer, "job_applicant": job_applicant})
    if doc:
        existing_doc = frappe.get_doc("Emp Onboarding Payload", doc)
        return {"payload": frappe.parse_json(existing_doc.payload)}  # Ensure payload is returned as JSON
    return None
