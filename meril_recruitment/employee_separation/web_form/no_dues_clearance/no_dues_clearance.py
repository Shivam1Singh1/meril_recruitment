import frappe

def get_context(context):
	# do your magic here
	pass

@frappe.whitelist()
def get_employee_details(employee_id):
	employee_details=frappe.get_doc("Employee",employee_id).as_dict()
	if frappe.db.exists("Employee Separation",{"employee":employee_id}):
		employee_details["resignation_id"] = frappe.db.get_value("Employee Separation",{"employee":employee_id},"name")
	return employee_details