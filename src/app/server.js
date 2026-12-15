import cors from "cors";
import express from "express";
import { readFile } from "fs/promises";
import path, { dirname } from "path";
import { fileURLToPath } from "url";
import { useErrorScanner } from "../shared/useErrorscanner.js";
import { hourAlmostOver } from "../shared/utils.js";
import { getFilePath, saveResults } from "./manageResultsHistory.js";
import { sendToSlack } from "./useSlackChannel.js";

const app = express();
const PORT = 3000;

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const servers = ["espoo", "stara", "tls", "jateasemat"];
const results = {};

const Scanner = useErrorScanner(
  servers,
  results,
  false,
  async (string) => await readFile(string, "utf-8"),
);

const defaultObject = {
  servers: ["no results", "for this date"],
  totalErrorCount: "ERR 404",
  currentTime: new Date(2024, 0, 1, 0, 0, 0, 0),
  relevantErrorsObject: {},
  relevantLogsObject: {},
  connectionSuccess: true,
};

app.use(express.json({ limit: "50mb" }));
app.use(cors());

app.post("/get_catalina", (req, res) => {
  try {
    const server = req.body.server;
    const filePath = path.join(
      __dirname,
      "..",
      `./html/catalina.out_${server}`,
    );
    res.sendFile(filePath);
    console.log("Sent catalina.out for server", server, "to website");
  } catch (err) {
    console.log(err);
    res.status(500).send("Failed to send catalina for server ", req.body);
  }
});

app.post("/saveResults", (req, res) => {
  try {
    saveResults(req.body);
    res.send("Results saved");
  } catch (err) {
    console.log(err);
    res.status(500).send("Failed to save results");
  }
});

app.post("/selectResults", async (req, res) => {
  const { Day, Month, Hour } = req.body.params;
  console.log(
    `User selecting results from ${Day}.${Month}. at ${Hour}:00-${
      parseInt(Hour) + 1
    }:00...`,
  );
  const path = getFilePath(Day, Month, Hour);
  if (path == "No results found" || path.includes(undefined)) {
    res.send(defaultObject);
    console.log("Results not found, sending default object to front end");
  } else {
    res.sendFile(path);
    console.log("Results sent to front end");
  }
});

app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
  startErrorscanner();
});

async function startErrorscanner() {
  try {
    await Scanner.scanData(); // resolves when all servers are done
    await sendToSlack(servers, results);
    if (hourAlmostOver()) await saveResults(results);
  } catch (err) {
    console.error("Scan cycle failed", err);
  } finally {
    setTimeout(startErrorscanner, 5 * 60 * 1000); // always reschedule the next scan to 5 min, even if fails
  }
}
