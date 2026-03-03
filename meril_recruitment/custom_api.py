import frappe
import requests
import json
from frappe.utils.background_jobs import enqueue
from frappe.desk.doctype.tag.tag import add_tags
from frappe.utils import now, add_to_date, get_datetime, time_diff_in_seconds

@frappe.whitelist()
def create_assessment(url,params):
    response = requests.get(url, params=json.loads(params))
    if response.status_code == 200:
        frappe.msgprint("Mail has been sent to the Candidate")
    else:
        print(f"Error: {response.status_code}")

@frappe.whitelist()
def export_to_pdf(url,params):
    response = requests.get(url, params=json.loads(params))
# this function is override for job requisition
def validate_duplicates_job(self):
    pass

#this function is to check the all the interviewers given feedbacks
@frappe.whitelist()
def get_interview_status(interview):
    interview_feedback_count=frappe.db.count("Interview Feedback",{"interview":interview})
    interview_Doc=frappe.get_doc("Interview",interview)
    if interview_feedback_count==len(interview_Doc.interview_details):
        return True
    else:
        return False
   
def custom_submit_docs(status, appl,url=None):
    pass

# resume Extraction api for job applicant
def get_api_settings():
    """Fetch API endpoint and key from Resume OCR API Settings."""
    settings = frappe.get_single("Resume OCR API Settings")
    return settings.ocr_api_endpoint, settings.ocr_api_key

def resume_extract(self,method):
    process_resume(self.doctype, self.name)

def set_applicant_name(self,method):
    self.custom_recruiter = self.owner
    self.custom_recruiter_name=frappe.get_value("User",self.owner,"full_name")
@frappe.whitelist()
def process_resume(dt, dn):
    """Trigger on Job Applicant creation or update to process resume."""
    try:
        doc = frappe.get_doc(dt, dn)
        if doc.resume_attachment:
            frappe.logger().info(f"Processing resume for: {doc.name}")
            enqueue(process_attachment, file_url=doc.resume_attachment, job_applicant=doc.name)
    except Exception as e:
        frappe.log_error(f"Error in process_resume: {str(e)}", "Resume Processing Error")

def process_attachment(file_url, job_applicant):
    """Send the resume file to external API for processing."""
    try:
        file_doc = frappe.get_doc("File", {"file_url": file_url})
        file_extension = file_doc.file_name.split(".")[-1].lower()

        if file_extension not in ["pdf", "docx", "txt"]:
            raise ValueError(f"Unsupported file type: {file_extension}")

        file_path = get_absolute_path(file_url)
        if not file_path:
            raise ValueError(f"Could not determine absolute path for {file_url}")

        api_endpoint, api_key = get_api_settings()
        headers = {"api_key": api_key}

        with open(file_path, "rb") as file:
            response = requests.post(api_endpoint, headers=headers, files={"file": file})

        if response.status_code == 200:
            frappe.logger().info(f"Resume processed successfully for {job_applicant}")
            enqueue(update_job_applicant, job_applicant=job_applicant, data=response.json())
        else:
            raise ValueError(f"Resume Processing Failed: {response.text}")

    except Exception as e:
        frappe.log_error(f"Error processing resume: {str(e)}", "Resume API Error")

def update_job_applicant(job_applicant, data):
    """Update Job Applicant record with extracted details."""
    try:
        doc = frappe.get_doc("Job Applicant", job_applicant)

        # Update fields
        fields_to_update = {
            "applicant_name": "applicant_name",
            "custom_applicant_last_name_": "applicant_last_name",
            "email_id": "email_id",
            "custom_gender": "gender",
            "custom_marital_status": "marital_status",
            "phone_number": "phone_number",
            "custom_linkedin_id": "linkedin_id",
            "custom_address_line_1": "address_line_1",
            "custom_citytown": "city",
            "custom_postal_code": "postal_code"
        }
        for field, api_key in fields_to_update.items():
            doc.set(field, data.get(api_key, ""))

        # Handle Skills (String & List Support)
        skills_raw = data.get("skills", "")
        skills_list = skills_raw if isinstance(skills_raw, list) else [s.strip() for s in skills_raw.split(",") if s.strip()]
        doc.skills = ", ".join(skills_list)

        # Add tags for skills
        for skill in skills_list:
            try:
                frappe.call("frappe.desk.doctype.tag.tag.add_tag", tag=skill, dt="Job Applicant", dn=job_applicant)
            except Exception as tag_error:
                frappe.logger().info(f"Error adding tag {skill}: {str(tag_error)}")  # Logging instead of error log

        # Update Work Experience
        doc.set("custom_previous_work_experience", [])
        for exp in data.get("previous_work_experience", []):
            doc.append("custom_previous_work_experience", {
                "company_name": exp.get("company_name", ""),
                "designation": exp.get("designation", ""),
                "salary": exp.get("salary", ""),
                "address": exp.get("address", ""),
                "contact": exp.get("contact", ""),
                "total_experience": exp.get("total_experience", ""),
                "custom_from_date": exp.get("from_date", ""),
                "custom_to_date_": exp.get("to_date", ""),
            })

        # Update Educational Qualification
        doc.set("custom_educational_qualification", [])
        for edu in data.get("educational_qualification", []):
            doc.append("custom_educational_qualification", {
                "school_univ": edu.get("school_university", ""),
                "level": edu.get("educational_level", ""),
                "year_of_passing": edu.get("year_of_passing", ""),
                "class_per": edu.get("pass_percentage", ""),
                "custom_additional_details": edu.get("additional_details", ""),
            })

        doc.save(ignore_permissions=True)
        frappe.db.commit()
        frappe.logger().info(f"Job Applicant {job_applicant} updated successfully.")

    except Exception as e:
        frappe.log_error(f"Error updating Job Applicant: {str(e)}", "Resume API Error")

def get_absolute_path(file_url):
    """Get absolute file path from file URL."""
    site_path = frappe.get_site_path()
    return site_path + (file_url if file_url.startswith("/private") else "/public" + file_url)
