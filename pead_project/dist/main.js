import { generateResponse } from "./openai/generate.js";
async function main() {
    const query = "When was the Post Earnings Announcement Drift (PEAD) first introduced and by whom?";
    console.log("User Query:", query);
    const response = await generateResponse(query, []);
    console.log("Generated Response:", response);
}
main().catch((error) => {
    console.error("Error in main execution:", error);
});
//# sourceMappingURL=main.js.map