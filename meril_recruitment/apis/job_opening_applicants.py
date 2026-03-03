import frappe

@frappe.whitelist()
def get_applicants_for_job(job_id):
    """
    Fetch all Job Applicant records related to the specified job opening.
    
    Args:
        job_id (str): The name/ID of the Job Opening
        
    Returns:
        list: List of Job Applicant records with relevant fields
    """
    return frappe.get_all(
        "Job Applicant",
        filters={"job_title": job_id},
        fields=[
            "name", "applicant_name", "email_id",
            "phone_number", "status", "custom_expected_doj",
            "creation"
        ],
        order_by="creation desc",
        limit_page_length=100
    )
