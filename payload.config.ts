import { mongooseAdapter } from '@payloadcms/db-mongodb'
// import { payloadCloudPlugin } from '@payloadcms/payload-cloud'
// import { cloudinaryStorage } from 'payload-cloudinary'
import { lexicalEditor } from '@payloadcms/richtext-lexical'
import path from 'path'
import { buildConfig } from 'payload'
import sharp from 'sharp'
import { fileURLToPath } from 'url'

import { Products } from './collections/Products'
import { Categories } from './collections/Categories'
import { Ads } from './collections/Ads'
import { TelegramUsers } from './collections/TelegramUsers'
import { Orders } from './collections/Orders'
import { Media } from './collections/Media'
import { Reviews } from './collections/Reviews'
import { revalidatePath } from 'next/cache'
import { cloudinaryStorage } from 'payload-cloudinary'


const filename = fileURLToPath(import.meta.url)
const dirname = path.dirname(filename)

const databaseURI = process.env.DATABASE_URI

if (!databaseURI) {
	throw new Error('DATABASE_URI is required to connect Payload to MongoDB Atlas.')
}

const mongoURL = new URL(databaseURI)

if (mongoURL.protocol !== 'mongodb:' && mongoURL.protocol !== 'mongodb+srv:') {
	throw new Error('DATABASE_URI must use the mongodb:// or mongodb+srv:// protocol.')
}

const isPlaceholderValue = (value: string) =>
	/<[^>]+>|your_|example|placeholder|replace_me|changeme/i.test(value)

if (process.env.MONGO_USER) mongoURL.username = process.env.MONGO_USER
if (process.env.MONGO_PASS) mongoURL.password = process.env.MONGO_PASS
if (!mongoURL.pathname || mongoURL.pathname === '/') mongoURL.pathname = '/meka-crochet'

if (
	isPlaceholderValue(decodeURIComponent(mongoURL.username)) ||
	isPlaceholderValue(decodeURIComponent(mongoURL.password))
) {
	throw new Error(
		'DATABASE_URI contains placeholder credentials. Set real MongoDB credentials in DATABASE_URI or via MONGO_USER and MONGO_PASS.',
	)
}

const rawCloudinaryUrl =
	process.env.CLOUDINARY_URL || process.env.CLAUDINARY_URL
const cloudinaryUrl = rawCloudinaryUrl?.replace(/^(?:CLOUDINARY_URL|CLAUDINARY_URL)=/i, '')
const cloudinaryUrlMatch = cloudinaryUrl?.match(
	/^cloudinary:\/\/([^:]+):([^@]+)@([^/?#]+)(?:[/?#]|$)/,
)

const cloudinaryConfig = {
	cloud_name:
		process.env.CLOUDINARY_CLOUD_NAME ||
		process.env.CLAUDINARY_CLOUD_NAME ||
		cloudinaryUrlMatch?.[3] ||
		'',
	api_key:
		process.env.CLOUDINARY_API_KEY ||
		process.env.CLAUDINARY_API_KEY ||
		cloudinaryUrlMatch?.[1] ||
		'',
	api_secret:
		process.env.CLOUDINARY_API_SECRET ||
		process.env.CLAUDINARY_API_SECRET ||
		cloudinaryUrlMatch?.[2] ||
		'',
}

const hasPlaceholder = (value: string) => !value || isPlaceholderValue(value)

if (Object.values(cloudinaryConfig).some(hasPlaceholder)) {
	throw new Error(
		'Cloudinary storage requires a real cloud name, API key, and API secret. Set CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, and CLOUDINARY_API_SECRET, or provide a valid CLOUDINARY_URL.',
	)
}

export default buildConfig({
	admin: {
		importMap: {
			baseDir: path.resolve(dirname),
		},
		meta: {
			icons: [
				{
					rel: 'icon',
					type: 'image/x-icon',
					url: './app/favicon.ico',
				},
			],
		},
	},
	onInit: async (payload) => {
		Object.values(payload.collections).forEach((collection) => {
			const originalAfterChange = collection.config.hooks?.afterChange || []

			collection.config.hooks = {
				...collection.config.hooks,
				afterChange: [
					...originalAfterChange,
					async () => {
						try {
							revalidatePath('/', 'layout');
						} catch (error) { console.error('Error revalidating path:', error); }
					}
				]
			}
		})
	},
	collections: [Products, Categories, Ads, TelegramUsers, Orders, Media, Reviews],
	globals: [],
	editor: lexicalEditor(),
	secret: process.env.PAYLOAD_SECRET || 'meka_crochet_payload_secret_key_2026',
	typescript: {
		outputFile: path.resolve(dirname, 'payload-types.ts'),
	},
	db: mongooseAdapter({
		url: mongoURL.toString(),
	}),
	sharp,
	plugins: [
		cloudinaryStorage({
			config: cloudinaryConfig,
			collections: {
				media: {
					disablePayloadAccessControl: true,
				},
			},
			folder: 'payload-media',
			publicID: {
				enabled: true,
				useFilename: true,
				uniqueFilename: true,
			},
		}),
	],
})
