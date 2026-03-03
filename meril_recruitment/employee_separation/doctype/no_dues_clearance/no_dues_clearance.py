# Copyright (c) 2024, Prathamesh Jadhav and contributors
# For license information, please see license.txt

# import frappe
from frappe.model.document import Document


class NoDuesClearance(Document):
	def validate(self):
		if self.any_pending_expenses=="Yes" and len(self.monthly_pending_expenses)>0:
			if self.monthly_pending_expenses!=self.f_and_f_expenses:
				self.f_and_f_expenses=self.monthly_pending_expenses
			if self.monthly_pending_expenses!=self.pending_expenses:
				self.pending_expenses=self.monthly_pending_expenses
			self.any_pending_expense_to_be_claimed=self.any_pending_expenses
		monthly_pending_amount = 0
		total_reimbursment_amount = 0
		total_recovery_amount = 0
		if self.monthly_pending_expenses and len(self.monthly_pending_expenses) > 0:
			for expense in self.monthly_pending_expenses:
				monthly_pending_amount += expense.amount
		total_reimbursment_amount=float(self.total_amount_to_be__paid_from_pl or 0)+float(self.incentives_to_be_paid or 0)+monthly_pending_amount
		total_recovery_amount=float(self.it_recovery_amount or 0)+float(self.safety_recovery_amount or 0)+float(self.simcug_recovery_amount or 0)+float(self.hr_plant_recovery_amount or 0)+float(self.loan_recovery_amount or 0)+float(self.hr_admin_recovery_amount or 0)+float(self.travel_recovery_amount or 0)+float(self.advance_recovery_amount or 0)
		if total_reimbursment_amount!=self.total_reimbursment_amount:
			self.total_reimbursment_amount=total_reimbursment_amount
		if total_recovery_amount!=self.total_recovery_amount:
			self.total_recovery_amount=total_recovery_amount