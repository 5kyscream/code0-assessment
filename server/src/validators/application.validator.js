const { z } = require('zod');
const { APPLICATION_STATUSES } = require('../models/Application');

const safeHttpUrl = z
  .string()
  .trim()
  .max(500, 'Job link cannot exceed 500 characters')
  .refine(
    (val) => {
      if (!val) return true;
      try {
        const parsed = new URL(val);
        return parsed.protocol === 'http:' || parsed.protocol === 'https:';
      } catch {
        return false;
      }
    },
    { message: 'Job link must be a valid http:// or https:// URL' }
  );

const optionalDate = z
  .union([z.string(), z.date()])
  .optional()
  .transform((val) => {
    if (val === undefined || val === '') return undefined;
    const date = val instanceof Date ? val : new Date(val);
    return date;
  })
  .refine((val) => val === undefined || !Number.isNaN(val.getTime()), {
    message: 'Applied date must be a valid date',
  });

const baseApplicationFields = {
  company: z
    .string({ required_error: 'Company name is required' })
    .trim()
    .min(1, 'Company name is required')
    .max(120, 'Company name cannot exceed 120 characters'),
  role: z
    .string({ required_error: 'Job role is required' })
    .trim()
    .min(1, 'Job role is required')
    .max(120, 'Job role cannot exceed 120 characters'),
  status: z.enum(APPLICATION_STATUSES, {
    errorMap: () => ({
      message: `Status must be one of: ${APPLICATION_STATUSES.join(', ')}`,
    }),
  }),
  appliedDate: optionalDate,
  jobLink: safeHttpUrl.optional().default(''),
  notes: z
    .string()
    .trim()
    .max(2000, 'Notes cannot exceed 2000 characters')
    .optional()
    .default(''),
};

const createApplicationSchema = z.object({
  ...baseApplicationFields,
  status: baseApplicationFields.status.optional().default('Applied'),
});

const updateApplicationSchema = z
  .object({
    company: baseApplicationFields.company.optional(),
    role: baseApplicationFields.role.optional(),
    status: baseApplicationFields.status.optional(),
    appliedDate: optionalDate,
    jobLink: safeHttpUrl.optional(),
    notes: z
      .string()
      .trim()
      .max(2000, 'Notes cannot exceed 2000 characters')
      .optional(),
  })
  .refine(
    (data) => Object.values(data).some((val) => val !== undefined),
    { message: 'Provide at least one field to update' }
  );

const listApplicationsQuerySchema = z.object({
  status: z
    .enum(['All', ...APPLICATION_STATUSES])
    .optional()
    .default('All'),
  search: z.string().trim().max(100, 'Search query too long').optional().default(''),
  sort: z.enum(['newest', 'oldest', 'company']).optional().default('newest'),
});

module.exports = {
  createApplicationSchema,
  updateApplicationSchema,
  listApplicationsQuerySchema,
};
