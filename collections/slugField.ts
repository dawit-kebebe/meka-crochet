import { slugField } from 'payload'
import type { RowField } from 'payload'

const slugify = (value: unknown): string | undefined => {
  if (typeof value !== 'string') return undefined

  const slug = value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9_-]+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')

  return slug || undefined
}

export const createSlugField = (useAsSlug: string, disableUnique = false): RowField =>
  slugField({
    useAsSlug,
    disableUnique,
    slugify: ({ valueToSlugify }) => slugify(valueToSlugify),
    overrides: (field) => {
      const slug = field.fields.find((candidate) => 'name' in candidate && candidate.name === 'slug')

      if (slug?.type === 'text') {
        slug.validate = (value: string | null | undefined) =>
          typeof value === 'string' && /^[a-z0-9_-]+$/.test(value)
            ? true
            : 'Use lowercase letters, numbers, hyphens, and underscores only.'
      }

      return field
    },
  })
