try {
    console.log("Script loaded: Starting...");

    frappe.ready(function () {
        console.log("Inside frappe.ready...");

        const formFields = [
            "job_applicant", "job_offer", "date_of_joining", "boarding_begins_on",
            "custom_passport_size_photo", "custom_title", "custom_first_name", "custom_middle_name",
            "custom_last_name", "custom_date_of_birth", "custom_fathers_full_name", "custom_primary_mobile_number",
            "custom_secondary_mobile_number", "custom_gender", "custom_nationality", "custom_email_id",
            "custom_aadhar_card_number", "custom_pan_card_number", "custom_uan", "custom_pran_number",
            "custom_passport_number", "custom_expiry_date", "custom_visa_details_if_any", "custom_marital_status",
            "custom_marriage_date", "custom_physically_challenged", "custom_details_of_physicall_challenged",
            "custom_medical_history", "custom_medical_history_of_candidate_if_any", "custom_height_in_cm", "custom_weight_in_kg",
            "custom_current_address", "custom_current_area", "custom_current_pincode", "custom_current_state",
            "custom_mark_as_a_permanent_address", "custom_permanent_address", "custom_permanent_area",
            "custom_permanent_pincode", "custom_permanent_state", "custom_educational_details",
            "custom_previously_employed", "custom_experience", "custom_previous_employment",
            "custom_family_details", "custom_nominee", "custom_emergency_contact_no",
            "custom_name_of_emergency_contact_person", "custom_relationship", "custom_email_address",
            "custom_emergency_contact_no2", "custom_name_of_emergency_contact_person2",
            "custom_relationship_of_contact_person2", "custom_email_address_of_contact_person2",
            "custom_upload_aadhar", "custom_upload_pan_card", "custom_upload_passport_if_available",
            "custom_upload_visa_if_available", "custom_marriage_certificate", "custom_uan_card_if_available",
            "custom_pran_card_if_available", "custom_experienceresignation_certificate", "custom_certificate_if_specially_challenged",
            "custom_full_name_of_employee_in_bank", "custom_name_of_bank", "custom_ifsc_code",
            "custom_cancelled_cheque_details__passbook", "custom_account_type", "custom_bank_account_no",
            "custom_confirm_bank_account_no", "custom_cancelled_chequepassbook", "custom_food_preferences",
            "custom_signature_", "custom_blood_group",
            "custom_is_relative_working_in__any_government_organization"
        ];

        // Save data directly to the Doctype
        function saveDataToDoctype() {
            console.log("Starting saveDataToDoctype...");
            const data = {};
            const params = new URLSearchParams(window.location.search);

            formFields.forEach((field) => {
                const value = frappe.web_form.get_value(field);
                if (value) {
                    data[field] = value;
                    console.log(`Field collected for saving: ${field} = ${value}`);
                }
            });

            // Send data to the server
            frappe.call({
                method: "meril_recruitment.meril_recruitment.doctype.emp_onboarding_payload.emp_onboarding_payload.save_or_update_method",
                args: {
                    job_offer: params.get("job_offer"),
                    job_applicant: params.get("job_applicant"),
                    payload: JSON.stringify(data),
                },
                callback: (r) => console.log("Data synced to Doctype:", r.message),
                error: (err) => console.error("Error saving data to Doctype:", err),
            });
        }

        function restoreDataFromDoctype() {
            console.log("Starting restoreDataFromDoctype...");
            const params = new URLSearchParams(window.location.search);

            frappe.call({
                method: "meril_recruitment.meril_recruitment.doctype.emp_onboarding_payload.emp_onboarding_payload.fetch_method",
                args: {
                    job_offer: params.get("job_offer"),
                    job_applicant: params.get("job_applicant"),
                },
                callback: (r) => {
                    if (r.message) {
                        console.log("Restored payload from server:", r.message);

                        const savedData = r.message.payload || {};
                        console.log("Processed payload for restoration:", savedData);

                        formFields.forEach((field) => {
                            if (savedData[field]) {
                                frappe.web_form.set_value(field, savedData[field]);
                                console.log(`Restored field: ${field} = ${savedData[field]}`);
                            }
                        });
                    } else {
                        console.log("No data found for restoration.");
                    }
                },
                error: (err) => console.error("Error fetching data from Doctype:", err),
            });
        }

        // Handle custom logic for checkbox
        frappe.web_form.on('custom_mark_as_a_permanent_address', (field, value) => {
            if (value == 0) {
                frappe.web_form.set_df_property('custom_permanent_address', 'reqd', 1);
                frappe.web_form.set_df_property('custom_permanent_address', 'hidden', 0);
            } else {
                frappe.web_form.set_df_property('custom_permanent_address', 'reqd', 0);
                frappe.web_form.set_df_property('custom_permanent_address', 'hidden', 1);
            }
        });

        restoreDataFromDoctype();

        // Save periodically
        setInterval(() => saveDataToDoctype(), 30000);
    });
} catch (error) {
    console.error("Script error caught:", error);
}
$(document).ready(function () {
    const urlParams = new URLSearchParams(window.location.search);
    const fields = ['job_applicant', 'job_offer'];

    fields.forEach((fieldname) => {
        if (urlParams.has(fieldname)) {
            const value = urlParams.get(fieldname);
            frappe.web_form.set_value(fieldname, value)
                .then(() => frappe.web_form.set_df_property(fieldname, 'read_only', 1));
        }
    });
});
$(document).ready(function () {
    const fields = [
        'custom_aadhar_card_number',
        'custom_pan_card_number',
        'custom_emergency_contact_no',
        'custom_email_id'
    ];

    fields.forEach((fieldname) => {
        $("[data-fieldname='" + fieldname + "'] input").on('change', function () {
            const value = $(this).val().trim(); // Trim to remove spaces
            if (!value) {
                return; // Skip validation for empty values
            }
            if (['custom_emergency_contact_no'].includes(fieldname)) {
                if (!/^\d{10}$/.test(value)) {
                    frappe.msgprint('Invalid Mobile Number! It should be 10 digits.');
                    frappe.web_form.set_value(fieldname, '');
                }
            }

            if (fieldname === 'custom_aadhar_card_number' && !/^\d{12}$/.test(value)) {
                frappe.msgprint('Invalid Aadhar Number! It should be 12 digits.');
                frappe.web_form.set_value(fieldname, '');
            }

            if (fieldname === 'custom_pan_card_number' && !/^[A-Z]{5}\d{4}[A-Z]$/.test(value)) {
                frappe.msgprint('Invalid PAN Card Number! It should be in the correct format (e.g., ABCDE1234F).');
                frappe.web_form.set_value(fieldname, '');
            }

            if (fieldname === 'custom_email_id' && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) {
                frappe.msgprint('Invalid Email ID! Please enter a valid email address.');
                frappe.web_form.set_value(fieldname, '');
            }
        });
    });

    // DOB validation
    $("[data-fieldname='custom_date_of_birth'] input").on('change', function () {
    const dobStr = $(this).val();
    if (!dobStr) return;
    const dob = new Date(dobStr);
    const today = new Date();
    // Calculate full age
    let age = today.getFullYear() - dob.getFullYear();
    const monthDiff = today.getMonth() - dob.getMonth();
    const dayDiff = today.getDate() - dob.getDate();

    // Adjust age if birthday hasn't occurred yet this year
    if (monthDiff < 0 || (monthDiff === 0 && dayDiff < 0)) {
        age--;
    }
    if (age < 18) {
        frappe.msgprint('Date of Birth indicates age is less than 18 years. Minimum age required is 18.');
        frappe.web_form.set_value('custom_date_of_birth', '');
    }
});
});

