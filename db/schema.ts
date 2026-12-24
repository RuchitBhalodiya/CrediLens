import {sqliteTable,text,integer} from "drizzle-orm/sqlite-core"
export const revisions=sqliteTable("revisions",{id:text("id").primaryKey(),data:text("data").notNull(),stamp:integer("stamp").notNull()})
