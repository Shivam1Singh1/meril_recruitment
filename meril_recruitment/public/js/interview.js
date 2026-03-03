frappe.ui.form.on('Interview', {
    refresh: function(frm) {
        if (!frm.is_new()) {
            frappe.call({
                method: "meril_recruitment.custom_api.get_interview_status",
                args: { "interview": frm.doc.name },
                callback: function(result) {
                    if (result.message === true && frappe.user.has_role('Job Recruiter')) {
                        frm.set_df_property('status', 'read_only', 0);
                    } else {
                        frm.set_df_property('status', 'read_only', 1);
                        frm.set_intro("");
                        frm.set_intro('<span class="text-warning">Only users with the "Job Recruiter" role can change the status once all feedback is received.</span>', true);
                    }
                    frm.refresh_field('status');
                }
            });
        }
    }
});
