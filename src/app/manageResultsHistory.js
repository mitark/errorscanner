import fs from "fs";
import path, { dirname } from "path";
import { fileURLToPath } from "url";

// get __dirname manually, because ES6 module does not contain __dirname for some reason
const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
const resultsDir = path.join(__dirname, "/results");

export function saveResults(results) {
  const now = new Date();
  const Day = now.getDate();
  const Month = now.getMonth() + 1;
  const Hour = now.getHours();

  const dataToString = JSON.stringify(results);

  const filePath = path.join(
    resultsDir,
    `results_${Month}_${Day}_${Hour}.json`,
  );

  fs.writeFile(filePath, dataToString, (err) => {
    if (err) {
      console.log(err);
      return;
    } else {
      console.log(`Saved results from ${Day}.${Month}. at ${Hour}:00`);
      return;
    }
  });
}

export function getFilePath(Day, Month, Hour) {
  try {
    const files = fs.readdirSync(resultsDir);
    for (const file of files) {
      if (file.includes(`results_${Month}_${Day}_${Hour}.json`)) {
        const filePath = path.join(resultsDir, file);
        return filePath;
      }
    }
  } catch (err) {
    console.log(err);
    return "No results found";
  }

  console.log(`Results results_${Month}_${Day}_${Hour}.json not found`);
  return "No results found";
}
