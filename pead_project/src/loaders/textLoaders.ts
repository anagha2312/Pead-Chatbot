import fs from "fs";

export async function loadText(path: string): Promise<string> {
  return fs.readFileSync(path, "utf8");
}