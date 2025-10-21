// main.js
import http from "http";
import fs from "fs/promises";
import { Command } from "commander";
import { XMLBuilder } from "fast-xml-parser";

import path from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const inputPath = path.join(__dirname, input);


const program = new Command();

program
  .requiredOption("-i, --input <path>", "шлях до файлу JSON")
  .requiredOption("-h, --host <host>", "адреса сервера")
  .requiredOption("-p, --port <port>", "порт сервера");

program.parse(process.argv);
const options = program.opts();

const { input, host, port } = options;

// --- Перевіряємо, чи файл існує ---
async function readJsonFile(path) {
  try {
    const data = await fs.readFile(path, "utf-8");
    return JSON.parse(data);
  } catch {
    console.error("Cannot find input file");
    process.exit(1);
  }
}/

// --- Створюємо сервер ---
const server = http.createServer(async (req, res) => {
  try {
    const url = new URL(req.url, `http://${host}:${port}`);
    const cylinders = url.searchParams.get("cylinders");
    const maxMpg = url.searchParams.get("max_mpg");

    const jsonData = await readJsonFile(inputPath);

    // --- Обробка даних ---
    let filtered = jsonData;

    if (maxMpg) {
      filtered = filtered.filter((car) => car.mpg < parseFloat(maxMpg));
    }

    // Формуємо об’єкти для XML
    const result = {
      cars: filtered.map((car) => {
        const obj = { model: car.model };
        if (cylinders) obj.cyl = car.cyl;
        if (maxMpg) obj.mpg = car.mpg;
        return obj;
      }),
    };

    // --- Формуємо XML ---
    const builder = new XMLBuilder({ format: true });
    const xmlContent = builder.build(result);

    res.writeHead(200, { "Content-Type": "application/xml" });
    res.end(xmlContent);
  } catch (err) {
    res.writeHead(500, { "Content-Type": "text/plain" });
    res.end("Server error: " + err.message);
  }
});

server.listen(port, host, () => {
  console.log(`Server running at http://${host}:${port}/`);
});

