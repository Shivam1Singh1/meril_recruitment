frappe.ready(function() {
    frappe.web_form.set_df_property('employee_code', 'read_only', 1);
    frappe.web_form.set_df_property('resignation_id', 'read_only', 1);
    frappe.web_form.on('employee_code', (field, value) => {
        if (value) {
            frappe.call({
                method: "meril_recruitment.employee_separation.web_form.no_dues_clearance.no_dues_clearance.get_employee_details",
                args: { employee_id: value },
                callback: function(r) {
                    if (r.message) {
                        const employee = r.message;
                        const fields_to_set = {
                            "email_id": employee.personal_email,
                            "pan_card_no": employee.pan_number,
                            "aadhar_card_no": employee.custom_aadhar_number,
                            "address_of_communication": employee.current_address,
                            "cell_no": employee.cell_number,
                            "name_in_the_bank": employee.bank_name,
                            "account_no": employee.bank_ac_no,
                            "ifsc_code": employee.ifsc_code,
                            "resignation_id":employee.resignation_id
                        };

                        Object.keys(fields_to_set).forEach(field => {
                            frappe.web_form.set_value(field, fields_to_set[field]);
                        });
                    }
                }
            });
        }
    });    
});
$(document).ready(function () {
    const fields = [
        'aadhar_card_no',
        'ifsc_code',
        'pan_card_no',
        'email_id'
    ];

    fields.forEach((fieldname) => {
        $("[data-fieldname='" + fieldname + "'] input").on('change', function () {
            const value = $(this).val().trim(); 
            if (!value) {
                return;
            }

            if (fieldname === 'aadhar_card_no' && !/^\d{12}$/.test(value)) {
                frappe.msgprint('Invalid Aadhaar Number! It should be 12 digits.');
                frappe.web_form.set_value(fieldname, '');
            }

            if (fieldname === 'ifsc_code' && !/^[A-Z]{4}0[A-Z0-9]{6}$/.test(value)) {
                frappe.msgprint('Invalid IFSC Code! It should be in the correct format (e.g., ABCD0123456).');
                frappe.web_form.set_value(fieldname, '');
            }

            if (fieldname === 'pan_card_no' && !/^[A-Z]{5}\d{4}[A-Z]$/.test(value)) {
                frappe.msgprint('Invalid PAN Number! It should be in the correct format (e.g., ABCDE1234F).');
                frappe.web_form.set_value(fieldname, '');
            }

            if (fieldname === 'email_id' && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) {
                frappe.msgprint('Invalid Email ID! Please enter a valid email address.');
                frappe.web_form.set_value(fieldname, '');
            }
        });
    });
});
