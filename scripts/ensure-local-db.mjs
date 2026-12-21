import { mkdir, open } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const projectRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const databasePath = resolve(projectRoot, 'prisma', 'dev.db');

await mkdir(dirname(databasePath), { recursive: true });
const databaseFile = await open(databasePath, 'a');
await databaseFile.close();
