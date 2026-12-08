import fs from "node:fs";
import path from "node:path";
import { JSONFileSyncPreset } from "lowdb/node";

import { getDbPath } from "~/util/paths";
import type Sound from "./models/Sound";

interface Schema {
  entrances: Record<string, string>;
  exits: Record<string, string>;
  ignoreList: string[];
  sounds: Sound[];
}

const defaultData: Schema = {
  entrances: {},
  exits: {},
  ignoreList: [],
  sounds: [],
};

const dbPath = getDbPath();
const dbDir = path.dirname(dbPath);
if (dbDir !== ".") {
  fs.mkdirSync(dbDir, { recursive: true });
}

const db = JSONFileSyncPreset<Schema>(dbPath, defaultData);

export default db;
