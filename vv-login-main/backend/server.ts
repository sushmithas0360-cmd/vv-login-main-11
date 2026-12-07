import cors from "cors";
import express from "express";
import mongoose from "mongoose";
import authRoutes from "./routes/auth";

const app = express();
const PORT = Number(process.env.PORT) || 3000;
const allowedOrigins = (process.env.CORS_ORIGIN ?? "")
  .split(",")
  .map((origin) => origin.trim())
  .filter(Boolean);

app.use(express.json());
app.use(cors({ origin: allowedOrigins.length > 0 ? allowedOrigins : false }));
app.use("/api", authRoutes);

const mongoUri = process.env.MONGODB_URI;

if (!mongoUri) {
  console.error("MONGODB_URI is missing. Configure it in the project .env file or environment.");
  process.exit(1);
}

try {
  await mongoose.connect(mongoUri);
  console.log("Connected to MongoDB");
  app.listen(PORT, () => {
    console.log(`VV Login API is running at http://rajani.duckdns.org:${PORT}`);
  });
} catch (err) {
  const message = err instanceof Error ? err.message : String(err);
  console.error("Could not connect to MongoDB:", message);
  process.exit(1);
}
