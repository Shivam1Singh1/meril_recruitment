import json
import frappe
from nextai.funnel.doctype.funnel_task.awaiting_actions.chatnext_assistant_multi_actions import select_event_from_options

@frappe.whitelist()
def get_bussiness_hod_approvals():
    try:
        user_id = frappe.session.user
        roles = set(frappe.get_roles(user_id))
        rows = frappe.get_all(
            "ToDo",
            filters={
                "reference_type": "Employee Onboarding",
                "status": "Open",
                "docstatus": ["<", 2],
            },
            fields=["name", "reference_name", "allocated_to", "role"],
            order_by="modified desc",
        )

        data = []
        for r in rows:
            if r.allocated_to == user_id or ((not r.allocated_to) and r.role and r.role in roles):
                if not r.reference_name:
                    continue
                try:
                    doc = frappe.get_doc("Employee Onboarding", r.reference_name)
                except frappe.DoesNotExistError:
                    continue

                activities = [d.as_dict() for d in getattr(doc, "activities", [])]

                data.append({
                    "name": r.name,
                    "reference_name": r.reference_name,
                    "job_applicant": getattr(doc, "job_applicant", None),
                    "applicant_name": getattr(doc, "custom_full_nameas_per_government_id_proof", None),
                    "date_of_joining": getattr(doc, "date_of_joining", None),
                    "department": getattr(doc, "department", None),
                    "designation": getattr(doc, "designation", None),
                    "boarding_status": getattr(doc, "boarding_status", None),
                    "activities": activities,
                })

        return {"status": "success", "status_code": 200, "data": data}

    except Exception as e:
        frappe.log_error(title="Get Business HOD Approvals Error", message=frappe.get_traceback())
        return {"status": "error", "status_code": 500, "message": str(e)}

@frappe.whitelist()
def act_approvals(selected_option=None, todo_list=None):
    try:
        if not selected_option:
            frappe.throw("selected_option is required")

        # Frappe automatically stringifies list args → normalize to list
        if isinstance(todo_list, str):
            todo_list = json.loads(todo_list)
        elif isinstance(todo_list, dict):
            todo_list = [todo_list]
        elif not isinstance(todo_list, list):
            frappe.throw("todo_list must be a list or valid JSON string")

        processed = 0
        for row in todo_list:
            if not isinstance(row, dict):
                continue
            todo_id = row.get("name")
            if not todo_id:
                continue
            select_event_from_options(selected_option, data=json.dumps({"name": todo_id}))
            processed += 1

        return {
            "status": "success",
            "message": f"{selected_option.title()} action completed",
            "count": processed,
        }

    except Exception as e:
        frappe.log_error(frappe.get_traceback(), "act_approvals_failed")
        return {"status": "error", "message": str(e)}
