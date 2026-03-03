frappe.listview_settings["Job Offer"] = {
    add_fields: ["status"],
    has_indicator_for_draft: 1,

    get_indicator: function (doc) {
        const status_map = {
            "Awaiting Response": "orange",
            "Offer Sent": "orange",
            "Discussion Requested": "orange",
            "Requested to HR Head": "orange",

            "HR Head Approved": "green",
            "Accepted": "green",

            "Rejected": "red"
        };

        if (doc.status && status_map[doc.status]) {
            return [
                doc.status,
                status_map[doc.status],
                `status,=,${doc.status}`
            ];
        }
    }
};
