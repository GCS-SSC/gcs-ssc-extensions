import type { GcsAuditTableOwnership } from './audit-ownership.js'
export { defineGcsAuditOwnership } from './audit-ownership.js'
export type { GcsAuditTableOwnership, GcsAuditOwnershipRule } from './audit-ownership.js'
export { defineGcsExtensionMessages, translateGcsExtensionMessage } from './messages.js'
export type { GcsExtensionMessages, GcsExtensionMessageValues } from './messages.js'
export type { WorkflowBpmnTask } from './diagrams.js'
export type JsonValue = string | number | boolean | null | JsonValue[] | { [key: string]: JsonValue }

export const GCS_EXTENSION_SDK_VERSION = '0.4.0'

const FETCH_ERROR_TEXT_LIMIT = 2_000

/**
 * Error thrown for failed browser fetch responses with parsed API payloads.
 */
export class FetchResponseError extends Error {
  /** Parsed response payload. */
  readonly data: unknown
  /** Failed browser response. */
  readonly response: Response

  /**
   * Creates a fetch response error.
   *
   * @param response - Failed browser response.
   * @param data - Parsed response payload.
   */
  constructor(response: Response, data: unknown) {
    const nestedData = data && typeof data === 'object' && 'data' in data
      ? (data as { data?: { details?: unknown; message?: unknown } }).data
      : undefined
    const nestedDetails = Array.isArray(nestedData?.details) ? nestedData.details : []
    const flatDetails = data && typeof data === 'object' && 'details' in data && Array.isArray((data as { details?: unknown }).details)
      ? (data as { details: unknown[] }).details
      : []
    const firstDetailMessage = [...nestedDetails, ...flatDetails]
      .map(detail => detail && typeof detail === 'object' && 'message' in detail ? (detail as { message?: unknown }).message : undefined)
      .find(message => typeof message === 'string' && message.length > 0)
    const nestedMessage = nestedData?.message
    const flatMessage = data && typeof data === 'object' && 'message' in data
      ? (data as { message?: unknown }).message
      : undefined
    const rawMessage = firstDetailMessage ?? nestedMessage ?? flatMessage
    const message = rawMessage !== undefined && rawMessage !== null && String(rawMessage).length > 0
      ? String(rawMessage)
      : response.statusText || `HTTP ${response.status}`

    super(message)
    this.name = 'FetchResponseError'
    this.data = data
    this.response = response
  }
}

/**
 * Builds an absolute URL for browser fetch calls while keeping component tests
 * usable in non-window environments.
 *
 * @param path - Relative or absolute request path.
 * @returns URL object suitable for fetch.
 */
export const getClientRequestUrl = (path: string | URL): URL => {
  if (path instanceof URL) {
    return path
  }

  const browserGlobal = globalThis as {
    window?: {
      location?: {
        origin?: string
      }
    }
  }
  const origin = typeof browserGlobal.window?.location?.origin === 'string'
    ? browserGlobal.window.location.origin
    : 'http://localhost'

  return new URL(path, origin)
}

/**
 * Throws a normalized error for failed browser fetch responses.
 *
 * @param response - Failed fetch response.
 * @returns Never returns.
 */
export const throwFetchResponseError = async (response: Response): Promise<never> => {
  const responseWithOptionalClone = response as Response & {
    clone?: () => Response
  }
  const responseForJson = responseWithOptionalClone.clone?.() ?? response
  let payload: unknown
  try {
    payload = await responseForJson.json() as unknown
  } catch {
    payload = undefined
  }

  if (payload !== undefined) {
    throw new FetchResponseError(response, payload)
  }

  const responseForText = responseWithOptionalClone.clone?.() ?? response
  const textBody = await responseForText.text().catch(() => '')
  const trimmedTextBody = textBody.trim()
  const truncatedTextBody = trimmedTextBody.length > FETCH_ERROR_TEXT_LIMIT
    ? `${trimmedTextBody.slice(0, FETCH_ERROR_TEXT_LIMIT)}...`
    : trimmedTextBody
  const message = truncatedTextBody.length > 0
    ? truncatedTextBody
    : response.statusText.length > 0
      ? response.statusText
      : `HTTP ${response.status}`
  throw new FetchResponseError(response, {
    data: {
      message
    },
    status: response.status,
    statusText: response.statusText,
    text: truncatedTextBody
  })
}

export type GcsExtensionSlot =
  | 'workflow.flow'
  | 'payment.evidence'
  | 'textarea.after'
  | 'bilingual-field.after'
  | 'agreement.descriptions.after'
  | 'agreement.profile.classification.fields'
  | 'agreement.profile.profile.fields'
  | 'agreement.profile.risk-management.fields'
  | 'agreement.profile.sections.after'
  | 'proponent.descriptions.after'

export type GcsExtensionRbacAction = 'create' | 'read' | 'update' | 'delete'

export type GcsExtensionRbacSubject =
  | 'system'
  | 'agency'
  | 'transfer_payment'
  | 'role'
  | 'user'
  | 'applicant_recipient'
  | 'agreement'

export interface GcsExtensionRbacRequirement {
  subject: GcsExtensionRbacSubject
  action: GcsExtensionRbacAction
}

export type GcsExtensionEntityTabTarget = 'agreement' | 'proponent' | 'claim' | 'monitor' | 'opportunity' | 'payment'

export type GcsExtensionEntityType =
  | 'fundingopportunity'
  | 'transferpaymentstream'
  | 'fundingcaseintake'
  | 'fundingcaseagreement'
  | 'applicantrecipient'
  | 'commonreview'
  | 'commonrecommendation'
  | 'commondatacollection'
  | 'fundingcaseamendment'
  | 'fundingcasecommitment'
  | 'fundingcasemonitor'
  | 'fundingclaimreconcile'
  | 'fundingcaseforecast'
  | 'fundingcasepayment'
  | 'fundingcasejournalvoucher'
  | 'fundingcasecorrection'
  | 'fundingcaserecommendation'

export interface GcsExtensionEntityDefinition {
  type: GcsExtensionEntityType
  label: GcsExtensionBilingualLabel
}

export interface GcsExtensionEntityFieldDefinition {
  entityType: GcsExtensionEntityType
  key: string
  label: GcsExtensionBilingualLabel
  required: boolean
  collection?: string
  valueType: 'string' | 'number' | 'money' | 'date' | 'boolean' | 'json'
}

export type GcsExtensionCreateOperation =
  | 'agreement.commitments.create'
  | 'agreement.payments.create'

export type GcsExtensionCreateActionMode = 'append' | 'replace'

export interface GcsExtensionBilingualLabel {
  en: string
  fr: string
}

export type GcsTextareaTargetLocale = 'en' | 'fr'

export type GcsTextareaKnownTargetKey =
  | 'agreement.description'
  | 'proponent.description'

export type GcsTextareaTargetKey = GcsTextareaKnownTargetKey | (string & {})

export interface GcsTextareaTargetDefinition {
  key: GcsTextareaKnownTargetKey
  label: Record<GcsTextareaTargetLocale, string>
  description: Record<GcsTextareaTargetLocale, string>
}

export interface GcsTextareaTargetContext {
  kind: GcsTextareaTargetKey
  targetKey?: GcsTextareaTargetKey
  locale: GcsTextareaTargetLocale
  label?: string
  text: string
  streamId?: string
  agencyId?: string
  entityType?: string
  entityId?: string
  ownerType?: string
  ownerId?: string
  extensions?: Record<string, Record<string, unknown>>
  setExtensionPayload?: (extensionKey: string, payloadKey: string, value: unknown) => void
}

/** A live text control deliberately exposed by the host; never a persisted-data API. */
export interface GcsBilingualTextField {
  path: string
  locale: 'en' | 'fr'
  getText: () => string
  isEditable: () => boolean
}

/** One registered bilingual pair. Applying text checks the original values and form identity. */
export interface GcsBilingualFieldExtensionContext {
  kind: 'bilingual-field'
  source: GcsBilingualTextField
  target: GcsBilingualTextField
  /** Returns false after navigation, control removal, scope changes or intervening edits. */
  applyTranslation: (text: string, expected: { source: string; target: string }) => boolean
  agencyId?: string
  streamId?: string
  agreementId?: string
  applicantRecipientId?: string
  /** App-wide Proponents carry separately authorized agency choices. */
  agencies?: GcsProponentContributionAgency[]
}

export interface GcsTextareaExtensionContext {
  textarea: GcsTextareaTargetContext
}

export interface GcsAgreementProfileExtensionContext {
  kind: 'agreement.profile'
  mode: 'create' | 'read' | 'update'
  agreementId?: string
  streamId?: string
  ownerType: 'fundingcaseagreement'
  ownerId?: string
  profile: Record<string, unknown>
  extensions?: Record<string, Record<string, unknown>>
  setExtensionPayload?: (extensionKey: string, payloadKey: string, value: unknown) => void
}

export interface GcsAgreementDescriptionsExtensionContext {
  kind: 'agreement.descriptions'
  agreementId?: string
  streamId?: string
  descriptions: Record<GcsTextareaTargetLocale, string>
  extensions?: Record<string, Record<string, unknown>>
  setExtensionPayload?: (extensionKey: string, payloadKey: string, value: unknown) => void
}

/** Client context for app-wide Proponent descriptions after host agency resolution. */
export interface GcsProponentDescriptionsExtensionContext {
  kind: 'proponent.descriptions'
  applicantRecipientId?: string
  agencies: GcsProponentContributionAgency[]
  descriptions: Record<GcsTextareaTargetLocale, string>
  extensions?: Record<string, Record<string, unknown>>
  setExtensionPayload?: (extensionKey: string, payloadKey: string, value: unknown) => void
  agencyId?: never
}

/** Payment-owned retained evidence; the extension loads its own stored calculations. */
export interface GcsPaymentEvidenceExtensionContext {
  kind: 'payment.evidence'
  agreementId: string
  paymentId: string
  ownerType: 'fundingcasepayment'
  ownerId: string
}

export interface GcsExtensionUnknownSlotContext {
  /** Named host contexts use their explicit SDK type so they cannot bypass its scope boundary. */
  kind?: never
  [key: string]: unknown
}

export type GcsExtensionSlotContext =
  | GcsPaymentEvidenceExtensionContext
  | GcsTextareaExtensionContext
  | GcsBilingualFieldExtensionContext
  | GcsAgreementProfileExtensionContext
  | GcsAgreementDescriptionsExtensionContext
  | GcsProponentDescriptionsExtensionContext
  | GcsExtensionUnknownSlotContext

export const GCS_TEXTAREA_TARGETS: GcsTextareaTargetDefinition[] = [
  {
    key: 'agreement.description',
    label: {
      en: 'Agreement descriptions',
      fr: 'Descriptions d’entente'
    },
    description: {
      en: 'Targets the English and French agreement description fields.',
      fr: 'Cible les champs de description français et anglais de l’entente.'
    }
  },
  {
    key: 'proponent.description',
    label: {
      en: 'Proponent descriptions',
      fr: 'Descriptions de promoteur'
    },
    description: {
      en: 'Targets the English and French proponent description fields.',
      fr: 'Cible les champs de description français et anglais du promoteur.'
    }
  }
]

export const GCS_EXTENSION_ENTITIES: GcsExtensionEntityDefinition[] = [
  { type: 'fundingopportunity', label: { en: 'Funding Opportunities', fr: 'Possibilités de financement' } },
  { type: 'transferpaymentstream', label: { en: 'Streams', fr: 'Volets' } },
  { type: 'fundingcaseintake', label: { en: 'Intakes', fr: 'Dossiers de demande' } },
  { type: 'fundingcaseagreement', label: { en: 'Agreements', fr: 'Ententes' } },
  { type: 'applicantrecipient', label: { en: 'Proponents', fr: 'Promoteurs' } },
  { type: 'commonreview', label: { en: 'Reviews', fr: 'Examens' } },
  { type: 'commonrecommendation', label: { en: 'Recommendations', fr: 'Recommandations' } },
  { type: 'commondatacollection', label: { en: 'Data Collections', fr: 'Collectes de données' } },
  { type: 'fundingcaseamendment', label: { en: 'Amendments', fr: 'Modifications' } },
  { type: 'fundingcasecommitment', label: { en: 'Commitments', fr: 'Engagements' } },
  { type: 'fundingcasemonitor', label: { en: 'Monitors', fr: 'Surveillances' } },
  { type: 'fundingclaimreconcile', label: { en: 'Claims', fr: 'Demandes de remboursement' } },
  { type: 'fundingcaseforecast', label: { en: 'Forecasts', fr: 'Prévisions' } },
  { type: 'fundingcasecorrection', label: { en: 'Corrections', fr: 'Corrections' } },
  { type: 'fundingcasejournalvoucher', label: { en: 'Journal Vouchers', fr: 'Pièces de journal' } },
  { type: 'fundingcasepayment', label: { en: 'Payments', fr: 'Paiements' } },
  { type: 'fundingcaserecommendation', label: { en: 'Case Recommendations', fr: 'Recommandations de dossier' } }
]

export const GCS_EXTENSION_CLAIM_FIELDS: GcsExtensionEntityFieldDefinition[] = [
  {
    entityType: 'fundingclaimreconcile',
    key: 'egcs_fc_fundingagreement',
    label: { en: 'Agreement number', fr: 'Numéro d’entente' },
    required: true,
    valueType: 'string'
  },
  {
    entityType: 'fundingclaimreconcile',
    key: 'egcs_fc_fiscalyear',
    label: { en: 'Fiscal year', fr: 'Exercice financier' },
    required: true,
    valueType: 'string'
  },
  {
    entityType: 'fundingclaimreconcile',
    key: 'egcs_fc_periodstart',
    label: { en: 'Claim period start month', fr: 'Mois de début de la période de demande de remboursement' },
    required: true,
    valueType: 'number'
  },
  {
    entityType: 'fundingclaimreconcile',
    key: 'egcs_fc_periodend',
    label: { en: 'Claim period end month', fr: 'Mois de fin de la période de demande de remboursement' },
    required: true,
    valueType: 'number'
  },
  {
    entityType: 'fundingclaimreconcile',
    key: 'egcs_fc_receiveddate',
    label: { en: 'Received date', fr: 'Date de réception' },
    required: true,
    valueType: 'date'
  },
  {
    entityType: 'fundingclaimreconcile',
    key: 'egcs_fc_isfinalforyear',
    label: { en: 'Final for year', fr: 'Finale pour l’exercice' },
    required: false,
    valueType: 'boolean'
  },
  {
    entityType: 'fundingclaimreconcile',
    key: 'egcs_fc_submittedcostcategory',
    label: { en: 'Cost category', fr: 'Catégorie de coût' },
    required: true,
    collection: 'submitted_line_items',
    valueType: 'string'
  },
  {
    entityType: 'fundingclaimreconcile',
    key: 'egcs_fc_submittedcostsubsection',
    label: { en: 'Subsection', fr: 'Sous-section' },
    required: true,
    collection: 'submitted_line_items',
    valueType: 'string'
  },
  {
    entityType: 'fundingclaimreconcile',
    key: 'egcs_fc_submittedlineitem',
    label: { en: 'Line item', fr: 'Poste' },
    required: true,
    collection: 'submitted_line_items',
    valueType: 'string'
  },
  {
    entityType: 'fundingclaimreconcile',
    key: 'egcs_fc_amount',
    label: { en: 'Submitted amount', fr: 'Montant soumis' },
    required: true,
    collection: 'submitted_line_items',
    valueType: 'money'
  }
]

export interface GcsExtensionComponentDefinition {
  path: string
  componentName?: string
}

/** Business entity identity supplied by the host to a storage provider. */
export interface GcsFileStorageTarget {
  entityType: string
  entityId: string
}

export type GcsFileStoragePurpose = 'attachment' | 'document-template' | 'generated-document'
export type GcsFileStorageMetadataPersistence = 'host' | 'provider'
export type GcsFileStorageMetadataMutability = 'upload-only' | 'editable'

export interface GcsFileStorageMetadataContributionDefinition {
  component: GcsExtensionComponentDefinition
  validator: {
    path: string
  }
  persistence: GcsFileStorageMetadataPersistence
  mutability: GcsFileStorageMetadataMutability
  /** Positive integer identifying the provider-owned metadata contract. */
  contractVersion: number
}

/** Singular object-storage contribution. The containing extension key is its permanent provider ID. */
export interface GcsFileStorageProviderDefinition {
  adapter: {
    path: string
  }
  metadata?: GcsFileStorageMetadataContributionDefinition
}

/** Server-only notification delivery contribution. The extension key identifies the provider. */
export interface GcsNotificationProviderDefinition {
  adapter: { path: string }
}

export interface GcsRegisteredNotificationProviderDefinition {
  adapter: { id: string }
}

/** Host-defined notification event and the fields available to template mappings. */
export interface GcsNotificationNotifier {
  id: string
  name: GcsExtensionBilingualLabel
  fields: Array<{
    id: string
    name: GcsExtensionBilingualLabel
    group: { id: string; name: GcsExtensionBilingualLabel }
    type: 'text' | 'email' | 'localized-text' | 'date' | 'time'
  }>
}

export type GcsNotificationLocale = 'en' | 'fr'

/** New language-sensitive bindings retain an explicit locale for each placeholder. */
export type GcsNotificationAuthoredFieldMapping =
  | string
  | { fieldId: string; locale: GcsNotificationLocale }
  | { fieldId: string; timeZone: string; locale: GcsNotificationLocale }

/** Read contract also retains earlier temporal bindings so editors can repair them. */
export type GcsNotificationFieldMapping =
  | GcsNotificationAuthoredFieldMapping
  | { fieldId: string; timeZone: string }

/** A provider template's placeholder keys mapped to host-defined notifier fields. */
export interface GcsNotificationMapping {
  templateId: string
  /** Host email field ID. Missing earlier values remain editable but cannot send. */
  recipientEmail?: string
  personalisation: Record<string, GcsNotificationFieldMapping>
}

/** New saves require an explicit recipient binding and catalog-validated field bindings. */
export interface GcsNotificationAuthoredMapping extends Omit<GcsNotificationMapping, 'recipientEmail' | 'personalisation'> {
  recipientEmail: string
  personalisation: Record<string, GcsNotificationAuthoredFieldMapping>
}

/** Email template metadata; provider-specific content remains in the delivery service. */
export interface GcsNotificationTemplate {
  id: string
  name: string
  kind: 'email'
  requiredPersonalisation: string[]
}

export interface GcsExtensionSlotDefinition extends GcsExtensionComponentDefinition {
  slot: GcsExtensionSlot
}

type GcsExtensionAgreementEntityTabTarget = Exclude<GcsExtensionEntityTabTarget, 'proponent' | 'opportunity'>

type GcsExtensionEntityTabAuthorization =
  | {
    target: 'proponent'
    rbac: GcsExtensionRbacRequirement & { subject: 'applicant_recipient' }
    /** Require Agency read on each exposed agency because the tab calls Agency-scoped APIs. */
    agencyReadRequired?: boolean
    detailPage?: never
  }
  | {
    target: 'agreement'
    rbac: GcsExtensionRbacRequirement & { subject: 'agreement' }
    agencyReadRequired?: never
    /** Optional record detail component, reached through the host's authorized Agreement tab. */
    detailPage?: GcsExtensionComponentDefinition
  }
  | {
    target: Exclude<GcsExtensionAgreementEntityTabTarget, 'agreement'>
    rbac: GcsExtensionRbacRequirement & { subject: 'agreement' }
    agencyReadRequired?: never
    detailPage?: never
  }
  | {
    target: 'opportunity'
    rbac: GcsExtensionRbacRequirement & { subject: 'transfer_payment' }
    agencyReadRequired?: never
    detailPage?: never
  }

export type GcsExtensionEntityTabDefinition = GcsExtensionComponentDefinition & GcsExtensionEntityTabAuthorization & {
  id: string
  label: GcsExtensionBilingualLabel
  icon?: string
  /** Host filters this tab using one agency extension JSON configuration value. */
  agencyConfigVisibility?: { key: string; values: string[] }
}

export interface GcsExtensionCreateActionDefinition extends GcsExtensionComponentDefinition {
  operation: GcsExtensionCreateOperation
  id: string
  mode: GcsExtensionCreateActionMode
  label: GcsExtensionBilingualLabel
  icon?: string
  rbac: GcsExtensionRbacRequirement
}

export interface GcsExtensionPaymentAmountCalculatorDefinition extends GcsExtensionComponentDefinition {
  operation: 'agreement.payments.create'
  id: string
  label: GcsExtensionBilingualLabel
  rbac: GcsExtensionRbacRequirement
}

export interface GcsExtensionAssetDefinition {
  baseURL: string
  path?: string
  package?: string
  packagePath?: string
}

export type GcsExtensionServerEntityRbacRequirement =
  | (GcsExtensionRbacRequirement & {
    subject: 'applicant_recipient'
    entity: {
      target: 'proponent'
      param: string
    }
  })
  | (GcsExtensionRbacRequirement & {
    subject: 'agreement'
    entity: {
      target: GcsExtensionAgreementEntityTabTarget
      param: string
    }
  })
  | (GcsExtensionRbacRequirement & {
    subject: 'transfer_payment'
    entity: { target: 'opportunity'; param: string }
  })

export interface GcsExtensionServerHandlerDefinition {
  route: string
  method?: 'get' | 'post' | 'put' | 'patch' | 'delete'
  path: string
  /**
   * Use `manual` only when the handler performs domain authorization itself.
   * Prefer `rbac`, which lets the host resolve entity config and enforce access
   * before extension code runs.
   */
  auth?: 'manual'
  rbac?:
    | GcsExtensionServerEntityRbacRequirement
    | (GcsExtensionRbacRequirement & {
      stream: {
        param: string
      }
    })
    | (GcsExtensionRbacRequirement & {
      agency: {
        param: string
      }
    })
    | (GcsExtensionRbacRequirement & { subject: 'system'; global: true })
}

export interface GcsExtensionRuntimeResolverDefinition {
  path: string
}

export interface GcsExtensionMigrationDefinition {
  path: string
}

export type GcsLifecycleEntityCompletionCapability = 'supported' | 'none'
export type GcsLifecycleEntityApprovalSubmissionCapability = 'on_completion' | 'none'
export type GcsLifecycleEntityStandardWorkflowCapability = 'explicit'
export type GcsLifecycleEntityOwnerKind = 'agreement' | 'proponent'
export type GcsLifecycleEntityAssignmentMode = 'independent' | 'inherited'
export type GcsQualifiedExtensionEntityType = `${string}:${string}`

/**
 * Declares one extension-owned business entity to the host lifecycle engine.
 * The host qualifies `type` as `<extension-key>:<local-type>`; extensions must
 * persist and exchange the qualified identity rather than inventing aliases.
 */
export interface GcsExtensionLifecycleEntityDefinition {
  type: string
  label: GcsExtensionBilingualLabel
  completion: GcsLifecycleEntityCompletionCapability
  approvalSubmission: GcsLifecycleEntityApprovalSubmissionCapability
  standardWorkflow: GcsLifecycleEntityStandardWorkflowCapability
  supportsDirectReviews: boolean
  ownerKind: GcsLifecycleEntityOwnerKind
  assignmentMode: GcsLifecycleEntityAssignmentMode
  adapter: {
    path: string
  }
}

export interface GcsResolvedExtensionLifecycleEntityDefinition extends Omit<
  GcsExtensionLifecycleEntityDefinition,
  'type' | 'adapter'
> {
  localType: string
  type: GcsQualifiedExtensionEntityType
  adapter: {
    path: string
  }
}

export interface GcsRegisteredExtensionLifecycleEntityDefinition extends Omit<
  GcsResolvedExtensionLifecycleEntityDefinition,
  'adapter'
> {
  adapter: {
    id: string
  }
}

export type GcsExtensionHostCapability =
  | 'agency-config'
  | 'agency-workspace'
  | 'agency-workspace-navigation'
  | 'signed-in-sidebar-modal'
  | 'stream-config-modal'
  | 'stream-config-page'
  | 'entity-tabs'
  | 'entity-detail-pages'
  | 'workflow-flow'
  | 'payment-evidence'
  | 'textarea-slots'
  | 'bilingual-field-slots'
  | 'create-actions'
  | 'payment-amount-calculators'
  | 'agreement-payment-capacity'
  | 'server-handlers'
  | 'server-handler-rbac'
  | 'migrations'
  | 'runtime-resolution'
  | 'public-assets'
  | 'extension-ui'
  | 'extension-api-client'
  | 'host-api-client'
  | 'extension-kv'
  | 'extension-secrets'
  | 'extension-create-operation-hooks'
  | 'extension-lifecycle-hooks'
  | 'lifecycle-entities'
  | 'file-storage-provider'
  | 'notification-provider'
  | 'agreement-number-provider'
  | 'agreement-financial-number-provider'
  | 'coding-allocator'
  | 'configuration-access'
  | 'scheduled-agreement-import'
  | 'agreement-submission-receipt'
  | 'scheduled-intake-import'
  | 'funding-case-intake-receipt'
  | 'portal-agency-context-v1'
  | 'background-queue'
  | 'agency-only-configuration'
  | 'system-extensions'
  | 'audit-ownership'

/** Minimum host role for changing extension enablement or JSON configuration. */
export type GcsExtensionConfigurationAccess = 'contributor' | 'manager'

/** Sidebar placement declared by an extension; lower order values appear first. */
export interface GcsExtensionWorkspaceNavigation {
  category: 'management' | 'administration'
  /** Safe integer; equal orders are resolved by the stable destination ID. */
  order: number
}

export interface GcsExtensionAdminDefinition {
  agency?: GcsExtensionComponentDefinition
  /** Dedicated Agency workspace; its component receives the selected tab as `section`. */
  agencyWorkspace?: {
    navigation: GcsExtensionWorkspaceNavigation
    label: GcsExtensionBilingualLabel
    icon?: string
    tabs: Array<{ id: string; label: GcsExtensionBilingualLabel; icon?: string }>
  }
  streamConfig?: GcsExtensionComponentDefinition
  streamConfigPage?: GcsExtensionComponentDefinition
  /** Workspace available to System Managers while the system extension is enabled. */
  systemWorkspace?: GcsExtensionComponentDefinition
}

/** A system extension's sidebar modal for active accounts. The component receives its trigger slot. */
export interface GcsExtensionSignedInSidebarModal extends GcsExtensionComponentDefinition {
  label: GcsExtensionBilingualLabel
  icon: string
}

export interface GcsExtensionDefinition {
  signedInSidebarModal?: GcsExtensionSignedInSidebarModal
  /** Server-only table ownership declarations. Omitted extension tables are global. */
  auditOwnership?: GcsAuditTableOwnership[]
  key: string
  /** Defaults to Contributor; explicit values require the configuration-access capability. */
  configurationAccess?: GcsExtensionConfigurationAccess
  /** System extensions have one installation-wide toggle. Agency-only extensions have no stream settings. */
  configurationScope?: 'agency' | 'system'
  sdkVersion: string
  requiredHostCapabilities: GcsExtensionHostCapability[]
  name: {
    en: string
    fr: string
  }
  description?: {
    en: string
    fr: string
  }
  admin?: GcsExtensionAdminDefinition
  client?: {
    slots?: GcsExtensionSlotDefinition[]
    tabs?: GcsExtensionEntityTabDefinition[]
    createActions?: GcsExtensionCreateActionDefinition[]
    paymentAmountCalculators?: GcsExtensionPaymentAmountCalculatorDefinition[]
  }
  css?: string[]
  assets?: GcsExtensionAssetDefinition[]
  serverHandlers?: GcsExtensionServerHandlerDefinition[]
  migrations?: GcsExtensionMigrationDefinition[]
  entities?: GcsExtensionLifecycleEntityDefinition[]
  runtime?: GcsExtensionRuntimeResolverDefinition
  nitroPlugin?: string
  agreementNumberProvider?: { path: string }
  agreementFinancialNumberProvider?: { path: string }
  /** Server allocator for host-created financial coding; the host validates and persists its result. */
  codingAllocator?: { path: string }
  notificationProvider?: GcsNotificationProviderDefinition
  fileStorageProvider?: GcsFileStorageProviderDefinition
}

export interface GcsResolvedFileStorageProviderDefinition extends Omit<GcsFileStorageProviderDefinition, 'metadata'> {
  adapter: { path: string }
  metadata?: Omit<GcsFileStorageMetadataContributionDefinition, 'component' | 'validator'> & {
    component: GcsExtensionComponentDefinition
    validator: { path: string }
  }
}

export interface GcsRegisteredFileStorageProviderDefinition {
  adapter: { id: string }
  metadata?: Omit<GcsFileStorageMetadataContributionDefinition, 'component' | 'validator'> & {
    component: GcsClientExtensionComponentDefinition
    validator: { id: string }
  }
}

export interface GcsResolvedExtension extends Omit<GcsExtensionDefinition, 'admin' | 'client' | 'css' | 'assets' | 'serverHandlers' | 'migrations' | 'entities' | 'runtime' | 'nitroPlugin' | 'fileStorageProvider'> {
  packageName: string
  rootDir: string
  sdkVersion: string
  requiredHostCapabilities: GcsExtensionHostCapability[]
  admin: GcsExtensionAdminDefinition
  client: {
    slots: GcsExtensionSlotDefinition[]
    tabs: Array<GcsExtensionEntityTabDefinition & {
      value?: string
    }>
    createActions: Array<GcsExtensionCreateActionDefinition & {
      value?: string
    }>
    paymentAmountCalculators: Array<GcsExtensionPaymentAmountCalculatorDefinition & {
      value?: string
    }>
  }
  css: string[]
  assets: Array<{
    baseURL: string
    dir: string
  }>
  serverHandlers: Array<{
    route: string
    method?: 'get' | 'post' | 'put' | 'patch' | 'delete'
    path: string
    auth?: 'manual'
    rbac?: GcsExtensionServerHandlerDefinition['rbac']
  }>
  migrations: Array<{
    key: string
    path: string
  }>
  entities?: GcsResolvedExtensionLifecycleEntityDefinition[]
  runtime?: GcsExtensionRuntimeResolverDefinition
  nitroPlugin?: string
  fileStorageProvider?: GcsResolvedFileStorageProviderDefinition
}

export type GcsClientExtensionComponentDefinition = Omit<GcsExtensionComponentDefinition, 'path'> & {
  componentName?: string
}

export type GcsClientExtensionSlotDefinition = Omit<GcsExtensionSlotDefinition, 'path'> & {
  componentName?: string
}

export type GcsClientExtensionEntityTabDefinition = Omit<GcsExtensionEntityTabDefinition, 'path' | 'detailPage'> & {
  value?: string
  componentName?: string
  detailPage?: GcsClientExtensionComponentDefinition
}

export type GcsClientExtensionCreateActionDefinition = Omit<GcsExtensionCreateActionDefinition, 'path'> & {
  value?: string
  componentName?: string
}

export type GcsClientExtensionPaymentAmountCalculatorDefinition = Omit<GcsExtensionPaymentAmountCalculatorDefinition, 'path'> & {
  value?: string
  componentName?: string
}

export interface GcsClientExtensionManifest {
  signedInSidebarModal?: Omit<GcsExtensionSignedInSidebarModal, 'path'> & { componentName: string }
  key: string
  configurationAccess?: GcsExtensionConfigurationAccess
  configurationScope?: GcsExtensionDefinition['configurationScope']
  name: {
    en: string
    fr: string
  }
  description?: {
    en: string
    fr: string
  }
  sdkVersion: string
  admin: {
    agency?: GcsClientExtensionComponentDefinition
    agencyWorkspace?: GcsExtensionAdminDefinition['agencyWorkspace']
    streamConfig?: GcsClientExtensionComponentDefinition
    streamConfigPage?: GcsClientExtensionComponentDefinition
    systemWorkspace?: Omit<GcsExtensionComponentDefinition, 'path'> & { componentName: string }
  }
  client: {
    slots: GcsClientExtensionSlotDefinition[]
    tabs: GcsClientExtensionEntityTabDefinition[]
    createActions: GcsClientExtensionCreateActionDefinition[]
    paymentAmountCalculators: GcsClientExtensionPaymentAmountCalculatorDefinition[]
  }
  notificationProvider?: Record<string, never>
  fileStorageProvider?: {
    metadata?: Omit<GcsFileStorageMetadataContributionDefinition, 'component' | 'validator'> & {
      component: GcsClientExtensionComponentDefinition
    }
  }
}

export type GcsExtensionJsonConfig = Record<string, JsonValue>

export type ExtensionScope =
  | { type: 'global' }
  | { type: 'agency'; agencyId: string }
  | {
    type: 'entity'
    agencyId: string
    path: Array<{
      type: string
      id: string
    }>
  }

export type ExtensionEntityOwnerType =
  | 'fundingopportunity'
  | 'fundingcaseagreement'
  | 'applicantrecipient'
  | 'fundingcaseagreementclaim'
  | 'fundingcaseagreementmonitor'
  | 'fundingcasepayment'

export interface GcsProponentContributionAgency {
  agencyId: string
  nameEn: string
  nameFr: string
  config: GcsExtensionJsonConfig
}

export type ExtensionEntityTabContext = {
  target: 'proponent'
  applicantRecipientId: string
  ownerType: 'applicantrecipient'
  ownerId: string
  /** Host-authorized, enabled agencies for this contribution; no page-wide agency selection. */
  agencies: GcsProponentContributionAgency[]
  agencyId?: never
  streamId?: never
  agreementId?: never
  claimId?: never
  paymentId?: never
  monitorId?: never
  opportunityId?: never
  scope?: never
} | {
  target: Exclude<GcsExtensionEntityTabTarget, 'proponent'>
  agencyId: string
  streamId?: string
  agreementId?: string
  applicantRecipientId?: string
  claimId?: string
  paymentId?: string
  monitorId?: string
  opportunityId?: string
  ownerType: ExtensionEntityOwnerType
  ownerId: string
  scope: ExtensionScope
}

export interface GcsExtensionRuntimeContext {
  slot: GcsExtensionSlot
  paymentId?: string
  agreementId?: string
  streamId?: string
  agencyId?: string
  applicantRecipientId?: string
}

export interface GcsExtensionRuntimeHostContext {
  event: unknown
  db: unknown
  auth?: unknown
}

export type GcsExtensionRuntimeResolver = (
  host: GcsExtensionRuntimeHostContext,
  context: GcsExtensionRuntimeContext
) => Promise<GcsExtensionRuntimeResolution | null | undefined> | GcsExtensionRuntimeResolution | null | undefined

export interface GcsExtensionRuntimeResolution {
  enabled: boolean
  config?: GcsExtensionJsonConfig
}

/**
 * Marks an extension definition for host discovery without transforming its manifest.
 */
export const defineGcsExtension = (definition: GcsExtensionDefinition): GcsExtensionDefinition => definition

/** Stable creation-time sources. Bilingual values are selected explicitly, never by request locale. */
export const GCS_AGREEMENT_NUMBER_FIELDS = [
  'agreement.title_en', 'agreement.title_fr', 'agreement.startDate', 'agreement.endDate',
  'agreement.financialSystemNumber', 'agency.id', 'agency.name_en', 'agency.name_fr',
  'program.id', 'program.name_en', 'program.name_fr', 'stream.id', 'stream.name_en', 'stream.name_fr',
  'agency.abbreviation_en', 'agency.abbreviation_fr', 'program.abbreviation_en', 'program.abbreviation_fr',
  'stream.abbreviation_en', 'stream.abbreviation_fr'
] as const
export type GcsAgreementNumberField = typeof GCS_AGREEMENT_NUMBER_FIELDS[number]
export type GcsAgreementNumberSources = Record<GcsAgreementNumberField, string>
export interface GcsAgreementNumberMode { mode: 'manual' | 'generated' }
