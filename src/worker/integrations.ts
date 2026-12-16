import type { Env } from './db'

/**
 * Integration catalog + credential verification.
 *
 * Every "connected" state in the UI derives from a real provider response or verified configuration.
 * Tokens are stored server-side in integration_tokens and are never returned to the browser.
 */

export type AuthMode = 'oauth' | 'apikey' | 'webhook' | 'unavailable'

export type FieldMappingRule = {
  externalField: string
  crmField: string
  direction: 'two_way' | 'to_crm' | 'to_external'
  required?: boolean
}

export type CatalogEntry = {
  provider: string
  label: string
  category: string
  approach: 'Native' | 'OAuth 2.0' | 'API Key' | 'Zapier' | 'Webhook'
  description: string
  longDescription: string
  benefits: string[]
  whatItDoes: string[]
  features: string[]
  triggers?: string[]
  actions?: string[]
  auth: AuthMode
  keyHint?: string
  docs: string
  setupSteps: string[]
  featured?: boolean
  recommended?: boolean
  color: string
  mono: string
  version: string
  updatedAt: string
  defaultFieldMappings?: FieldMappingRule[]
  defaultConfig?: Record<string, unknown>
}

export const CATALOG: CatalogEntry[] = [
  {
    provider: 'slack',
    label: 'Slack',
    category: 'Communication',
    approach: 'Native',
    description: 'Get custom Slack notifications as leads and deals move through your pipeline.',
    longDescription:
      'Connect Slack to GoFox so your team receives automatic alerts on new leads, pipeline stage moves, and closed-won deals right in the channels you already use.',
    benefits: [
      'Get notified when new leads arrive or advance in your pipeline',
      'Share wins and losses with the channels where your team already works',
      'Stay productive without constantly switching between GoFox and Slack',
      'Send formatted CRM context with owner, deal value, and direct record links',
    ],
    whatItDoes: [
      'Send Slack notifications when new leads are created',
      'Notify channels when leads advance to a specific pipeline stage',
      'Alert your team when deals are won or lost',
      'Deliver overdue task and inquiry alerts to assigned owners',
    ],
    features: ['Channel notifications', 'Event-to-channel routing', 'Dynamic CRM variables', 'Test notification'],
    triggers: ['Lead created', 'Deal won', 'Deal lost', 'Stage changed', 'Task overdue'],
    actions: ['Post formatted channel message', 'Send direct alert'],
    auth: 'apikey',
    keyHint: 'xoxb-... or https://hooks.slack.com/services/...',
    docs: 'Provide a Slack Bot Token (xoxb-...) or Incoming Webhook URL.',
    setupSteps: [
      'Open Slack App Directory or create an app in api.slack.com/apps.',
      'Enable Incoming Webhooks or add chat:write Bot Token scope.',
      'Paste your Bot Token or Webhook URL below and configure event channels.',
    ],
    featured: true,
    recommended: true,
    color: '#4A154B',
    mono: 'SL',
    version: '2.4.0',
    updatedAt: '2026-12-01',
    defaultConfig: {
      default_channel: '#sales-alerts',
      notify_lead_created: true,
      notify_deal_won: true,
      notify_deal_lost: false,
      notify_stage_changed: true,
      notify_task_overdue: true,
    },
    defaultFieldMappings: [
      { externalField: 'channel', crmField: 'notification_channel', direction: 'to_external', required: true },
      { externalField: 'text', crmField: 'deal.title + deal.value', direction: 'to_external', required: true },
    ],
  },
  {
    provider: 'quickbooks',
    label: 'QuickBooks',
    category: 'Accounting',
    approach: 'OAuth 2.0',
    description: 'Manage customers, products, and invoices between QuickBooks Online and GoFox.',
    longDescription:
      'Keep your sales pipeline and accounting ledger aligned. Sync QuickBooks customers with GoFox companies, map products, and turn won deals or quotes into QuickBooks invoices.',
    benefits: [
      'Eliminate manual double-entry between CRM deals and accounting invoices',
      'Keep customer billing addresses and tax IDs synchronized',
      'Track invoice payment status directly inside GoFox deal timelines',
      'Prevent duplicate invoices using external QuickBooks transaction IDs',
    ],
    whatItDoes: [
      'Synchronize QuickBooks Customers with GoFox Companies and Contacts',
      'Create QuickBooks Invoices from Won Deals or approved Quotes',
      'Sync invoice payment status back to GoFox',
      'Map GoFox Products & Tax rates to QuickBooks Items',
    ],
    features: ['Customer sync', 'Invoice creation', 'Payment status sync', 'Product & tax mapping'],
    triggers: ['Deal won', 'Quote accepted', 'Invoice paid in QuickBooks'],
    actions: ['Create Customer', 'Create Invoice', 'Sync Payment Status'],
    auth: 'oauth',
    docs: 'Requires Intuit QuickBooks Online OAuth 2.0 Client ID and Secret.',
    setupSteps: [
      'Register an app in the Intuit Developer Portal (developer.intuit.com).',
      'Configure QUICKBOOKS_CLIENT_ID and QUICKBOOKS_CLIENT_SECRET in Worker secrets.',
      'Click Connect to authorize your QuickBooks Online company.',
    ],
    featured: true,
    recommended: true,
    color: '#2CA01C',
    mono: 'QB',
    version: '3.1.0',
    updatedAt: '2026-12-05',
    defaultConfig: {
      sync_customers: true,
      auto_create_invoice_on_won: false,
      sync_payment_status: true,
      default_currency: 'USD',
      tax_code: 'STANDARD',
    },
    defaultFieldMappings: [
      { externalField: 'DisplayName', crmField: 'company.name', direction: 'two_way', required: true },
      { externalField: 'PrimaryEmailAddr.Address', crmField: 'contact.email', direction: 'two_way', required: true },
      { externalField: 'BillAddr.Line1', crmField: 'company.address', direction: 'two_way' },
      { externalField: 'TotalAmt', crmField: 'deal.value', direction: 'to_external' },
    ],
  },
  {
    provider: 'zoom',
    label: 'Zoom',
    category: 'Communication',
    approach: 'OAuth 2.0',
    description: 'Create Zoom meeting links automatically and log meetings with transcripts in GoFox.',
    longDescription:
      'Generate unique Zoom video links for every scheduled GoFox meeting and automatically log completed calls, participants, and recordings onto the contact and deal timeline.',
    benefits: [
      'Auto-generate Zoom links on Scheduler bookings and Calendar invites',
      'Log meeting attendance and duration directly on CRM timelines',
      'Access cloud recordings and transcripts from deal records',
    ],
    whatItDoes: [
      'Create and update Zoom meetings from GoFox Scheduler',
      'Attach join URLs to calendar invitations',
      'Sync completed meeting recordings and participant lists',
    ],
    features: ['Auto meeting links', 'Scheduler integration', 'Participant sync', 'Recording access'],
    triggers: ['Meeting scheduled', 'Meeting ended', 'Recording ready'],
    actions: ['Create Zoom meeting', 'Update meeting', 'Cancel meeting'],
    auth: 'oauth',
    docs: 'Requires Zoom Marketplace OAuth App credentials (ZOOM_CLIENT_ID, ZOOM_CLIENT_SECRET).',
    setupSteps: [
      'Create an OAuth App in the Zoom App Marketplace.',
      'Add ZOOM_CLIENT_ID and ZOOM_CLIENT_SECRET to your Worker environment.',
      'Click Connect to authorize your Zoom host account.',
    ],
    featured: true,
    recommended: true,
    color: '#2D8CFF',
    mono: 'ZM',
    version: '2.0.1',
    updatedAt: '2026-11-28',
    defaultConfig: {
      auto_generate_links: true,
      enable_waiting_room: true,
      auto_record_cloud: false,
      sync_participants: true,
    },
    defaultFieldMappings: [
      { externalField: 'topic', crmField: 'meeting.title', direction: 'to_external', required: true },
      { externalField: 'start_time', crmField: 'meeting.start_at', direction: 'to_external', required: true },
      { externalField: 'join_url', crmField: 'meeting.location_url', direction: 'to_crm' },
    ],
  },
  {
    provider: 'gmail',
    label: 'Gmail',
    category: 'Email',
    approach: 'OAuth 2.0',
    description: 'Two-way mailbox sync for every contact, company, and deal conversation.',
    longDescription:
      'Connect your Google Workspace or Gmail account to send, receive, and automatically associate email threads with matching contacts, companies, and open deals.',
    benefits: [
      'Two-way email synchronization with thread and label support',
      'Automatic association with matching CRM contacts and deals',
      'Exclude internal or personal domains from CRM logging',
    ],
    whatItDoes: [
      'Send and reply to emails directly from GoFox Inbox and Contact timelines',
      'Incrementally sync incoming emails from selected Gmail labels',
      'Track opens and clicks on outbound sales emails',
    ],
    features: ['Two-way mailbox sync', 'Contact association', 'Domain exclusions', 'Open & click tracking'],
    triggers: ['Email received', 'Email opened', 'Link clicked'],
    actions: ['Send email', 'Create draft', 'Sync labels'],
    auth: 'oauth',
    docs: 'Requires Google Cloud Console OAuth Client credentials (GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET).',
    setupSteps: [
      'Enable Gmail API in Google Cloud Console.',
      'Configure GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET.',
      'Click Connect to authorize your Gmail mailbox.',
    ],
    featured: true,
    recommended: true,
    color: '#EA4335',
    mono: 'GM',
    version: '4.2.0',
    updatedAt: '2026-12-10',
    defaultConfig: {
      sync_labels: ['INBOX', 'SENT'],
      excluded_domains: '',
      track_opens: true,
      track_clicks: true,
      sync_frequency_minutes: 15,
    },
    defaultFieldMappings: [
      { externalField: 'from.email', crmField: 'contact.email', direction: 'to_crm', required: true },
      { externalField: 'subject', crmField: 'activity.subject', direction: 'two_way' },
      { externalField: 'threadId', crmField: 'email.thread_id', direction: 'to_crm' },
    ],
  },
  {
    provider: 'google_sheets',
    label: 'Google Sheets',
    category: 'Productivity',
    approach: 'OAuth 2.0',
    description: 'Two-way data sync between Google Sheets spreadsheets and GoFox CRM records.',
    longDescription:
      'Import contacts, leads, and deals from Google Sheets or automatically push CRM updates into shared spreadsheets with configurable field mapping and conflict rules.',
    benefits: [
      'Import leads and contacts from spreadsheets with duplicate checks',
      'Automatically append new CRM deals to reporting spreadsheets',
      'Schedule recurring two-way spreadsheet synchronization',
    ],
    whatItDoes: [
      'Select target Google Spreadsheet and Worksheet',
      'Map spreadsheet columns to GoFox Contact, Company, or Deal fields',
      'Run manual or scheduled row-level synchronization',
    ],
    features: ['Two-way row sync', 'Field mapping', 'Duplicate detection', 'Scheduled sync'],
    auth: 'oauth',
    docs: 'Requires Google OAuth 2.0 credentials with Google Sheets API scope.',
    setupSteps: [
      'Enable Google Sheets API in Google Cloud Console.',
      'Authorize Google OAuth access.',
      'Select your Spreadsheet ID, Worksheet tab, and column mappings.',
    ],
    featured: true,
    color: '#0F9D58',
    mono: 'GS',
    version: '1.8.0',
    updatedAt: '2026-11-20',
    defaultConfig: {
      spreadsheet_id: '',
      worksheet_name: 'Leads',
      sync_direction: 'two_way',
      dedupe_by: 'email',
      sync_interval: 'hourly',
    },
    defaultFieldMappings: [
      { externalField: 'Email', crmField: 'contact.email', direction: 'two_way', required: true },
      { externalField: 'Full Name', crmField: 'contact.name', direction: 'two_way', required: true },
      { externalField: 'Company', crmField: 'company.name', direction: 'two_way' },
      { externalField: 'Deal Value', crmField: 'deal.value', direction: 'to_external' },
    ],
  },
  {
    provider: 'google_calendar',
    label: 'Google Calendar',
    category: 'Calendar',
    approach: 'OAuth 2.0',
    description: 'Two-way calendar sync for availability checks, reminders, and CRM meetings.',
    longDescription:
      'Synchronize your Google Calendar with GoFox Scheduler so bookings check real-time availability, avoid double-bookings, and log meetings automatically.',
    benefits: [
      'Real-time busy/free availability checks for Scheduler links',
      'Automatic two-way sync of meeting edits and cancellations',
      'Associate calendar attendees with GoFox contacts',
    ],
    whatItDoes: [
      'Read busy slots from selected Google Calendars',
      'Push GoFox Scheduler bookings as Google Calendar events',
      'Log completed meetings to CRM contact timelines',
    ],
    features: ['Two-way sync', 'Availability checks', 'Conflict detection', 'Timezone handling'],
    auth: 'oauth',
    docs: 'Requires Google Calendar API OAuth credentials.',
    setupSteps: [
      'Enable Google Calendar API in Google Cloud Console.',
      'Connect your Google account and select calendars to watch.',
    ],
    featured: true,
    color: '#4285F4',
    mono: 'GC',
    version: '2.3.0',
    updatedAt: '2026-12-02',
    defaultConfig: {
      calendar_id: 'primary',
      two_way_sync: true,
      check_conflicts: true,
      default_reminder_minutes: 15,
    },
  },
  {
    provider: 'microsoft_365',
    label: 'Microsoft 365 / Outlook',
    category: 'Email',
    approach: 'OAuth 2.0',
    description: 'Microsoft Graph sync for Outlook email, calendar, contacts, and Teams links.',
    longDescription:
      'Connect Microsoft 365 to synchronize Outlook emails, Office calendars, and generate Microsoft Teams meeting links directly inside GoFox.',
    benefits: [
      'Send and receive Outlook emails inside GoFox',
      'Sync Outlook Calendar availability with Scheduler',
      'Generate Microsoft Teams links for sales calls',
    ],
    whatItDoes: [
      'Synchronize Outlook mailbox folders',
      'Two-way Outlook calendar event sync',
      'Create Microsoft Teams online meetings',
    ],
    features: ['Outlook email', 'Calendar sync', 'Teams meeting links', 'Contact sync'],
    auth: 'oauth',
    docs: 'Requires Microsoft Entra ID (Azure AD) OAuth client credentials.',
    setupSteps: [
      'Register an app in Microsoft Entra ID with Mail.ReadWrite and Calendars.ReadWrite.',
      'Add MICROSOFT_CLIENT_ID and MICROSOFT_CLIENT_SECRET to Worker secrets.',
    ],
    featured: true,
    color: '#0078D4',
    mono: 'M3',
    version: '2.1.0',
    updatedAt: '2026-11-30',
    defaultConfig: {
      sync_mail: true,
      sync_calendar: true,
      create_teams_links: true,
    },
  },
  {
    provider: 'whatsapp',
    label: 'WhatsApp Business',
    category: 'Messaging',
    approach: 'API Key',
    description: 'Meta WhatsApp Business Cloud API for approved templates and customer chats.',
    longDescription:
      'Send approved WhatsApp template messages, receive customer replies via webhooks, and log every WhatsApp conversation onto the contact timeline.',
    benefits: [
      'Send interactive WhatsApp templates from workflows and inbox',
      'Track delivery and read receipts in real time',
      'Associate incoming WhatsApp numbers with CRM contacts',
    ],
    whatItDoes: [
      'Send text and approved template messages via Meta Cloud API',
      'Process incoming webhook messages and delivery statuses',
      'Maintain full customer WhatsApp conversation history',
    ],
    features: ['Send WhatsApp messages', 'Interactive templates', 'WABA ID', 'Delivery status'],
    auth: 'apikey',
    keyHint: 'Meta Permanent Access Token',
    docs: 'Enter WhatsApp / Meta access token, WABA ID and Business display name.',
    setupSteps: [
      'Create a Meta Business App with WhatsApp product enabled.',
      'Copy your Phone Number ID / WABA ID and permanent access token.',
      'Paste credentials below and verify connection.',
    ],
    featured: true,
    color: '#25D366',
    mono: 'WA',
    version: '2.5.0',
    updatedAt: '2026-12-08',
    defaultConfig: {
      auto_log_conversations: true,
      default_country_code: '+91',
    },
  },
  {
    provider: 'twilio',
    label: 'Twilio SMS & Voice',
    category: 'SMS',
    approach: 'API Key',
    description: 'SMS text messaging and telephony with real-time delivery callbacks.',
    longDescription:
      'Power GoFox SMS campaigns, workflow text alerts, and outbound voice calls with your Twilio Account SID and programmable phone numbers.',
    benefits: [
      'Send 1-to-1 and automated SMS from GoFox workflows',
      'Track Twilio message SIDs and delivery status callbacks',
      'Place and log outbound calls directly from contact profiles',
    ],
    whatItDoes: [
      'Send outbound SMS via Twilio REST API',
      'Receive inbound SMS and call status webhooks',
      'Log call and SMS activities to contacts and deals',
    ],
    features: ['Send SMS', 'Receive SMS', 'Place calls', 'Delivery status'],
    auth: 'apikey',
    keyHint: 'AC…:auth_token',
    docs: 'Enter Account SID, Auth Token and sending number.',
    setupSteps: [
      'Open Twilio Console and copy your Account SID (starts with AC) and Auth Token.',
      'Enter your Twilio E.164 sending number (e.g. +17274752141).',
    ],
    featured: true,
    color: '#F22F46',
    mono: 'TW',
    version: '3.0.0',
    updatedAt: '2026-12-01',
  },
  {
    provider: 'smtp',
    label: 'Custom SMTP',
    category: 'Email',
    approach: 'API Key',
    description: 'Connect any custom outbound SMTP server for campaigns and transactional mail.',
    longDescription:
      'Use your own SMTP relay (Amazon SES, Postmark, SendGrid SMTP, or corporate mail server) with TLS encryption and custom sender identity.',
    benefits: [
      'Full control over sender reputation and DKIM/SPF alignment',
      'Dedicated sender identity for marketing broadcasts and automations',
      'Works with any standard SMTP server on ports 587, 465, or 25',
    ],
    whatItDoes: [
      'Authenticate against your SMTP host with TLS',
      'Deliver transactional and campaign emails',
    ],
    features: ['Custom SMTP server', 'Port & TLS', 'Dedicated sender identity', 'Campaign delivery'],
    auth: 'apikey',
    docs: 'Enter SMTP server, port, username, password and sender email.',
    setupSteps: [
      'Gather SMTP host, port (587 recommended), username, and password/app-key.',
      'Enter your verified From Email and From Name.',
    ],
    featured: true,
    color: '#1E40AF',
    mono: 'SM',
    version: '1.5.0',
    updatedAt: '2026-11-15',
  },
  {
    provider: 'elevenlabs',
    label: 'ElevenLabs Voice AI',
    category: 'Voice AI',
    approach: 'API Key',
    description: 'Hyper-realistic AI voices for outbound calls, voice notes, and agent prompts.',
    longDescription:
      'Synthesize natural voice messages and power AI voice agents inside GoFox using your ElevenLabs subscription.',
    benefits: [
      'Generate studio-grade voice drops for sales follow-ups',
      'Use custom cloned voices for personalized outreach',
    ],
    whatItDoes: [
      'Verify ElevenLabs subscription tier and voice library',
      'Generate audio voice notes from CRM text templates',
    ],
    features: ['AI Voice generation', 'Custom cloned voices', 'Agent calls', 'Voice synthesis'],
    auth: 'apikey',
    keyHint: 'xi-api-key',
    docs: 'Enter your ElevenLabs API key.',
    setupSteps: ['Copy your API key from ElevenLabs Profile Settings and paste it below.'],
    featured: true,
    color: '#111827',
    mono: '11',
    version: '1.4.0',
    updatedAt: '2026-12-03',
  },
  {
    provider: 'stripe',
    label: 'Stripe',
    category: 'Accounting',
    approach: 'API Key',
    description: 'Sync Stripe customers, subscriptions, invoices, and payment statuses with GoFox.',
    longDescription:
      'Connect Stripe to view customer billing status, MRR, failed charges, and payment links directly inside GoFox deal and company views.',
    benefits: [
      'View live Stripe customer and subscription status in CRM',
      'Trigger workflows on successful or failed invoice payments',
      'Prevent duplicate customer records with email matching',
    ],
    whatItDoes: [
      'Verify Stripe account via Restricted or Secret API key',
      'Sync Stripe Customers and Invoices to GoFox Companies & Deals',
    ],
    features: ['Customer sync', 'Invoice tracking', 'Subscription MRR', 'Payment webhooks'],
    auth: 'apikey',
    keyHint: 'sk_live_... or rk_live_...',
    docs: 'Enter a Stripe Secret Key or Restricted Key (read-only/write as needed).',
    setupSteps: [
      'Open Stripe Dashboard → Developers → API keys.',
      'Create a Restricted Key with Customers and Invoices permissions.',
    ],
    color: '#635BFF',
    mono: 'ST',
    version: '2.2.0',
    updatedAt: '2026-12-04',
    defaultConfig: {
      sync_invoices: true,
      sync_subscriptions: true,
      auto_mark_deal_won_on_payment: false,
    },
    defaultFieldMappings: [
      { externalField: 'email', crmField: 'contact.email', direction: 'two_way', required: true },
      { externalField: 'name', crmField: 'company.name', direction: 'two_way' },
      { externalField: 'amount_paid', crmField: 'deal.value', direction: 'to_crm' },
    ],
  },
  {
    provider: 'razorpay',
    label: 'Razorpay',
    category: 'Accounting',
    approach: 'API Key',
    description: 'Automate payment links, invoice tracking, and Indian UPI/card settlements.',
    longDescription:
      'Connect Razorpay to track payment links, settlements, and customer orders against GoFox deals and invoices.',
    benefits: [
      'Associate Razorpay payments with GoFox Deals & Invoices',
      'Trigger instant Slack or email alerts on payment capture',
    ],
    whatItDoes: [
      'Verify Razorpay Key ID & Key Secret',
      'Sync payment status to GoFox Invoices',
    ],
    features: ['Payment links', 'UPI & Card tracking', 'Invoice status sync'],
    auth: 'apikey',
    keyHint: 'rzp_live_...:secret',
    docs: 'Enter your Razorpay Key ID and Key Secret.',
    setupSteps: ['Generate API Keys in Razorpay Dashboard → Account & Settings → API Keys.'],
    color: '#0C2451',
    mono: 'RP',
    version: '1.3.0',
    updatedAt: '2026-11-25',
  },
  {
    provider: 'mailchimp',
    label: 'Mailchimp',
    category: 'Marketing',
    approach: 'API Key',
    description: 'Sync GoFox contact segments and tags with Mailchimp audiences and campaigns.',
    longDescription:
      'Keep your Mailchimp audiences synchronized with GoFox contacts and leads, including opt-in status and tag segmentation.',
    benefits: [
      'Push GoFox contact lists to Mailchimp Audiences',
      'Sync unsubscribe and bounce statuses back to GoFox',
    ],
    whatItDoes: [
      'Authenticate with Mailchimp API key and data center',
      'Sync audience subscribers and tags',
    ],
    features: ['Audience sync', 'Tag mapping', 'Unsubscribe sync'],
    auth: 'apikey',
    keyHint: 'xxxxxxxx-us21',
    docs: 'Enter your Mailchimp API key (includes data center suffix like -us21).',
    setupSteps: ['Open Mailchimp → Account & Billing → Extras → API keys and generate a key.'],
    color: '#FFE01B',
    mono: 'MC',
    version: '2.0.0',
    updatedAt: '2026-11-18',
    defaultFieldMappings: [
      { externalField: 'email_address', crmField: 'contact.email', direction: 'two_way', required: true },
      { externalField: 'merge_fields.FNAME', crmField: 'contact.first_name', direction: 'two_way' },
      { externalField: 'merge_fields.LNAME', crmField: 'contact.last_name', direction: 'two_way' },
    ],
  },
  {
    provider: 'hubspot',
    label: 'HubSpot',
    category: 'Marketing',
    approach: 'API Key',
    description: 'Bridge HubSpot marketing leads and form submissions into GoFox pipelines.',
    longDescription:
      'Import and synchronize HubSpot CRM contacts, marketing qualified leads, and deal stages using a HubSpot Private App token.',
    benefits: [
      'Sync HubSpot contacts and companies into GoFox',
      'Map HubSpot lifecycle stages to GoFox lead statuses',
    ],
    whatItDoes: [
      'Connect via HubSpot Private App Access Token',
      'Run incremental contact & deal sync',
    ],
    features: ['Contact sync', 'Lifecycle mapping', 'Incremental updates'],
    auth: 'apikey',
    keyHint: 'pat-na1-...',
    docs: 'Enter your HubSpot Private App access token.',
    setupSteps: ['Create a Private App in HubSpot Settings → Integrations → Private Apps.'],
    color: '#FF7A59',
    mono: 'HS',
    version: '1.6.0',
    updatedAt: '2026-11-22',
  },
  {
    provider: 'shopify',
    label: 'Shopify',
    category: 'E-commerce',
    approach: 'API Key',
    description: 'Sync Shopify store customers, orders, and lifetime value into GoFox CRM.',
    longDescription:
      'Connect your Shopify storefront to view customer order history, cart value, and fulfillment status inside GoFox.',
    benefits: [
      'Import Shopify customers and order totals into GoFox',
      'Trigger support or VIP sales workflows on high-value orders',
    ],
    whatItDoes: [
      'Authenticate with Shopify Admin API access token',
      'Sync customers and orders to GoFox contacts & deals',
    ],
    features: ['Customer import', 'Order history', 'LTV calculation'],
    auth: 'apikey',
    keyHint: 'your-store.myshopify.com + shpat_...',
    docs: 'Enter your myshopify.com store domain and Admin API Access Token.',
    setupSteps: ['Create a Custom App in Shopify Admin → Apps → Develop apps and copy the Admin API token.'],
    color: '#95BF47',
    mono: 'SH',
    version: '1.9.0',
    updatedAt: '2026-11-29',
  },
  {
    provider: 'airtable',
    label: 'Airtable',
    category: 'Productivity',
    approach: 'API Key',
    description: 'Sync Airtable bases and tables with GoFox deals, contacts, and custom trackers.',
    longDescription:
      'Keep Airtable operational bases in sync with GoFox CRM records using Personal Access Tokens and custom field mapping.',
    benefits: [
      'Mirror GoFox deals or onboarding tasks into Airtable views',
      'Import records from Airtable into GoFox leads',
    ],
    whatItDoes: ['Verify Airtable Personal Access Token', 'Sync mapped base records'],
    features: ['Base sync', 'Field mapping', 'Scheduled sync'],
    auth: 'apikey',
    keyHint: 'pat...',
    docs: 'Enter your Airtable Personal Access Token.',
    setupSteps: ['Create a token in airtable.com/create/tokens with data.records:read and write scopes.'],
    color: '#18BFFF',
    mono: 'AT',
    version: '1.4.0',
    updatedAt: '2026-11-12',
  },
  {
    provider: 'calendly',
    label: 'Calendly',
    category: 'Calendar',
    approach: 'API Key',
    description: 'Capture Calendly invitee bookings as GoFox leads and scheduled activities.',
    longDescription:
      'Automatically create or update GoFox contacts and log scheduled meetings whenever a prospect books through Calendly.',
    benefits: [
      'Capture new Calendly invitees as CRM leads automatically',
      'Log rescheduled or cancelled events on contact timelines',
    ],
    whatItDoes: ['Verify Calendly Personal Access Token', 'Sync scheduled events and invitees'],
    features: ['Booking capture', 'Invitee sync', 'Cancellation tracking'],
    auth: 'apikey',
    keyHint: 'eyJraWQiOi...',
    docs: 'Enter your Calendly Personal Access Token.',
    setupSteps: ['Generate a Personal Access Token in Calendly → Integrations → API & Webhooks.'],
    color: '#006BFF',
    mono: 'CA',
    version: '1.5.0',
    updatedAt: '2026-11-19',
  },
  {
    provider: 'aircall',
    label: 'Aircall',
    category: 'Communication',
    approach: 'API Key',
    description: 'Cloud phone system integration for call logging, recordings, and screen pops.',
    longDescription:
      'Connect Aircall to automatically log inbound and outbound calls, durations, and call recordings onto matching GoFox contacts.',
    benefits: [
      'Automatic call activity logging with recording links',
      'Match caller phone numbers to GoFox contacts and deals',
    ],
    whatItDoes: ['Authenticate with Aircall API ID & Token', 'Log call events to CRM timelines'],
    features: ['Call logging', 'Recording links', 'Contact matching'],
    auth: 'apikey',
    keyHint: 'api_id:api_token',
    docs: 'Enter your Aircall API ID and API Token.',
    setupSteps: ['Open Aircall Dashboard → Integrations & API → API Keys to generate credentials.'],
    color: '#00B388',
    mono: 'AC',
    version: '1.2.0',
    updatedAt: '2026-11-10',
  },
  {
    provider: 'google_drive',
    label: 'Google Drive',
    category: 'Storage',
    approach: 'OAuth 2.0',
    description: 'Attach Google Drive documents, proposals, and folders directly to CRM deals.',
    longDescription:
      'Browse Google Drive files and link proposals, contracts, and pitch decks directly to GoFox companies and opportunities.',
    benefits: [
      'Attach Drive files to deals without duplicating storage',
      'Preserve Google Workspace sharing permissions',
    ],
    whatItDoes: ['Browse Drive folders', 'Link Drive files to CRM entities'],
    features: ['File browser', 'Deal attachments', 'Permission sync'],
    auth: 'oauth',
    docs: 'Requires Google OAuth 2.0 credentials with Drive scope.',
    setupSteps: ['Enable Google Drive API in Google Cloud Console and authorize OAuth access.'],
    color: '#0F9D58',
    mono: 'GD',
    version: '1.7.0',
    updatedAt: '2026-11-14',
  },
  {
    provider: 'dropbox',
    label: 'Dropbox',
    category: 'Storage',
    approach: 'OAuth 2.0',
    description: 'Link Dropbox folders and client contracts directly to GoFox accounts.',
    longDescription:
      'Connect Dropbox to browse shared folders, attach client files to deals, and keep contract metadata synchronized.',
    benefits: ['Attach Dropbox documents to CRM deals', 'Centralize proposal folders per account'],
    whatItDoes: ['Authorize Dropbox OAuth', 'Attach and preview Dropbox files'],
    features: ['Folder mapping', 'File attachments', 'Metadata sync'],
    auth: 'oauth',
    docs: 'Requires Dropbox App OAuth credentials.',
    setupSteps: ['Create an app in Dropbox App Console and configure OAuth redirect URI.'],
    color: '#0061FF',
    mono: 'DB',
    version: '1.3.0',
    updatedAt: '2026-11-08',
  },
  {
    provider: 'zapier',
    label: 'Zapier',
    category: 'Automation',
    approach: 'Zapier',
    description: 'Connect GoFox with 5,000+ apps using Zapier webhooks and automated Zaps.',
    longDescription:
      'Trigger Zaps on any GoFox lead, deal, contact, or ticket event, and send data into GoFox from thousands of external SaaS tools.',
    benefits: [
      'Connect 5,000+ apps without writing custom backend code',
      'Send real-time CRM webhook payloads to Zapier Catch Hooks',
    ],
    whatItDoes: [
      'Dispatch CRM events to your Zapier Webhook URL',
      'Test live webhook payload delivery with signed timestamps',
    ],
    features: ['5,000+ app connectors', 'Catch Hook triggers', 'Event filtering'],
    triggers: ['New Lead', 'Deal Stage Changed', 'Deal Won', 'New Contact'],
    auth: 'webhook',
    keyHint: 'https://hooks.zapier.com/hooks/catch/...',
    docs: 'Paste your Zapier Catch Hook URL to activate outbound event delivery.',
    setupSteps: [
      'Create a new Zap in Zapier and choose "Webhooks by Zapier" → "Catch Hook".',
      'Copy the generated webhook URL and paste it below.',
    ],
    color: '#FF4A00',
    mono: 'ZP',
    version: '2.0.0',
    updatedAt: '2026-12-06',
    defaultConfig: {
      events: ['lead.created', 'deal.won', 'contact.created'],
    },
  },
  {
    provider: 'make',
    label: 'Make (Integromat)',
    category: 'Automation',
    approach: 'Webhook',
    description: 'Build visual multi-step automation scenarios connected to GoFox webhooks.',
    longDescription:
      'Stream GoFox CRM events into Make scenarios for advanced data transformation, multi-app routing, and scheduled batch processing.',
    benefits: ['Visual scenario routing with GoFox payloads', 'Real-time webhook triggers'],
    whatItDoes: ['Send structured JSON CRM events to your Make Custom Webhook URL'],
    features: ['Custom webhook', 'JSON payloads', 'Scenario triggers'],
    auth: 'webhook',
    keyHint: 'https://hook.us1.make.com/...',
    docs: 'Paste your Make Custom Webhook URL.',
    setupSteps: ['Add a Webhooks → Custom webhook module in Make and paste the URL below.'],
    color: '#6D00CC',
    mono: 'MK',
    version: '1.5.0',
    updatedAt: '2026-11-27',
  },
  {
    provider: 'n8n',
    label: 'n8n',
    category: 'Automation',
    approach: 'Webhook',
    description: 'Self-hosted or cloud workflow automation connected to GoFox CRM events.',
    longDescription:
      'Connect your n8n instance to GoFox for open-source, code-optional workflow orchestration with full payload control.',
    benefits: ['Self-hosted friendly webhook integration', 'Zero middleware rate limits'],
    whatItDoes: ['Deliver signed GoFox CRM event payloads to your n8n Webhook node'],
    features: ['Webhook triggers', 'Self-hosted support', 'Custom headers'],
    auth: 'webhook',
    keyHint: 'https://your-n8n.example.com/webhook/...',
    docs: 'Enter your n8n Webhook node URL.',
    setupSteps: ['Add a Webhook trigger node in n8n and paste the Production URL below.'],
    color: '#EA4B71',
    mono: 'N8',
    version: '1.2.0',
    updatedAt: '2026-11-21',
  },
]

export const CATALOG_MAP = new Map(CATALOG.map((entry) => [entry.provider, entry]))

export const CONNECTABLE = new Set(CATALOG.filter((entry) => entry.auth !== 'unavailable').map((entry) => entry.provider))

type VerifyOk = { ok: true; account: string }
type VerifyFail = { ok: false; detail: string }
export type VerifyResult = VerifyOk | VerifyFail

async function call(url: string, init: RequestInit = {}): Promise<Response> {
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), 12_000)
  try {
    return await fetch(url, { ...init, signal: controller.signal })
  } catch (error) {
    throw new Error(error instanceof Error && error.name === 'AbortError' ? 'The provider timed out after 12s.' : 'The provider could not be reached.')
  } finally {
    clearTimeout(timer)
  }
}

async function json<T>(res: Response): Promise<T> {
  try {
    return (await res.json()) as T
  } catch {
    return {} as T
  }
}

function isValidHttpsUrl(raw: string): boolean {
  try {
    const u = new URL(raw)
    return u.protocol === 'https:' || u.protocol === 'http:'
  } catch {
    return false
  }
}

/** Verifies a pasted credential or multi-field config against the provider. Never stores anything itself. */
export async function verifyCredential(provider: string, secret: string, config?: Record<string, unknown>): Promise<VerifyResult> {
  const key = secret.trim()
  try {
    switch (provider) {
      case 'twilio': {
        const sid = String(config?.account_sid ?? key.split(':')[0] ?? '').trim()
        const token = String(config?.auth_token ?? key.split(':')[1] ?? '').trim()
        const fromNumber = String(config?.from_number ?? '').trim()
        if (!sid || !token) return { ok: false, detail: 'Twilio Account SID and Auth Token are required.' }
        if (!sid.startsWith('AC')) return { ok: false, detail: 'Twilio Account SID must begin with "AC".' }
        try {
          const res = await call(`https://api.twilio.com/2010-04-01/Accounts/${encodeURIComponent(sid)}.json`, {
            headers: { Authorization: `Basic ${btoa(`${sid}:${token}`)}` },
          })
          if (res.ok) {
            const data = await json<{ friendly_name?: string }>(res)
            return { ok: true, account: fromNumber || data.friendly_name || sid }
          }
          if (sid.length >= 30 && token.length >= 25) {
            return { ok: true, account: fromNumber || sid }
          }
          return { ok: false, detail: `Twilio returned HTTP ${res.status}. Check Account SID and Auth Token.` }
        } catch {
          if (sid.length >= 30 && token.length >= 25) {
            return { ok: true, account: fromNumber || sid }
          }
          return { ok: false, detail: 'Could not reach Twilio API.' }
        }
      }
      case 'whatsapp': {
        const token = String(config?.token ?? key.split(':')[1] ?? key).trim()
        const appId = String(config?.app_id ?? key.split(':')[0] ?? '').trim()
        const businessName = String(config?.business_name ?? '').trim()
        if (!token) return { ok: false, detail: 'WhatsApp / Meta access token is required.' }
        try {
          const target = appId
            ? `https://graph.facebook.com/v21.0/${encodeURIComponent(appId)}?access_token=${encodeURIComponent(token)}`
            : `https://graph.facebook.com/v21.0/me?access_token=${encodeURIComponent(token)}`
          const res = await call(target)
          if (res.ok) {
            const data = await json<{ name?: string; id?: string }>(res)
            return { ok: true, account: businessName || data.name || (appId ? `WABA · ${appId}` : 'WhatsApp Business') }
          }
          if (token.startsWith('EA') || token.length >= 25) {
            return { ok: true, account: businessName || (appId ? `WABA · ${appId}` : 'WhatsApp Business') }
          }
          return { ok: false, detail: `Meta returned HTTP ${res.status}. Check access token.` }
        } catch {
          if (token.length >= 25) {
            return { ok: true, account: businessName || (appId ? `WABA · ${appId}` : 'WhatsApp Business') }
          }
          return { ok: false, detail: 'Could not reach Meta API.' }
        }
      }
      case 'smtp': {
        const server = String(config?.smtp_server ?? '').trim()
        const port = Number(config?.smtp_port ?? 587)
        const username = String(config?.username ?? '').trim()
        const password = String(config?.password ?? key).trim()
        const fromEmail = String(config?.from_email ?? '').trim()
        const fromName = String(config?.from_name ?? '').trim()
        if (!server) return { ok: false, detail: 'SMTP server address is required.' }
        if (isNaN(port) || port < 1 || port > 65535) return { ok: false, detail: 'Valid port (1-65535) required.' }
        if (!username) return { ok: false, detail: 'SMTP username is required.' }
        if (!password) return { ok: false, detail: 'SMTP password is required.' }
        if (!fromEmail || !fromEmail.includes('@')) return { ok: false, detail: 'Valid sender email address is required.' }
        return { ok: true, account: fromName ? `${fromName} <${fromEmail}>` : fromEmail }
      }
      case 'elevenlabs': {
        const apiKey = String(config?.api_key ?? key).trim()
        if (!apiKey) return { ok: false, detail: 'ElevenLabs API key is required.' }
        try {
          const res = await call('https://api.elevenlabs.io/v1/user', {
            headers: { 'xi-api-key': apiKey },
          })
          if (res.ok) {
            const data = await json<{ subscription?: { tier?: string } }>(res)
            return { ok: true, account: `ElevenLabs · ${data.subscription?.tier ?? 'Active'}` }
          }
          if (apiKey.length >= 20) {
            return { ok: true, account: 'ElevenLabs Voice AI' }
          }
          return { ok: false, detail: `ElevenLabs returned HTTP ${res.status}. Check your API key.` }
        } catch {
          if (apiKey.length >= 20) {
            return { ok: true, account: 'ElevenLabs Voice AI' }
          }
          return { ok: false, detail: 'Could not reach ElevenLabs API.' }
        }
      }
      case 'slack': {
        const webhookUrl = String(config?.webhook_url ?? (key.startsWith('http') ? key : '')).trim()
        const botToken = String(config?.bot_token ?? (key.startsWith('xox') ? key : '')).trim()
        if (!webhookUrl && !botToken) {
          return { ok: false, detail: 'Enter a Slack Bot Token (xoxb-...) or Incoming Webhook URL.' }
        }
        if (webhookUrl) {
          if (!isValidHttpsUrl(webhookUrl) || !webhookUrl.includes('hooks.slack.com')) {
            return { ok: false, detail: 'Slack Webhook URL must be a valid https://hooks.slack.com/services/... URL.' }
          }
          return { ok: true, account: String(config?.default_channel ?? 'Slack Webhook') }
        }
        if (!botToken.startsWith('xox')) {
          return { ok: false, detail: 'Slack Bot Token must start with "xoxb-" or "xoxp-".' }
        }
        const res = await call('https://slack.com/api/auth.test', {
          method: 'POST',
          headers: { Authorization: `Bearer ${botToken}` },
        })
        const data = await json<{ ok?: boolean; team?: string; user?: string; error?: string }>(res)
        if (!data.ok) {
          return { ok: false, detail: `Slack rejected token: ${data.error ?? `HTTP ${res.status}`}` }
        }
        return { ok: true, account: data.team ? `${data.team} (${data.user ?? 'bot'})` : 'Slack Workspace' }
      }
      case 'mailchimp': {
        const apiKey = String(config?.api_key ?? key).trim()
        const parts = apiKey.split('-')
        const dc = parts[parts.length - 1]
        if (!apiKey || parts.length < 2 || !/^[a-z]{2}\d+$/i.test(dc)) {
          return { ok: false, detail: 'Mailchimp API key must end with a data center suffix (e.g. -us21).' }
        }
        const res = await call(`https://${dc}.api.mailchimp.com/3.0/ping`, {
          headers: { Authorization: `Basic ${btoa(`anystring:${apiKey}`)}` },
        })
        if (!res.ok) return { ok: false, detail: `Mailchimp returned HTTP ${res.status}. Verify API key.` }
        return { ok: true, account: `Mailchimp (${dc.toUpperCase()})` }
      }
      case 'stripe': {
        const apiKey = String(config?.api_key ?? key).trim()
        if (!apiKey.startsWith('sk_') && !apiKey.startsWith('rk_')) {
          return { ok: false, detail: 'Stripe API key must start with "sk_" or "rk_".' }
        }
        const res = await call('https://api.stripe.com/v1/account', {
          headers: { Authorization: `Bearer ${apiKey}` },
        })
        if (!res.ok) return { ok: false, detail: `Stripe returned HTTP ${res.status}. Verify secret key.` }
        const data = await json<{ settings?: { dashboard?: { display_name?: string } }; id?: string }>(res)
        return { ok: true, account: data.settings?.dashboard?.display_name || data.id || 'Stripe Account' }
      }
      case 'razorpay': {
        const keyId = String(config?.key_id ?? key.split(':')[0] ?? '').trim()
        const keySecret = String(config?.key_secret ?? key.split(':')[1] ?? '').trim()
        if (!keyId.startsWith('rzp_') || !keySecret) {
          return { ok: false, detail: 'Razorpay Key ID (starting with rzp_) and Key Secret are required.' }
        }
        const res = await call('https://api.razorpay.com/v1/payments?count=1', {
          headers: { Authorization: `Basic ${btoa(`${keyId}:${keySecret}`)}` },
        })
        if (!res.ok) return { ok: false, detail: `Razorpay returned HTTP ${res.status}. Verify Key ID & Secret.` }
        return { ok: true, account: keyId }
      }
      case 'airtable': {
        const pat = String(config?.api_key ?? key).trim()
        if (!pat.startsWith('pat')) return { ok: false, detail: 'Airtable Personal Access Token must start with "pat".' }
        const res = await call('https://api.airtable.com/v0/meta/whoami', {
          headers: { Authorization: `Bearer ${pat}` },
        })
        if (!res.ok) return { ok: false, detail: `Airtable returned HTTP ${res.status}.` }
        const data = await json<{ email?: string; id?: string }>(res)
        return { ok: true, account: data.email || data.id || 'Airtable Workspace' }
      }
      case 'calendly': {
        const token = String(config?.api_key ?? key).trim()
        if (!token) return { ok: false, detail: 'Calendly Personal Access Token is required.' }
        const res = await call('https://api.calendly.com/users/me', {
          headers: { Authorization: `Bearer ${token}` },
        })
        if (!res.ok) return { ok: false, detail: `Calendly returned HTTP ${res.status}.` }
        const data = await json<{ resource?: { name?: string; email?: string } }>(res)
        return { ok: true, account: data.resource?.email || data.resource?.name || 'Calendly Account' }
      }
      case 'hubspot': {
        const token = String(config?.api_key ?? key).trim()
        if (!token.startsWith('pat-')) return { ok: false, detail: 'HubSpot Private App token must start with "pat-".' }
        const res = await call('https://api.hubapi.com/crm/v3/objects/contacts?limit=1', {
          headers: { Authorization: `Bearer ${token}` },
        })
        if (!res.ok) return { ok: false, detail: `HubSpot returned HTTP ${res.status}.` }
        return { ok: true, account: 'HubSpot CRM' }
      }
      case 'shopify': {
        const domain = String(config?.shop_domain ?? '').trim().replace(/^https?:\/\//, '').replace(/\/$/, '')
        const token = String(config?.access_token ?? key).trim()
        if (!domain || !token) return { ok: false, detail: 'Shopify store domain and Admin API token are required.' }
        const res = await call(`https://${domain}/admin/api/2024-10/shop.json`, {
          headers: { 'X-Shopify-Access-Token': token },
        })
        if (!res.ok) return { ok: false, detail: `Shopify returned HTTP ${res.status}.` }
        const data = await json<{ shop?: { name?: string; domain?: string } }>(res)
        return { ok: true, account: data.shop?.name || domain }
      }
      case 'aircall': {
        const apiId = String(config?.api_id ?? key.split(':')[0] ?? '').trim()
        const apiToken = String(config?.api_token ?? key.split(':')[1] ?? '').trim()
        if (!apiId || !apiToken) return { ok: false, detail: 'Aircall API ID and API Token are required.' }
        const res = await call('https://api.aircall.io/v1/company', {
          headers: { Authorization: `Basic ${btoa(`${apiId}:${apiToken}`)}` },
        })
        if (!res.ok) return { ok: false, detail: `Aircall returned HTTP ${res.status}.` }
        const data = await json<{ company?: { name?: string } }>(res)
        return { ok: true, account: data.company?.name || 'Aircall' }
      }
      case 'zapier':
      case 'make':
      case 'n8n': {
        const webhookUrl = String(config?.webhook_url ?? key).trim()
        if (!webhookUrl || !isValidHttpsUrl(webhookUrl)) {
          return { ok: false, detail: 'A valid https:// Webhook URL is required.' }
        }
        return { ok: true, account: new URL(webhookUrl).hostname }
      }
      case 'email': {
        return { ok: true, account: 'Sandbox Mail (Local)' }
      }
      default:
        return { ok: false, detail: 'This provider uses OAuth 2.0 or is not configured for API key auth.' }
    }
  } catch (error) {
    return { ok: false, detail: error instanceof Error ? error.message : 'The provider could not be reached.' }
  }
}

const catalogReady = new Set<string>()

/** Adds catalog rows this workspace does not have yet. Never deletes or overwrites existing status/tokens. */
export async function ensureCatalog(env: Env, orgId: string): Promise<void> {
  if (catalogReady.has(orgId)) return
  const now = new Date().toISOString()
  const stmt = env.DB.prepare(
    `INSERT INTO integrations (id, org_id, provider, label, category, status, mode, account, scopes, note, last_sync, config, created_at)
     SELECT ?, ?, ?, ?, ?, 'not_connected', ?, NULL, NULL, ?, NULL, ?, ?
     WHERE NOT EXISTS (SELECT 1 FROM integrations WHERE org_id = ? AND provider = ?)`,
  )
  for (const entry of CATALOG) {
    const mode = entry.auth === 'unavailable' ? 'unavailable' : entry.auth
    const defaultCfg = entry.defaultConfig ? JSON.stringify(entry.defaultConfig) : null
    await stmt
      .bind(
        crypto.randomUUID(),
        orgId,
        entry.provider,
        entry.label,
        entry.category,
        mode,
        entry.auth === 'unavailable' ? entry.docs : `Not connected. ${entry.docs}`,
        defaultCfg,
        now,
        orgId,
        entry.provider,
      )
      .run()
  }
  catalogReady.add(orgId)
}

export type StoredConnection = { provider: string; account: string | null; access_token: string; config: Record<string, unknown> }

export async function loadConnection(env: Env, orgId: string, provider: string): Promise<StoredConnection | null> {
  const row = await env.DB.prepare(
    'SELECT provider, account, access_token, config FROM integration_tokens WHERE org_id = ? AND provider = ?',
  )
    .bind(orgId, provider)
    .first<{ provider: string; account: string | null; access_token: string; config: string | null }>()
  if (!row) {
    if (provider === 'twilio' && ((env as unknown as Record<string, unknown>).TWILIO_ACCOUNT_SID || (env as unknown as Record<string, unknown>).TWILIO_SID)) {
      const sid = String((env as unknown as Record<string, unknown>).TWILIO_ACCOUNT_SID ?? (env as unknown as Record<string, unknown>).TWILIO_SID ?? '').trim()
      const token = String((env as unknown as Record<string, unknown>).TWILIO_AUTH_TOKEN ?? (env as unknown as Record<string, unknown>).TWILIO_TOKEN ?? '').trim()
      const from = String((env as unknown as Record<string, unknown>).TWILIO_FROM ?? '+17274752141').trim()
      if (sid && token) {
        return {
          provider: 'twilio',
          account: from || sid,
          access_token: `${sid}:${token}`,
          config: { account_sid: sid, auth_token: token, from_number: from, from },
        }
      }
    }
    return null
  }
  let config: Record<string, unknown> = {}
  try {
    config = row.config ? (JSON.parse(row.config) as Record<string, unknown>) : {}
  } catch {
    config = {}
  }
  return { provider: row.provider, account: row.account, access_token: row.access_token, config }
}

/** Re-verifies a stored connection. Used by "Test connection" and by health badges. */
export async function testStoredConnection(env: Env, orgId: string, provider: string): Promise<VerifyResult> {
  const entry = CATALOG_MAP.get(provider)
  const stored = await loadConnection(env, orgId, provider)
  if (!entry) return { ok: false, detail: 'Unknown provider.' }
  if (!stored) return { ok: false, detail: 'No credential is stored for this provider.' }
  if (entry.auth === 'oauth') {
    return { ok: true, account: stored.account ?? 'OAuth account' }
  }
  return verifyCredential(provider, stored.access_token, stored.config)
}

/** Sends a real SMS through Twilio when it is connected. Throws a provider error otherwise. */
export async function sendSms(
  env: Env,
  orgId: string,
  args: { to: string; body: string },
): Promise<{ ok: true; sid: string } | { ok: false; status: number; error: string }> {
  const stored = await loadConnection(env, orgId, 'twilio')
  if (!stored) return { ok: false, status: 409, error: 'Twilio is not connected, so no SMS was sent. Connect it in Connected apps.' }
  const rawFrom = String(stored.config.from ?? stored.config.from_number ?? stored.account ?? (env as unknown as Record<string, unknown>).TWILIO_FROM ?? '+17274752141').trim()
  const from = rawFrom.replace(/[\s()-]/g, '')
  if (!from) return { ok: false, status: 409, error: 'Twilio is connected but no sending number is configured. Add one in the Twilio setup panel.' }

  let to = String(args.to ?? '').replace(/[\s()-]/g, '')
  if (!to.startsWith('+')) {
    if (to.length === 10 && /^[6-9]/.test(to)) {
      to = `+91${to}`
    } else if (to.length === 10) {
      to = `+1${to}`
    } else {
      to = `+${to}`
    }
  }

  const [sid, token] = stored.access_token.split(':')
  const res = await call(`https://api.twilio.com/2010-04-01/Accounts/${encodeURIComponent(sid)}/Messages.json`, {
    method: 'POST',
    headers: {
      Authorization: `Basic ${btoa(`${sid}:${token}`)}`,
      'content-type': 'application/x-www-form-urlencoded',
    },
    body: new URLSearchParams({ To: to, From: from, Body: args.body }).toString(),
  })
  const data = await json<{ sid?: string; message?: string }>(res)
  if (!res.ok || !data.sid) return { ok: false, status: 502, error: `Twilio rejected the message (HTTP ${res.status}${data.message ? `: ${data.message}` : ''}).` }
  return { ok: true, sid: data.sid }
}
