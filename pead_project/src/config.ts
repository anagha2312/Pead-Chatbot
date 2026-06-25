import dotenv from "dotenv";
import path from "path";
dotenv.config();

export const OPENAI_API_KEY = process.env.OPENAI_API_KEY!;
export const PINECONE_API_KEY = process.env.PINECONE_API_KEY!;
export const INDEX_NAME = "pead-small";
export const RAW_DOCS_PATH = "./data/raw";
export const PROCESSED_TEXT_PATH = "./data/processed";
export const VECTOR_INDEX_PATH = "./vector_index";
export const DATA_DIR = "./local_store";
export const CHUNK_IDS_PATH = path.join(DATA_DIR, "chunk_ids.json");
export const DOC_MAP_PATH = path.join(DATA_DIR, "doc_to_chunks.json");
export const batch_size = 16;
export const CHUNK_SIZE = 1024;
export const dimension = 1536; // Dimension for OpenAI embeddings
export const CHUNK_OVERLAP = 50;
export const TOP_K = 10;
export const TOP_K_CHAT = 3;
export const DOC_CATALOG_PATH = "./data/document_catalog.json";

export type MetaData = {
    title: string;
    authors: string[];
    summary: string;
    paper_index: number;
    text: string;
    link: string;
    filename: string;
}

export interface ChunkData {
    id: string;
    text: string;
    title: string;
    authors: string[];
    summary: string;
    paper_index: number;
}

export type EmbeddedChunk = {
    id: string;
    embedding: number[];
    metadata: MetaData;
};

export interface Source{
    name: string;
    tag: string;
    excerpt: string;
    sourcelink?: string;
    chapter_name: string;
}

export type RetrievedDocument = {
    id: string;
    score: number;
    metadata: MetaData;
};


export const DOCUMENT_CATALOG : MetaData[] = [
    {
        title: "50 Years in PEAD Research",
        text: "",
        link:"https://papers.ssrn.com/sol3/papers.cfm?abstract_id=3281679",
        authors: ["Marek Sojka"], 
        paper_index: 1,
        summary: "The provided text offers a comprehensive academic overview of the Post Earnings Announcement Drift (PEAD), a well-documented stock market anomaly where stock prices continue to move in the direction of an unexpected earnings surprise for a period after the announcement. The sources trace the research back to its origins in the 1960s, documenting evidence that this price drift allows investors to earn abnormal returns and contradicts the efficient market hypothesis. A significant portion of the literature explores various explanations for PEAD, including the role of investor behavior, such as delayed reaction by retail investors and institutional trading patterns, as well as the impact of market frictions like transaction costs and firm size. Furthermore, the analysis investigates how PEAD interacts with other financial anomalies, such as accruals and price momentum, and examines the effect of other information, like revenue surprise and management discussion tone, on the magnitude of the drift. Ultimately, the collected research confirms the persistence and significance of PEAD in both US and international markets, though its magnitude may be affected by trading costs and investor sophistication.", 
        filename: "50 Years in PEAD Research.pdf"
    },
    {
        title: "A New Measure of Earnings surprises and Post-Earnings-Announcement Drift",
        authors: ["Zhipeng Yan", "Yan Zhao"], 
        text: "",
        link:"https://peeps.unet.brandeis.edu/~heidifox/ese.pdf",
        paper_index: 2,
        summary: "The provided text is an excerpt from a financial research paper that introduces the Earnings Surprise Elasticity (ESE) as a new measure for analyzing the Post-Earnings-Announcement Drift (PEAD) stock market anomaly. The authors define ESE as the absolute value of earnings announcement abnormal returns (EARs) scaled by the percentage of earnings surprises, arguing that this measure captures both earnings news and other non-earnings information and market reactions, unlike the commonly used Standardized Unexpected Earnings (SUE). Key findings include that firms in the highest ESE quintile have significantly smaller PEAD compared to those in the lowest quintile, and that a profitable trading strategy can be built around low ESE firms where surprises and EARs align. The paper also documents that earnings surprises and market reactions move in opposite directions for about 36% of observations, suggesting the impact of other news.", 
        filename: "A New Measure of Earnings surprises and Post-Earnings-Announcement Drift.pdf"
    },
    {
        title: "Earnings Announcements are Full of Surprises",
        authors: ["Michael W. Brandt", "Runeet Kishore", "Pedro Santa-Clara", "Mohan Venkatachalam"],
        text: "", 
        link:"https://papers.ssrn.com/sol3/papers.cfm?abstract_id=909563",
        paper_index: 3,
        summary: "The academic paper studies the post-earnings announcement drift anomaly, where stock prices unexpectedly continue to trend up or down after an earnings release, challenging market efficiency. The authors introduce a new metric, the Earnings Announcement Return (EAR), which measures the stock price reaction around the announcement date, encompassing all released information, not just the earnings number. This is compared to the traditional measure, Standardized Unexpected Earnings (SUE), which focuses only on the earnings surprise. The findings indicate that the EAR strategy generates higher abnormal returns than the SUE strategy over longer periods, and crucially, the two strategies appear independent of each other. Ultimately, a joint trading strategy exploiting both EAR and SUE signals yields significantly greater abnormal returns, suggesting the market under-reacts to both earnings and non-earnings information disclosed during announcements.", 
        filename: "Earnings Announcements are Full of Surprises.pdf"
    },
    {
        title: "PEAD.txt:Post-Earnings-Announcement Drift Using Text",
        authors: ["Vitaly Meursault", "Pierre Jinghong Liang", "Bryan R. Routledge", "Madeline Marco Scanlon"], 
        text: "",
        link:"https://www.philadelphiafed.org/-/media/frbp/assets/working-papers/2021/wp21-07.pdf",
        paper_index: 4,
        summary: 'The provided text is an excerpt from a research working paper, "PEAD.txt: Post-Earnings-Announcement Drift Using Text," authored by academics associated with the Federal Reserve Bank of Philadelphia and Carnegie Mellon University, among others. The study introduces SUE.txt (standardized unexpected earnings call text), a novel, text-based measure of earnings announcement surprises derived from earnings call transcripts using a machine learning model. The paper documents that the resulting Post-Earnings-Announcement Drift (PEAD.txt), which does not rely on reported earnings values, is significantly larger and more robust than the classic, numbers-based PEAD anomaly. The authors also present analytic tools, such as paragraph-level SUE.txt, to examine the types of textual information driving this drift, finding that while financial metrics are prevalent, discussions of rare events like operational interruptions are highly impactful.', 
        filename: "PEAD.txt_ Post-Earnings-Announcement Drift Using Text.pdf"
    },
    {
        title: "Post earnings announcement drift: earnings surprise measuring, the medium effect of investor attention and investing",
        authors: ["Qiujun Lan", "Yuxuan Xie", "Xianhua Mi", "Chunyu Zhang"],
        paper_index: 5,
        text: "",
        link:"https://papers.ssrn.com/sol3/papers.cfm?abstract_id=4589824",
        summary: "This academic paper investigates the financial market anomaly known as the post-earnings-announcement drift (PEAD), a decades-old puzzle where stock prices continue to move in the direction of an earnings surprise long after the initial announcement. The authors introduce a novel and straightforward metric for measuring earnings surprise, termed ORJ, which is based on the overnight returns of a stock following an earnings release. A key contribution of the research is demonstrating that investor attention acts as a mediating factor, significantly strengthening the degree of PEAD, particularly with positive earnings surprises, and they develop a tractable and profitable investing strategy using ORJ that yielded substantial excess returns in the Chinese stock market. Overall, the findings underline the importance of monitoring overnight returns for unexpected information, clarify a mechanism by which earnings surprises drive PEAD, and confirm the potential for high profitability related to this anomaly in emerging markets.", 
        filename: "Post earnings announcement drift: earnings surprise measuring,the medium effect of investor attention and investing strategy.pdf"
    },
    {
        title: "Post-Earnings Announcement Drift and Ownership Structure in the Modern Japanese Stock Market",
        authors: ["Junko Jinushi"], 
        paper_index: 6,
        text: "",
        link:"https://www.rieb.kobe-u.ac.jp/tjar/article/vol13/pdf/13.01.Jinushi.pdf",
        summary: "This academic study investigates the phenomenon of Post-Earnings Announcement Drift (PEAD) in the modern Japanese stock market, a market inefficiency where stock prices gradually incorporate earnings news over multiple days. Drawing on rational inattention models, the research explores whether the development of technologies designed to reduce investor information processing costs has diminished this anomaly over time, specifically using data from 2002 to 2020. Key findings indicate that PEAD has generally decreased, but this trend is significantly less pronounced in firms with low foreign investor ownership or high individual investor ownership, suggesting that less sophisticated investors continue to incur higher processing costs. The study supports the view that changes in investor trading styles, influenced by technological advancements, are accelerating the speed of price response to earnings announcements, thus mitigating PEAD.", 
        filename: "Post-Earnings Announcement Drift and Ownership Structure.pdf"
    }
]