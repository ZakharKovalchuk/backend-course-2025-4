import http from "http";
import fs from "fs/promises";
import { Command } from "commander";
import { XMLBuilder } from "fast-xml-parser";

const program = new Command();
program
  .requiredOption("-i, --input <path>", "JSON файл")
  .requiredOption("-h, --host <host>", "Адреса сервера")
  .requiredOption("-p, --port <port>", "Порт сервера");

program.parse(process.argv);
const { input: inputPath, host, port } = program.opts();

async function readJsonFile(filePath) {
  const data = await fs.readFile(filePath, "utf-8");
  return data
    .split("\n")
    .filter(line => line.trim())
    .map(line => JSON.parse(line));
}

const server = http.createServer(async (req, res) => {
  try {
    const url = new URL(req.url, `http://${host}:${port}`);
    const cylinders = url.searchParams.get("cylinders");
    const maxMpg = url.searchParams.get("max_mpg");

    const jsonData = await readJsonFile(inputPath);

    const filtered = jsonData.filter(car =>
    (!maxMpg || car.mpg <= parseFloat(maxMpg)));
  


/*
    const filtered = jsonData.filter(car =>
      (!cylinders || car.cyl == cylinders) &&
      (!maxMpg || car.mpg <= parseFloat(maxMpg))
    );
*/
    const result = {
      cars: {
        car: filtered.map(car => ({
          model: car.model,
          ...(cylinders === "true" && { cyl: car.cyl }),
          ...(maxMpg && { mpg: car.mpg })
        }))
      }
    };

    const xmlContent = new XMLBuilder({ format: true }).build(result);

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

