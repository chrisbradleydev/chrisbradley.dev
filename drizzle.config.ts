import type {Config} from 'drizzle-kit'
import {env} from './env'
import {tablePrefix} from './server/db/schema'

const connectionString = env.DATABASE_URL_UNPOOLED

if (!connectionString) {
  throw new Error(
    'drizzle-kit: DATABASE_URL_UNPOOLED is not set. Set it to a direct (non-pooled) connection string.',
  )
}

export default {
  schema: './server/db/schema.ts',
  dialect: 'postgresql',
  dbCredentials: {
    url: connectionString,
  },
  // Print all statements
  verbose: true,
  // Always ask for confirmation
  strict: true,
  tablesFilter: [`${tablePrefix}*`],
} satisfies Config
