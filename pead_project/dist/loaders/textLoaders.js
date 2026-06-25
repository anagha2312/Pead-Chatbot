import fs from "fs";
export async function loadText(path) {
    return fs.readFileSync(path, "utf8");
}
//# sourceMappingURL=textLoaders.js.map