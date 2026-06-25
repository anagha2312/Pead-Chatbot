import fs from "fs";
import { DATA_DIR, CHUNK_IDS_PATH, DOC_MAP_PATH } from "../config.js";
export function ensureStore() {
    if (!fs.existsSync(DATA_DIR))
        fs.mkdirSync(DATA_DIR);
    if (!fs.existsSync(CHUNK_IDS_PATH))
        fs.writeFileSync(CHUNK_IDS_PATH, "[]");
    if (!fs.existsSync(DOC_MAP_PATH))
        fs.writeFileSync(DOC_MAP_PATH, "{}");
}
export function loadJSON(file) {
    return JSON.parse(fs.readFileSync(file, "utf-8"));
}
export function saveJSON(file, data) {
    fs.writeFileSync(file, JSON.stringify(data, null, 2));
}
//# sourceMappingURL=chunk_mapping.js.map