import { PGlite } from "@electric-sql/pglite";
import { PGLiteSocketServer } from "@electric-sql/pglite-socket";
const db = await PGlite.create();
await new PGLiteSocketServer({
  db,
  host: "127.0.0.1",
  port: 5545,
  maxConnections: 10,
}).start();
