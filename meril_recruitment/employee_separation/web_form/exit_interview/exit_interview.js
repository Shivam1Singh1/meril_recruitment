frappe.ready(function() {
	frappe.web_form.set_df_property('employee_code', 'read_only', 1);
	frappe.web_form.on('employee_code', (field, value) => {
		if (value) {
			frappe.call({
				method: "meril_recruitment.employee_separation.web_form.exit_interview.exit_interview.get_employee_details",
				args: { employee_id: value },
				callback: function(r) {
					if (r.message) {
						const { employee_name, department, designation } = r.message;
						frappe.web_form.set_values({
							employee_name, 
							department, 
							designation
						});
						frappe.web_form.set_value("email_id",r.message.custom_personal_email_id)
					}
				}
			});
		}
	});
})
$(function (){
	$(".navbar").remove();
	$(".web-footer").remove();
	})