// OpenAPI 3 description of the API, served as interactive docs at /api/docs.

const SLOTS = ['morning', 'after_breakfast', 'after_lunch', 'after_dinner'];
const bearer = [{ bearerAuth: [] }];
const json = (schema) => ({ 'application/json': { schema } });
const ref = (name) => ({ $ref: `#/components/schemas/${name}` });
const error = (description) => ({ description, content: json(ref('Error')) });
const errors = {
  400: error('Validation failed'),
  401: error('Missing or invalid token'),
};

export default {
  openapi: '3.0.3',
  info: {
    title: 'Sweety - Blood Glucose Tracker API',
    version: '1.0.0',
    description:
      'Record up to 4 blood glucose readings a day and get daily, month-to-date and previous-month reports. ' +
      'Send your local date in the `X-Client-Date` header (YYYY-MM-DD) so "today" is correct in your timezone. ' +
      'Target ranges are guidance only, not medical advice.',
  },
  servers: [{ url: '/api' }],
  tags: [{ name: 'Auth' }, { name: 'Readings' }, { name: 'Reports' }],
  components: {
    securitySchemes: { bearerAuth: { type: 'http', scheme: 'bearer', bearerFormat: 'JWT' } },
    parameters: {
      ClientDate: {
        name: 'X-Client-Date', in: 'header', required: false,
        description: "The user's local date (YYYY-MM-DD). Defaults to the server date.",
        schema: { type: 'string', format: 'date' },
      },
    },
    schemas: {
      Error: { type: 'object', properties: { message: { type: 'string' } } },
      User: {
        type: 'object',
        properties: { id: { type: 'integer' }, name: { type: 'string' }, email: { type: 'string' } },
      },
      AuthResult: { type: 'object', properties: { user: ref('User'), token: { type: 'string' } } },
      Reading: {
        type: 'object',
        properties: {
          id: { type: 'integer' },
          date: { type: 'string', format: 'date', example: '2026-10-15' },
          slot: { type: 'string', enum: SLOTS },
          value: { type: 'integer', minimum: 40, maximum: 600, description: 'mg/dl' },
          status: { type: 'string', enum: ['low', 'in_range', 'high'] },
        },
      },
      ReadingInput: {
        type: 'object',
        required: ['date', 'slot', 'value'],
        properties: {
          date: { type: 'string', format: 'date', description: 'Not in the future' },
          slot: { type: 'string', enum: SLOTS },
          value: { type: 'integer', minimum: 40, maximum: 600 },
        },
      },
      Report: {
        type: 'object',
        properties: {
          type: { type: 'string', enum: ['daily', 'month-to-date', 'monthly'] },
          from: { type: 'string', format: 'date' },
          to: { type: 'string', format: 'date' },
          count: { type: 'integer' },
          highest: { type: 'integer', nullable: true },
          lowest: { type: 'integer', nullable: true },
          average: { type: 'number', nullable: true },
          inRangePercent: { type: 'integer', nullable: true, description: 'Share of readings inside the target range' },
          estimatedA1c: { type: 'number', nullable: true, description: 'Month reports only; an estimate from the average' },
          readings: { type: 'array', items: ref('Reading'), description: 'Daily report only' },
          trend: {
            type: 'array',
            description: 'Month reports only: one object per day with a value per slot',
            items: { type: 'object', properties: { date: { type: 'string', format: 'date' } }, additionalProperties: { type: 'integer' } },
          },
        },
      },
    },
  },
  paths: {
    '/auth/register': {
      post: {
        tags: ['Auth'], summary: 'Create an account (password: 8+ characters)',
        requestBody: {
          required: true,
          content: json({
            type: 'object', required: ['name', 'email', 'password'],
            properties: { name: { type: 'string' }, email: { type: 'string' }, password: { type: 'string', minLength: 8 } },
          }),
        },
        responses: { 201: { description: 'Created', content: json(ref('AuthResult')) }, 400: errors[400], 409: error('Email already used'), 429: error('Too many attempts') },
      },
    },
    '/auth/login': {
      post: {
        tags: ['Auth'], summary: 'Log in',
        requestBody: {
          required: true,
          content: json({ type: 'object', required: ['email', 'password'], properties: { email: { type: 'string' }, password: { type: 'string' } } }),
        },
        responses: { 200: { description: 'OK', content: json(ref('AuthResult')) }, 400: errors[400], 401: error('Invalid email or password'), 429: error('Too many attempts') },
      },
    },
    '/auth/me': {
      get: { tags: ['Auth'], summary: 'Current user', security: bearer, responses: { 200: { description: 'OK', content: json({ type: 'object', properties: { user: ref('User') } }) }, 401: errors[401] } },
    },
    '/readings': {
      get: {
        tags: ['Readings'], summary: 'List your readings, newest first', security: bearer,
        parameters: [
          { name: 'page', in: 'query', schema: { type: 'integer', default: 1 } },
          { name: 'limit', in: 'query', schema: { type: 'integer', default: 20, maximum: 100 } },
        ],
        responses: {
          200: {
            description: 'OK',
            content: json({
              type: 'object',
              properties: {
                readings: { type: 'array', items: ref('Reading') },
                pagination: { type: 'object', properties: { page: { type: 'integer' }, limit: { type: 'integer' }, total: { type: 'integer' }, totalPages: { type: 'integer' } } },
              },
            }),
          },
          401: errors[401],
        },
      },
      post: {
        tags: ['Readings'], summary: 'Add a reading (one per slot per day, max 4 a day)', security: bearer,
        parameters: [{ $ref: '#/components/parameters/ClientDate' }],
        requestBody: { required: true, content: json(ref('ReadingInput')) },
        responses: { 201: { description: 'Created', content: json({ type: 'object', properties: { reading: ref('Reading') } }) }, 400: errors[400], 401: errors[401], 409: error('Slot already used or 4 readings already on that day') },
      },
    },
    '/readings/{id}': {
      parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'integer' } }, { $ref: '#/components/parameters/ClientDate' }],
      put: {
        tags: ['Readings'], summary: 'Edit a reading (omitted fields keep their value)', security: bearer,
        requestBody: { required: true, content: json({
            type: 'object',
            properties: { date: { type: 'string', format: 'date' }, slot: { type: 'string', enum: SLOTS }, value: { type: 'integer' } },
            example: { value: 130 },
          }) },
        responses: { 200: { description: 'OK', content: json({ type: 'object', properties: { reading: ref('Reading') } }) }, 400: errors[400], 401: errors[401], 404: error('Not found'), 409: error('Conflict') },
      },
      delete: { tags: ['Readings'], summary: 'Delete a reading', security: bearer, responses: { 204: { description: 'Deleted' }, 401: errors[401], 404: error('Not found') } },
    },
    '/reports/{type}': {
      get: {
        tags: ['Reports'], summary: 'Daily, month-to-date or previous-month report', security: bearer,
        parameters: [
          { name: 'type', in: 'path', required: true, schema: { type: 'string', enum: ['daily', 'month-to-date', 'monthly'] } },
          { name: 'date', in: 'query', description: 'Selected date; defaults to your today', schema: { type: 'string', format: 'date' } },
          { $ref: '#/components/parameters/ClientDate' },
        ],
        responses: { 200: { description: 'OK', content: json({ type: 'object', properties: { report: ref('Report') } }) }, 400: errors[400], 401: errors[401], 404: error('Unknown report type') },
      },
    },
    '/health': {
      get: { summary: 'Liveness and database check', responses: { 200: { description: 'OK' }, 503: { description: 'Database unavailable' } } },
    },
  },
};
