import type { JsonValue } from './index.js'

type LocalizedTitle = { en: string; fr: string }

interface PortalContextBase {
  title: LocalizedTitle
  streamId: string
  program: { id: string; title: LocalizedTitle }
  streamTitle: LocalizedTitle
  opensAt: string
  closesAt: string
  proponentIds: string[]
}

export interface GcsPortalAdminFinancialContextV1 {
  fiscalYearId: string
  balance: {
    currency: 'CAD' | 'USD' | 'EUR' | 'GBP' | 'JPY' | 'CHF' | 'AUD' | 'NZD'
    agreementValue: string
    alreadyClaimed: string
    asOf: string
    periodStart: string
    categories: Array<{
      id: string
      label: LocalizedTitle
      subsections: Array<{ id: string; label: LocalizedTitle; allocatedAmount: string; alreadyClaimed: string }>
    }>
  }
  lines: Array<{ categoryId: string; subsectionId: string; budgetLineItemId: string }>
}

interface PortalNativeApplication {
  id: string
  proponentId: string
  sharedAt: string
  status: {
    label: LocalizedTitle
    colour: 'neutral' | 'blue' | 'green' | 'amber' | 'red'
    terminal: boolean
  } | null
}

export type GcsPortalAdminContextV1 =
  | (PortalContextBase & { kind: 'agreement'; agreementNumber: string; financial: GcsPortalAdminFinancialContextV1[]; financialFields?: PortalFinancialField[] })
  | (PortalContextBase & { kind: 'opportunity'; nativeApplications?: PortalNativeApplication[] })

export interface GcsPortalAdminAgencySnapshotV1 {
  agencyId: string
  sourceRevision: number
  contexts: Array<{ id: string; context: GcsPortalAdminContextV1 }>
}

export interface GcsPortalStreamFieldDefinitionV1 {
  fieldId: string
  kind: 'text' | 'number' | 'currency' | 'relational' | 'email' | 'date' | 'table' | 'repeating'
  required: boolean
  order: number
  multiple: boolean
  presentation: 'single_line' | 'multiline' | 'checkboxes'
  discriminator: boolean
  minimum: number | null
  maximum: number | null
  decimalPlaces: number | null
  structure: JsonValue
  section: { id: string; title: LocalizedTitle; order: number; beforeEntity: boolean } | null
  options: Array<{ id: string; title: LocalizedTitle; category: { en: string | null; fr: string | null } }>
}

type PortalFinancialField = {
  target: 'claim' | 'forecast'
  title: LocalizedTitle
  definition: GcsPortalStreamFieldDefinitionV1
  nativeDefinition: JsonValue
}

export type GcsPortalAgencyRecordV1 = { id: string } & (
  | { kind: 'program'; title: LocalizedTitle }
  | { kind: 'stream'; programId: string; title: LocalizedTitle }
  | { kind: 'proponent'; nativeId: string; legalName: { en: string | null; fr: string | null } }
  | { kind: 'agreement'; nativeId: string; context: Omit<Extract<GcsPortalAdminContextV1, { kind: 'agreement' }>, 'financial' | 'financialFields'> }
  | { kind: 'opportunity'; nativeId: string; context: Extract<GcsPortalAdminContextV1, { kind: 'opportunity' }>; streamIds: string[] }
  | { kind: 'streamField'; streamId: string; target: 'agreement' | 'claim' | 'forecast'; title: LocalizedTitle; definition: GcsPortalStreamFieldDefinitionV1; nativeDefinition?: JsonValue }
  | {
    kind: 'budgetYear'
    agreementId: string
    fiscalYearId: string
    budgetVersionId: string
    startsOn: string
    endsOn: string
    currency: string
    lines: Array<{
      id: string
      budgetLineItemId: string
      categoryId: string
      category: LocalizedTitle | null
      subsection: LocalizedTitle | null
      allocatedAmount: string
      alreadyClaimed: string
    }>
    alreadyClaimed: string
  }
)

export interface GcsPortalAgencyContextPageRequestV1 {
  limit?: number
  cursor?: string
}

export interface GcsPortalAgencyContextPageV1 {
  agencyId: string
  sourceRevision: number
  records: GcsPortalAgencyRecordV1[]
  /** Start over if a continuation cannot read the same revision. */
  nextCursor: string | null
  /** Compare membership only after reading every page, beginning without a cursor. */
  retirement: 'absence-after-complete-scan'
  /** Admin accepts one complete batch. A host page is never a batch. */
  admin: { kind: 'single-batch'; contextCount: number }
    | { kind: 'unsupported'; reason: 'context-limit' | 'body-limit' | 'unsupported-context' }
}

export interface GcsPortalAgencyContextOptionsV1 {
  visibleNativeApplicationStatusIds?: readonly string[]
}

export interface GcsProjectPortalAgencyContextV1 {
  /** Reads the complete Admin-compatible subset as one replacement batch, or fails if it cannot be sent safely. */
  (db: unknown, agencyId: string, page?: undefined, options?: GcsPortalAgencyContextOptionsV1): Promise<GcsPortalAdminAgencySnapshotV1>
  /** Reads a page of the full host view. Partial and stale scans cannot authorize retirement. */
  (db: unknown, agencyId: string, page: GcsPortalAgencyContextPageRequestV1, options?: GcsPortalAgencyContextOptionsV1): Promise<GcsPortalAgencyContextPageV1>
}
