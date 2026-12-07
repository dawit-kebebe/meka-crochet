import type { CollectionConfig } from 'payload'
import { createSlugField } from './slugField'

export const Categories: CollectionConfig = {
  slug: 'categories',
  admin: {
    useAsTitle: 'name',
  },
  access: {
    read: () => true,
  },
  fields: [
    {
      name: 'name',
      type: 'text',
      required: true,
    },
    createSlugField('name', true),
    {
      name: 'description',
      type: 'textarea',
    },
  ],
}
