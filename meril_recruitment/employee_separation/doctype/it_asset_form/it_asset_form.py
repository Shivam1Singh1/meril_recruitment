import frappe
from frappe.model.document import Document

class ITAssetForm(Document):
    def after_insert(self):
        # make sure link exists
        if self.no_dues_clearance:
            frappe.db.set_value(
                "No Dues Clearance",
                self.no_dues_clearance,
                "it_asset_form",
                self.name
            )
