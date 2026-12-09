const express = require("express");
const cors = require("cors");
const { createAuthController } = require("./controllers/auth.controller");
const { createResourceController } = require("./controllers/resource.controller");
const { createAchievementController } = require("./controllers/achievement.controller");
const { requireAuth } = require("./middleware/auth");
const { createAuthRouter } = require("./routes/auth.routes");
const { createTasksRouter } = require("./routes/tasks.routes");
const { createStudentsRouter } = require("./routes/students.routes");
const { createAchievementRouter } = require("./routes/achievements.routes");
const { createJsonStore } = require("./lib/json-store");

function createApp(options = {}) {
  const config = {
    adminEmail: options.adminEmail ?? process.env.ADMIN_EMAIL,
    adminPassword: options.adminPassword ?? process.env.ADMIN_PASSWORD,
    jwtSecret: options.jwtSecret ?? process.env.JWT_SECRET,
    dataFile: options.dataFile ?? process.env.DATA_FILE ?? "./data/records.json",
  };
  const app = express();
  const storePromise = createJsonStore(config.dataFile);
  const authController = createAuthController(config);

  app.disable("x-powered-by");
  app.use(express.json({ limit: "1mb" }));
  app.use(cors());
  app.get("/api/health", (_req, res) => res.json({ status: "ok" }));
  app.use("/api/auth", createAuthRouter(authController));

  const auth = requireAuth(config.jwtSecret);
  const achievementRoutes = ["/api/achievements", "/api/students/:studentId/achievements"];
  achievementRoutes.forEach((routePath) => {
    app.use(routePath, auth, async (req, res, next) => {
      try {
        const store = await storePromise;
        return createAchievementRouter(createAchievementController(store))(req, res, next);
      } catch (error) {
        return next(error);
      }
    });
  });
  app.use("/api/tasks", auth, async (req, res, next) => {
    try {
      const store = await storePromise;
      return createTasksRouter(createResourceController("tasks", store))(req, res, next);
    } catch (error) {
      return next(error);
    }
  });
  app.use("/api/students", auth, async (req, res, next) => {
    try {
      const store = await storePromise;
      return createStudentsRouter(createResourceController("students", store))(req, res, next);
    } catch (error) {
      return next(error);
    }
  });

  app.use((_req, res) => res.status(404).json({ error: "Endpoint tidak ditemukan." }));
  app.use((error, _req, res, _next) => {
    if (error instanceof SyntaxError && error.status === 400 && "body" in error) {
      return res.status(400).json({ error: "Format JSON tidak valid." });
    }
    console.error(error);
    return res.status(500).json({ error: "Terjadi kesalahan pada server." });
  });
  return app;
}

module.exports = { createApp };

// tambah komentar
