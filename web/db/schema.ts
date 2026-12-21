import {integer,sqliteTable,text} from 'drizzle-orm/sqlite-core'
export const players=sqliteTable('players',{
  id:text('id').primaryKey(),
  data:text('data').notNull(),
  version:integer('version').notNull()
})
export const races=sqliteTable('races',{
  code:text('code').primaryKey(),
  data:text('data').notNull(),
  version:integer('version').notNull(),
  updated:integer('updated').notNull()
})
