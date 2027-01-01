import 'dotenv/config';
import { drizzle } from 'drizzle-orm/libsql';
import { eq } from "drizzle-orm/sql/expressions";
import crypto from "node:crypto";
import fs from 'node:fs/promises';
import path from 'node:path';
import { argv } from 'node:process';
import OpenAI from 'openai';
import { failTable, resultsTable } from './db/schema';
import { Glob, glob } from "glob";


const db = drizzle(process.env.DB_FILE_NAME!);

const API_BASE = "http://localhost:8080/v1"
const SEARCH_DIR = argv[argv.length - 1] || "./input";
const SETUP_PROMPT = await fs.readFile('./src/sorterprompt.md', { encoding: 'utf8' });

const client = new OpenAI({
    baseURL: API_BASE,

    apiKey: process.env['OPENAI_API_KEY'], // This is the default and can be omitted
});

async function analyzeDir(dir: string) {
    console.log(`Scanning: ${dir}`)
    const stats = await fs.stat(dir);
    // stats.
    console.log(stats.isDirectory());

    if (!stats.isDirectory()) {
        return;
    }

    // const enteries = await fs.readdir(dir, { recursive: true, withFileTypes: true });
    const enteries = new Glob(`${dir}/**.{txt,js,css,html,ts,pdf}`, { withFileTypes: true })

    // console.log(enteries.);
    for (const entry of enteries) {
        let filePath = path.join(entry.parentPath, entry.name)
        let prefix = filePath.substring(dir.length);
        if (entry.isFile()) {
            try {
                let [fileAlreadyIndexed] = await db.select().from(resultsTable).where(eq(resultsTable.filePath, filePath));

                if (fileAlreadyIndexed) {
                    console.log(`[${prefix}]`, "Already indexed")
                    continue;
                }
                console.log(`[${prefix}]`, "Beginning Hash")

                const fileData = await fs.readFile(filePath);
                const hasher = crypto.createHash('sha256');
                hasher.update(fileData);
                let hash = hasher.digest("hex");
                let fileHex = fileData.toString('hex', 0, 30000);
                let fileText = fileData.toString('utf-8', 0, 30000).replace(/[^\x00-\x7F]/g, ".");
                console.log(`[${prefix}]`, `Hash: ${hash}`);
                let [hasHashAlready] = await db.select().from(resultsTable).where(eq(resultsTable.hash, hash))
                if (hasHashAlready) {
                    console.log(`[${prefix}]`, "duplicate file found, matches other file already hashed")
                    await db.insert(resultsTable).values([{ filePath, hash, confidence: 90 }]).onConflictDoNothing({ target: resultsTable.filePath });
                    continue;
                }
                console.log(`[${prefix}]`, "Classifying")

                const response = await client.responses.create({
                    instructions: SETUP_PROMPT,
                    input: `FILENAME: ${entry}
                HEX: ${fileHex}
                OFFSET: 0
                SIZE: ${fileData.byteLength}
                TEXT: ${fileText}
                `,
                    max_output_tokens: -1,
                    temperature: 0.7
                });
                try {
                    let data = JSON.parse(response.output_text);
                    console.log(`[${prefix}]`, data);
                    await db.insert(resultsTable).values([{ ...data, filePath, hash }]);
                } catch (e) {
                    console.error(`[${prefix}]`, e);
                    console.error(`[${prefix}]`, response.output_text, "\n");
                    await db.insert(failTable).values([{ filePath, code: e.code ?? null }]).onConflictDoUpdate({ target: failTable.filePath, set: { code: e.code ?? null } });;
                }
            } catch (e) {
                console.error(`[${prefix}]`, e);
                await db.insert(failTable).values([{ filePath, code: e.code ?? null }]).onConflictDoUpdate({ target: failTable.filePath, set: { code: e.code ?? null } });
            }
        } else {
            console.log(`[${prefix}]`, "Not a file, skipping")
            if (!entry.isDirectory()) {
                await db.insert(failTable).values([{ filePath, code: "Not a file: " + entry.getType() }]).onConflictDoNothing();
            }

        }
    }
}

await analyzeDir(SEARCH_DIR);