frappe.ready(function () {
    const urlParams = new URLSearchParams(window.location.search);
    const urlLockFields = ['job_applicant', 'job_offer'];

    urlLockFields.forEach((fname) => {
        if (urlParams.has(fname)) {
            const val = urlParams.get(fname);
            frappe.web_form.set_value(fname, val)
                .then(() => frappe.web_form.set_df_property(fname, 'read_only', 1))
                .catch((e) => console.error(`Failed to set ${fname}`, e));
        }
    });

    const applicant = urlParams.get('job_applicant');
    if (applicant) {
        frappe.web_form.set_value('job_applicant', applicant);
        frappe.call({
            method: "meril_recruitment.meril_recruitment.web_form.web_form_for_onboarding.web_form_for_onboarding.get_applicant_details",
            args: { applicant: applicant },
            callback: function (r) {
                if (r.message) {
                    const details = r.message;
                    frappe.web_form.set_value('custom_full_nameas_per_government_id_proof', details.applicant_name + ' ' + (details.custom_applicant_last_name || ''));
                    frappe.web_form.set_value('custom_email_id', details.email_id);
                    frappe.web_form.set_value('custom_primary_mobile_number', details.phone_number);
                    frappe.web_form.set_value('custom_gender', details.custom_gender);
                    frappe.web_form.set_value('custom_nationality', details.country);
                    frappe.web_form.set_value('custom_date_of_birth', details.custom_birth_date);
                    frappe.web_form.set_value("custom_marital_status", details.custom_marital_status);
                }
            }
        });
    }

    frappe.web_form.on('custom_title', (_f, title) => {
        const required = title === 'Mr' ? 'Male' : (title === 'Mrs' || title === 'Ms' || title === 'Miss') ? 'Female' : '';
        frappe.web_form.set_value('custom_gender', required || '');
    });

    // ✅ Bank Account Number Validation & Match
    const showMatchHint = frappe.utils.debounce(() => {
        const a = frappe.web_form.get_value("custom_bank_account_no") || "";
        const b = frappe.web_form.get_value("custom_confirm_bank_account_no") || "";

        const confirmCtrl = frappe.web_form.get_field("custom_confirm_bank_account_no");
        if (!a || !b) {
            confirmCtrl.set_description("Please re-enter to confirm.");
            confirmCtrl.$input.toggleClass("is-invalid", false);
            return;
        }

        if (a === b) {
            confirmCtrl.set_description("✅ Matches.");
            confirmCtrl.$input.toggleClass("is-invalid", false);
        } else {
            confirmCtrl.set_description("❗Does not match yet.");
            confirmCtrl.$input.toggleClass("is-invalid", true);
        }
    }, 400);

    frappe.web_form.on("custom_bank_account_no", showMatchHint);
    frappe.web_form.on("custom_confirm_bank_account_no", showMatchHint);

    ["custom_bank_account_no", "custom_confirm_bank_account_no"].forEach((fname) => {
        const ctrl = frappe.web_form.get_field(fname);
        if (ctrl && ctrl.$input) {
            ctrl.$input.on("blur", () => {
                const a = frappe.web_form.get_value("custom_bank_account_no") || "";
                const b = frappe.web_form.get_value("custom_confirm_bank_account_no") || "";
                if (a && b && a !== b) {
                    frappe.msgprint("Account numbers do not match. Please re-enter the confirmation.");
                    const confirmCtrl = frappe.web_form.get_field("custom_confirm_bank_account_no");
                    confirmCtrl && confirmCtrl.$input && confirmCtrl.$input.focus();
                }
            });
        }
    });

    const original_validate = frappe.web_form.validate;
    frappe.web_form.validate = function () {
        const a = frappe.web_form.get_value("custom_bank_account_no") || "";
        const b = frappe.web_form.get_value("custom_confirm_bank_account_no") || "";
        if (a && b && a !== b) {
            frappe.msgprint("Account numbers must match before you can submit.");
            return false;
        }
        return original_validate ? original_validate.call(this) : true;
    };

    // ✅ Field Validations
    const fieldsToValidate = [
        'custom_aadhar_card_number',
        'custom_pan_card_number',
        'custom_emergency_contact_no',
        'custom_email_id',
        'custom_ifsc_code',
    ];

    fieldsToValidate.forEach((fieldname) => {
        $("[data-fieldname='" + fieldname + "'] input").on('change', function () {
            let value = ($(this).val() || '').trim();
            if (!value) return;

            const nationality = frappe.web_form.get_value('custom_nationality');

            if (fieldname === 'custom_pan_card_number' || fieldname === 'custom_ifsc_code') {
                value = value.toUpperCase();
                frappe.web_form.set_value(fieldname, value);
            }

            if (fieldname === 'custom_emergency_contact_no') {
                if (nationality === 'India') {
                    if (!/^\d{10}$/.test(value)) {
                        frappe.msgprint('Invalid Mobile Number for India! It should be 10 digits.');
                        frappe.web_form.set_value(fieldname, '');
                        return;
                    }
                }
                return;
            }

            if (fieldname === 'custom_aadhar_card_number' && !/^\d{12}$/.test(value)) {
                frappe.msgprint('Invalid Aadhar Number! It should be 12 digits.');
                frappe.web_form.set_value(fieldname, '');
                return;
            }

            if (fieldname === 'custom_pan_card_number' && !/^[A-Z]{5}\d{4}[A-Z]$/.test(value)) {
                frappe.msgprint('Invalid PAN Card Number! Format like ABCDE1234F.');
                frappe.web_form.set_value(fieldname, '');
                return;
            }

            if (fieldname === 'custom_email_id' && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) {
                frappe.msgprint('Invalid Email ID! Please enter a valid email address.');
                frappe.web_form.set_value(fieldname, '');
                return;
            }

            if (fieldname === 'custom_ifsc_code') {
                if (nationality === 'India') {
                    if (!/^[A-Z]{4}0[A-Z0-9]{6}$/.test(value)) {
                        frappe.msgprint('Invalid IFSC Code! It must be 11 characters (format: ABCD0EFGHIJ).');
                        frappe.web_form.set_value(fieldname, '');
                        return;
                    }
                }
                return;
            }
        });
    });

    // ✅ Date of Birth Validation (18+ check)
    $("[data-fieldname='custom_date_of_birth'] input").on('change', function () {
        const dobStr = $(this).val();
        if (!dobStr) return;
        const dob = new Date(dobStr);
        const today = new Date();

        let age = today.getFullYear() - dob.getFullYear();
        const monthDiff = today.getMonth() - dob.getMonth();
        const dayDiff = today.getDate() - dob.getDate();

        if (monthDiff < 0 || (monthDiff === 0 && dayDiff < 0)) {
            age--;
        }

        if (age < 18) {
            frappe.msgprint('Date of Birth indicates age is less than 18 years. Minimum age required is 18.');
            frappe.web_form.set_value('custom_date_of_birth', '');
        }
    });

    // =========================
    // ✅ Aadhaar API Validation Add-on
    // =========================
    (function setupAadhaarApiValidation() {
        const FIELD = 'custom_aadhar_card_number';
        const METHOD_PATH = "meril_recruitment.meril_recruitment.web_form.web_form_for_onboarding.web_form_for_onboarding.verify_aadhaar"; // change to your actual Python method path

        const ctrl = frappe.web_form.get_field(FIELD);
        if (!ctrl || !ctrl.$input) return;

        let lastQueryId = 0;
        let latestValid = null;

        function setHint(text, isInvalid = null) {
            ctrl.set_description(text || "");
            if (ctrl.$input) {
                if (isInvalid === true) ctrl.$input.toggleClass("is-invalid", true);
                else if (isInvalid === false) ctrl.$input.toggleClass("is-invalid", false);
            }
        }

        function callServerVerify(aadhaar) {
            return new Promise((resolve, reject) => {
                frappe.call({
                    method: METHOD_PATH,
                    args: { aadhaar },
                    callback: resolve,
                    error: reject,
                });
            });
        }

        async function verifyAadhaar(aadhaar) {
            const myQueryId = ++lastQueryId;
            latestValid = null;
            setHint("⏳ Verifying Aadhaar…");

            try {
                const r = await callServerVerify(aadhaar);
                if (myQueryId !== lastQueryId) return;

                const msg = (r && r.message) || {};
                if (msg.ok) {
                    latestValid = true;
                    setHint("✅ Aadhaar verified.", false);
                } else {
                    latestValid = false;
                    const reason = msg.reason ? ` (${msg.reason})` : "";
                    setHint(`❗Aadhaar verification failed${reason}.`, true);
                }
            } catch (e) {
                if (myQueryId !== lastQueryId) return;
                latestValid = false;
                setHint("❗Could not verify Aadhaar (network or server error).", true);
                console.error("Aadhaar verify error", e);
            }
        }

        const debouncedTrigger = frappe.utils.debounce(() => {
            const raw = (frappe.web_form.get_value(FIELD) || "").replace(/\s+/g, "");
            if (!raw) {
                latestValid = null;
                setHint("");
                return;
            }
            if (!/^\d{12}$/.test(raw)) {
                latestValid = false;
                setHint("❗Aadhaar must be 12 digits.", true);
                return;
            }
            verifyAadhaar(raw);
        }, 400);

        frappe.web_form.on(FIELD, debouncedTrigger);

        ctrl.$input.on("blur", () => {
            const raw = (frappe.web_form.get_value(FIELD) || "").replace(/\s+/g, "");
            if (/^\d{12}$/.test(raw) && latestValid == null) {
                verifyAadhaar(raw);
            }
        });

        const prev_validate = frappe.web_form.validate;
        frappe.web_form.validate = function () {
            const raw = (frappe.web_form.get_value(FIELD) || "").replace(/\s+/g, "");

            if (raw) {
                if (!/^\d{12}$/.test(raw)) {
                    frappe.msgprint("Aadhaar must be 12 digits.");
                    return false;
                }
                if (latestValid === false) {
                    frappe.msgprint("Aadhaar failed verification. Please correct it.");
                    return false;
                }
                if (latestValid === null) {
                    frappe.msgprint("Please wait for Aadhaar verification to complete.");
                    return false;
                }
            }

            return typeof prev_validate === "function"
                ? prev_validate.call(this)
                : true;
        };
    })();
});
