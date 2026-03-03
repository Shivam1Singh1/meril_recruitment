import frappe

def get_context(context):
	# do your magic here
	pass

@frappe.whitelist()
def get_employee_details(employee_id):
	emp_separation = frappe.db.exists("Employee Separation", {"employee": employee_id})
	if emp_separation:
		emp_separation_doc=frappe.get_doc("Employee Separation",emp_separation)
		return emp_separation_doc.as_dict()
	