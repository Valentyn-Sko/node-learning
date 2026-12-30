
export const todoSchema = {
  type: 'object',
  properties: {
    id: { type: 'integer', minimum: 1 },
    title: { type: 'string' },
    done: { type: 'boolean' },
    createdAt: { type: 'string' },
  },
  required: ['id', 'title', 'done', 'createdAt'],
  additionalProperties: false,
} as const;

export const todoListSchema = {
  type: 'object',
  properties: {
    items: {
      type: 'array',
      items: todoSchema,
    },
  },
  required: ['items'],
  additionalProperties: false,
} as const;

export const todoIdParamsSchema = {
  type: 'object',
  properties: {
    id: {
      type: 'integer',
      minimum: 1,
    },
  },
  required: ['id'],
  additionalProperties: false,
} as const;

export const todoQuerySchema = {
  type: 'object',
  properties: {
    done: { type: 'boolean' },
    limit: {
      type: 'integer',
      minimum: 1,
      maximum: 200,
      default: 50,
    },
    offset: {
      type: 'integer',
      minimum: 0,
      default: 0,
    },
  },
  additionalProperties: false,
} as const;

export const createTodoBodySchema = {
  type: 'object',
  properties: {
    title: {
      type: 'string',
      minLength: 1,
      maxLength: 200,
    },
  },
  required: ['title'],
  additionalProperties: false,
} as const;

export const patchTodoBodySchema = {
  type: 'object',
  properties: {
    title: {
      type: 'string',
      minLength: 1,
      maxLength: 200,
    },
    done: {
      type: 'boolean',
    },
  },
  minProperties: 1,
  additionalProperties: false,
} as const;
