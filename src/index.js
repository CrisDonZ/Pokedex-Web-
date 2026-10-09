import app from "./app.js";
import { connectDB } from "./db.js";
import { PORT } from "./config.js";

await connectDB();

const server = app.listen(PORT, '0.0.0.0', () => {
    const { address, port } = server.address();
    console.log(`Server running at http://${address}:${port}`);
});
