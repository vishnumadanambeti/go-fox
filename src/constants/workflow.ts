/**
 * Workflow constants for the GoFox CRM automation system.
 */

export const WORKFLOW_TRIGGERS = [
  { value: 'contact.created', label: 'Contact created' },
  { value: 'contact.updated', label: 'Contact updated' },
  { value: 'lead.created', label: 'Lead created' },
  { value: 'lead.status_changed', label: 'Lead status changed' },
  { value: 'deal.created', label: 'Deal created' },
  { value: 'deal.stage_changed', label: 'Deal stage changed' },
  { value: 'task.created', label: 'Task created' },
  { value: 'task.updated', label: 'Task updated' },
  { value: 'ticket.created', label: 'Ticket created' },
  { value: 'ticket.updated', label: 'Ticket updated' },
] as const

export type WorkflowTrigger = typeof WORKFLOW_TRIGGERS[number]

export const CATEGORY_COLORS: Record<string, string> = {
  Contact: '#3b82f6',
  'CRM & Sales': '#10b981',
  Ticket: '#f59e0b',
  Developers: '#8b5cf6',
}

export const WORKFLOW_NODES = [
  { key: 'add_tag', label: 'Add Tag', hint: 'Tag the contact or lead', category: 'Contact', panel: 'action' },
  { key: 'remove_tag', label: 'Remove Tag', hint: 'Remove a tag from the record', category: 'Contact', panel: 'action' },
  { key: 'update_field', label: 'Update Contact', hint: 'Set a field on the record', category: 'Contact', panel: 'action' },
  { key: 'remove_contact', label: 'Remove Contact', hint: 'Move the contact to trash', category: 'Contact', panel: 'action' },
  { key: 'add_to_list', label: 'Add to List', hint: 'Add the contact to a static list', category: 'Contact', panel: 'action' },
  { key: 'add_to_sequence', label: 'Add to Sequence', hint: 'Enrol the contact in a sequence', category: 'Contact', panel: 'action' },
  { key: 'assign_owner', label: 'Assign Owner', hint: 'Reassign the record owner', category: 'Contact', panel: 'action' },
  { key: 'create_task', label: 'Create Task', hint: 'Create a follow-up task', category: 'CRM & Sales', panel: 'action' },
  { key: 'create_deal', label: 'Create Deal', hint: 'Open a deal in the first stage', category: 'CRM & Sales', panel: 'action' },
  { key: 'update_deal', label: 'Update Deal', hint: 'Change value, stage or status', category: 'CRM & Sales', panel: 'action' },
  { key: 'add_note', label: 'Add Note', hint: 'Write to the record timeline', category: 'CRM & Sales', panel: 'action' },
  { key: 'notify', label: 'Send Notification', hint: 'Notify the owner in-app', category: 'CRM & Sales', panel: 'action' },
  { key: 'create_ticket', label: 'Create Ticket', hint: 'Open a support ticket', category: 'Ticket', panel: 'action' },
  { key: 'webhook', label: 'Webhook', hint: 'POST the record to a URL', category: 'Developers', panel: 'action' },
] as const

export type WorkflowNode = typeof WORKFLOW_NODES[number]
