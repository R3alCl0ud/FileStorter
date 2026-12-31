import { int, sqliteTable, text } from "drizzle-orm/sqlite-core";
import { randomUUIDv7 } from "node:crypto";

export const resultsTable = sqliteTable("results", {
    id: text().primaryKey().$default(() => randomUUIDv7()),
    hash: text().notNull(),
    filePath: text(),
    evidence: text(),
    category: text(),
    file_type: text(),
    extension: text(),
    confidence: int().notNull(),
    alternative: text()
});