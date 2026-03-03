import frappe
# meril_recruitment.apis.pipeline.get_pipeline_data

@frappe.whitelist(allow_guest=True)
def get_pipeline_data():
    try:
        filters = {}
        job_openings = frappe.get_all("Job Opening", filters=filters, fields=["name", "job_title", "department"])
        if not job_openings:
            return {
                "status": "success",
                "message": "No job openings found.",
                "result": []
            }

        pipeline_data = []
        for opening in job_openings:
            applicants = frappe.get_all("Job Applicant", filters={"job_title": opening.name}, fields=["status"])
            status_counts = {
                "open": 0,
                "in_progress": 0,
                "screening": 0,
                "interview": 0,
                "accepted": 0,
                "rejected": 0,
                "hired": 0,
                "others": 0
            }
            for app in applicants:
                status = (app.status or "").lower().replace(" ", "_")
                if status in status_counts:
                    status_counts[status] += 1
                else:
                    status_counts["others"] += 1

            pipeline_data.append({
                "posting_title": opening.job_title,
                "department": opening.department,
                "total_candidates": len(applicants),
                **status_counts
            })

        return {
            "status": "success",
            "message": "OK",
            "result": pipeline_data
        }

    except frappe.DoesNotExistError as e:
        return {
            "status": "error",
            "message": f"Missing document: {str(e)}",
            "result": None
        }

    except Exception as e:
        return {
            "status": "error",
            "message": f"An unexpected error occurred: {str(e)}",
            "result": None
        }
