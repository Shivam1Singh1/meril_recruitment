import frappe

@frappe.whitelist()
def make_employee(source_name):
    onboarding = frappe.get_doc("Employee Onboarding", source_name)
    job_offer = frappe.get_doc("Job Offer", onboarding.job_offer) if getattr(onboarding, "job_offer", None) else None
    job_applicant = frappe.get_doc("Job Applicant", onboarding.job_applicant) if getattr(onboarding, "job_applicant", None) else None
    job_opening_creation =frappe.utils.getdate(frappe.get_value("Job Opening", job_applicant.job_title, "creation"))
    onboarding_completed_date=frappe.utils.getdate(onboarding.modified)
    duration_in_days = (onboarding_completed_date - job_opening_creation).days if job_opening_creation else None
    emp = frappe.new_doc("Employee")
    full_name = (onboarding.custom_full_nameas_per_government_id_proof or "").strip()
    parts = full_name.split()
    first = parts[0] if parts else ""
    middle = " ".join(parts[1:-1]) if len(parts) > 2 else ""
    last = parts[-1] if len(parts) > 1 else ""
    field_map = {
        "first_name": first,
        "middle_name": middle,
        "last_name": last,
        "date_of_birth": getattr(onboarding, "custom_date_of_birth", None),
        "gender": getattr(onboarding, "custom_gender", None),
        "salutation": getattr(onboarding, "custom_title", None),
        "custom_location": getattr(job_offer, "custom_location", None) if job_offer else None,
        "date_of_joining": getattr(onboarding, "date_of_joining", None),
        "final_confirmation_date": frappe.utils.add_days(getattr(onboarding, "date_of_joining", None), 180) if getattr(onboarding, "date_of_joining", None) else None,
        "company": getattr(onboarding, "company", None),
        "custom_division": getattr(job_applicant, "custom_division_finalized", None) if job_applicant else None,
        "department": getattr(job_offer, "custom_department", None) if job_offer else None,
        "designation": getattr(job_offer, "designation", None) if job_offer else None,
        "reports_to": getattr(job_applicant, "custom_reporting_head", None) if job_applicant else None,
        "custom_reports_to_name": getattr(job_applicant, "custom_reporting_head_name", None) if job_applicant else None,
        "branch": getattr(job_offer, "custom_location", None) if job_offer else None,
        "job_applicant": getattr(onboarding, "job_applicant", None),
        "custom_employee_onboarding": getattr(onboarding, "name", None),
        "scheduled_confirmation_date": getattr(job_offer, "offer_date", None) if job_offer else None,
        "cell_number": getattr(onboarding, "custom_primary_mobile_number", None),
        "personal_email": getattr(onboarding, "custom_email_id", None),
        "current_address": getattr(onboarding, "custom_permanent_address", None),
        "custom_current_address_proof": getattr(onboarding, "custom_permanent_address_proof", None),
        "custom_current_area":getattr(onboarding, "custom_current_area", None),
        "custom_current_pincode":getattr(onboarding, "custom_current_pincode", None),
        "custom_current_state":getattr(onboarding, "custom_current_state", None),        
        "custom_stateprovince": getattr(onboarding, "custom_current_state", None),
        "custom_zippin_code": getattr(onboarding, "custom_current_pincode", None),
        "permanent_address": getattr(onboarding, "custom_current_address", None) or getattr(onboarding, "custom_permanent_address", None),
        "custom_permanent_address_proof": getattr(onboarding, "custom_current_address_proof", None) or getattr(onboarding, "custom_permanent_address_proof", None),
        "custom_permanent_area":getattr(onboarding, "custom_permanent_area", None) or getattr(onboarding, "custom_current_area", None),
        "custom_permanent_pincode":getattr(onboarding, "custom_permanent_pincode", None) or getattr(onboarding, "custom_current_pincode", None),
        "custom_permanent_state":getattr(onboarding, "custom_permanent_state", None) or getattr(onboarding, "custom_current_state", None),
        "person_to_be_contacted": getattr(onboarding, "custom_name_of_emergency_contact_person", None),
        "emergency_phone_number": getattr(onboarding, "custom_emergency_contact_no", None),
        "relation": getattr(onboarding, "custom_relationship", None),
        "holiday_list": getattr(onboarding, "holiday_list", None),
        "grade": getattr(onboarding, "employee_grade", None),
        "marital_status": getattr(onboarding, "custom_marital_status", None),
        "blood_group": getattr(onboarding, "custom_blood_group", None),
        "custom_aadhar_number": getattr(onboarding, "custom_aadhar_card_number", None),
        "pan_number": getattr(onboarding, "custom_pan_card_number", None),
        "custom_uan": getattr(onboarding, "custom_uan", None),
        "education": getattr(onboarding, "custom_educational_details", None),
        "external_work_history": getattr(onboarding, "custom_previous_employment", None),
        "custom_documents_for_verification": getattr(onboarding, "custom_documents_for_verification", None),
        "default_shift":getattr(job_offer,"custom_shift",None),
        "custom_i_have_passport":getattr(onboarding,"custom_i_have_passport",None),
        "custom_passport_details":getattr(onboarding,"custom_passport_details",None),
        "custom_visa_details":getattr(onboarding,"custom_visa_details",None),
        "custom_family_details":getattr(onboarding,"custom_family_details",None),
        "custom_nominee_details":getattr(onboarding,"custom_nominee",None),  
        "custom_job_opening_created_on": job_opening_creation,
        "custom_onboarding_completed_on": onboarding_completed_date,
        "custom_duration_days": duration_in_days,      

    }

    valid = {df.fieldname for df in frappe.get_meta("Employee").fields}
    for k, v in field_map.items():
        if v not in (None, "") and k in valid:
            emp.set(k, v)

    return emp.as_dict()
