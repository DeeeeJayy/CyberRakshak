/**
 * User profile validation schemas (Zod v4).
 */

import * as z from 'zod'

// Keep in sync with prisma/schema.prisma enums
export const IndianStateValues = [
  'ANDHRA_PRADESH',
  'ARUNACHAL_PRADESH',
  'ASSAM',
  'BIHAR',
  'CHHATTISGARH',
  'GOA',
  'GUJARAT',
  'HARYANA',
  'HIMACHAL_PRADESH',
  'JHARKHAND',
  'KARNATAKA',
  'KERALA',
  'MADHYA_PRADESH',
  'MAHARASHTRA',
  'MANIPUR',
  'MEGHALAYA',
  'MIZORAM',
  'NAGALAND',
  'ODISHA',
  'PUNJAB',
  'RAJASTHAN',
  'SIKKIM',
  'TAMIL_NADU',
  'TELANGANA',
  'TRIPURA',
  'UTTAR_PRADESH',
  'UTTARAKHAND',
  'WEST_BENGAL',
  'ANDAMAN_NICOBAR',
  'CHANDIGARH',
  'DADRA_NAGAR_HAVELI_DAMAN_DIU',
  'DELHI',
  'JAMMU_KASHMIR',
  'LADAKH',
  'LAKSHADWEEP',
  'PUDUCHERRY',
] as const

export const AgeBandValues = [
  'UNDER_18',
  'AGE_18_24',
  'AGE_25_34',
  'AGE_35_44',
  'AGE_45_54',
  'AGE_55_64',
  'AGE_65_PLUS',
] as const

export const UserTypeValues = [
  'STUDENT',
  'PARENT',
  'SENIOR',
  'PROFESSIONAL',
  'BUSINESS_OWNER',
  'OTHER',
] as const

export const updateProfileSchema = z
  .object({
    /** Supported interface language */
    preferredLanguage: z.enum(['en', 'hi']).optional(),

    /** Indian state/UT — coarse location, never precise */
    state: z.enum(IndianStateValues).optional(),

    ageBand: z.enum(AgeBandValues).optional(),

    userType: z.enum(UserTypeValues).optional(),

    /** Bio — allows Unicode/Devanagari text */
    bio: z
      .string()
      .max(500, 'Bio must be at most 500 characters')
      .transform((v) => v.trim())
      .optional(),
  })
  .strip()

export type UpdateProfileInput = z.infer<typeof updateProfileSchema>
