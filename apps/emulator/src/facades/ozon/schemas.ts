// JSON-схемы запросов по выжимкам docs/api-refs/ozon/posting-fbs-*.md (имена, типы, обязательность, enum).

const str = { type: 'string' } as const;
const bool = { type: 'boolean' } as const;
const strArray = (maxItems?: number) => ({ type: 'array', items: str, ...(maxItems ? { maxItems } : {}) }) as const;

export const unfulfilledListBody = {
  type: 'object',
  properties: {
    cursor: str,
    filter: {
      type: 'object',
      properties: {
        cutoff_from: str,
        cutoff_to: str,
        delivering_date_from: str,
        delivering_date_to: str,
        delivery_method_ids: strArray(1000),
        last_changed_status_date: { type: 'object', properties: { from: str, to: str } },
        provider_ids: strArray(1000),
        statuses: strArray(),
        warehouse_ids: strArray(1000),
      },
    },
    limit: { type: 'integer', minimum: 1, maximum: 100 },
    // Допущение стенда 4: в снимке enum ASC/DESC, а в примере запроса — "asc".
    sort_dir: { type: 'string', enum: ['ASC', 'DESC', 'asc', 'desc'] },
    translit: bool,
    with: {
      type: 'object',
      properties: { analytics_data: bool, barcodes: bool, financial_data: bool, legal_info: bool },
    },
  },
} as const;

export const postingGetBody = {
  type: 'object',
  required: ['posting_number'],
  properties: {
    posting_number: str,
    with: {
      type: 'object',
      properties: {
        analytics_data: bool,
        barcodes: bool,
        financial_data: bool,
        legal_info: bool,
        product_exemplars: bool,
        related_postings: bool,
        translit: bool,
      },
    },
  },
} as const;

export const shipBody = {
  type: 'object',
  required: ['posting_number', 'packages'],
  properties: {
    posting_number: str,
    packages: {
      type: 'array',
      items: {
        type: 'object',
        required: ['products'],
        properties: {
          products: {
            type: 'array',
            items: {
              type: 'object',
              required: ['product_id', 'quantity'],
              properties: { product_id: { type: 'integer' }, quantity: { type: 'integer' } },
            },
          },
        },
      },
    },
    with: { type: 'object', properties: { additional_data: bool } },
  },
} as const;

export const labelCreateBody = {
  type: 'object',
  required: ['posting_numbers'],
  properties: { posting_numbers: { type: 'array', items: str, minItems: 1, maxItems: 1000 } },
} as const;

export const labelGetBody = {
  type: 'object',
  required: ['task_id'],
  properties: { task_id: { type: 'integer' } },
} as const;
