/* Local web server for development. */
import express from "express";
import { fileURLToPath } from "node:url";

const PORT = 3000;
const HOST = "0.0.0.0";
const app = express();

app.use(express.static(fileURLToPath(new URL(".", import.meta.url))));
app.listen(PORT, HOST, () => console.log(`Server running at http://localhost:${PORT}`));
