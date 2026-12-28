import express from "express";
import cors from "cors";
import helmet from "helmet";
import { rateLimit } from "express-rate-limit";
import env from "./config.js";
import authRoutes from "./routes/auth.js";
import blogRoutes from "./routes/blogs.js";
import ratingRoutes from "./routes/ratings.js";

const app = express();
// Docker puts one nginx hop in front of the API. Direct Node runs trust no proxy.
if (env.TRUST_NGINX) app.set("trust proxy", 1);
const port = env.PORT;

app.use(helmet({
  // The API returns JSON. Nginx sets the separate policy for the React app.
  contentSecurityPolicy: {
    useDefaults: false,
    directives: { defaultSrc: ["'none'"], frameAncestors: ["'none'"], baseUri: ["'none'"] },
  },
  xFrameOptions: { action: "deny" },
  // Enable HSTS at the HTTPS entry point when TLS is deployed.
  strictTransportSecurity: false,
}));

app.use(
  (req, res, next) => {
    res.vary("Origin");
    const origin = req.get("Origin");
    if (origin !== undefined && origin !== env.CORS_ORIGIN) {
      return res.status(403).json({ message: "Origin not allowed" });
    }
    next();
  },
  cors({
    origin: [env.CORS_ORIGIN],
    credentials: true,
    exposedHeaders: ["X-Total-Count"], // so cross-origin JS can read the total
  })
);
// Counters are per process. Multiple replicas need a shared store for a fleet-wide cap.
const apiLimit = rateLimit({
  windowMs: 60_000,
  limit: 100,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  message: { message: "Too many API requests. Please try again later." },
});

const authLimit = rateLimit({
  windowMs: 15 * 60_000,
  limit: 5,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  message: { message: "Too many login or registration attempts. Please try again later." },
});

app.use("/api", apiLimit);
app.post(["/api/auth/login", "/api/auth/register"], authLimit);
app.use(express.json({ limit: "1mb" }));

app.get("/", (req, res) => {
  res.json({ message: "Blogify API is running" });
});

app.get("/health", (req, res) => {
  res.status(200).json({ status: "ok" });
});

app.use("/api/auth", authRoutes);
app.use("/api/blogs", blogRoutes);
app.use("/api/ratings", ratingRoutes);

app.use((req, res) => {
  res.status(404).json({ message: "Route not found" });
});

// Last-resort error handler (must have 4 arguments so Express treats it as one).
// Always answers with JSON and never leaks stack traces to the client.
app.use((err, req, res, next) => {
  if (err.type === "entity.parse.failed") {
    return res.status(400).json({ message: "Request body is not valid JSON" });
  }
  if (err.type === "entity.too.large") {
    return res.status(413).json({ message: "Request body is too large" });
  }
  console.error("Unhandled error:", err);
  return res.status(500).json({ message: "Internal server error" });
});

app.listen(port, () => {
  console.log(`Blogify API running on port ${port}`);
});
