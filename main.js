// main.js
import http from "http";
import fs from "fs/promises";
import { Command } from "commander";
import { XMLBuilder } from "fast-xml-parser";
import path from "path";
import { fileURLToPath } from "url";

// --- Шлях до файлу відносно скрипта ---
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// --- Параметри командного рядка ---
const program = new Command();
program
  .requiredOption("-i, --input <path>", "шлях до файлу JSON")
  .requiredOption("-h, --host <host>", "адреса сервера")
  .requiredOption("-p, --port <port>", "порт сервера");

program.parse(process.argv);
const options = program.opts();

const { input, host, port } = options;
const inputPath = path.join(__dirname, input); // Виправлений шлях

// --- Функція для читання JSON (кожен рядок як окремий об’єкт) ---
async function readJsonFile(filePath) {
  try {
    const data = await fs.readFile(filePath, "utf-8");

    // Розбиваємо файл на рядки
    const lines = data.split("\n").filter(line => line.trim() !== "");

    // Парсимо кожен рядок як JSON
    const jsonArray = lines.map(line => JSON.parse(line));

    return jsonArray;
  } catch (err) {
    console.error(`Cannot read or parse input file: ${err.message}`);
    process.exit(1);
  }
}

// --- Створюємо сервер ---
const server = http.createServer(async (req, res) => {
  try {
    const url = new URL(req.url, `http://${host}:${port}`);
    const cylinders = url.searchParams.get("cylinders");
    const maxMpg = url.searchParams.get("max_mpg");

    const jsonData = await readJsonFile(inputPath);

    // --- Фільтруємо дані ---
    let filtered = jsonData;

    if (cylinders) {
      filtered = filtered.filter((car) => car.cyl == parseInt(cylinders));
    }

    if (maxMpg) {
      filtered = filtered.filter((car) => car.mpg <= parseFloat(maxMpg));
    }

    // --- Формуємо XML з єдиним кореневим елементом ---
    const result = {
      cars: {
        car: filtered.map((car) => {
          const obj = { model: car.model };
          if (cylinders) obj.cyl = car.cyl;
          if (maxMpg) obj.mpg = car.mpg;
          return obj;
        })
      }
    };

    const builder = new XMLBuilder({ format: true });
    const xmlContent = builder.build(result);

    res.writeHead(200, { "Content-Type": "application/xml" });
    res.end(xmlContent);
  } catch (err) {
    res.writeHead(500, { "Content-Type": "text/plain" });
    res.end("Server error: " + err.message);
  }
});

// --- Запуск сервера ---
server.listen(port, host, () => {
  console.log(`Server running at http://${host}:${port}/`);
});

 

