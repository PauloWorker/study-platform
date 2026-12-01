import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { resolve, sep, extname } from "node:path";
const root = resolve("dist");
const types = {
	".html": "text/html; charset=utf-8",
	".js": "text/javascript",
	".css": "text/css",
};
createServer(async (request, response) => {
	try {
		const pathname = decodeURIComponent(
			new URL(request.url, "http://localhost").pathname,
		);
		const file = resolve(
			root,
			`.${pathname === "/" ? "/index.html" : pathname}`,
		);
		if (!file.startsWith(root + sep)) throw new Error("Caminho inválido");
		const body = await readFile(file);
		response.writeHead(200, {
			"Content-Type": types[extname(file)] || "application/octet-stream",
		});
		response.end(body);
	} catch {
		response.writeHead(404).end();
	}
}).listen(4173, "127.0.0.1");
