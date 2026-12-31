import { int, sqliteTable, text } from "drizzle-orm/sqlite-core";
import { randomUUIDv7 } from "node:crypto";

export const resultsTable = sqliteTable("results", {
    // id: text().primaryKey().$default(() => randomUUIDv7()),
    filePath: text().primaryKey().notNull(),
    hash: text().notNull(),
    evidence: text(),
    category: text(),
    file_type: text(),
    extension: text(),
    confidence: int().notNull(),
    alternative: text(),
    summary: text(),
    importance: text()
});




export const failTable = sqliteTable("failed", {
    filePath: text().primaryKey().notNull(),
    code: text()
});