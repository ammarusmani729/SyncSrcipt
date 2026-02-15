require("dotenv").config();
const express = require("express");
const cors = require("cors");
const { generalLimiter, authLimiter } = require("./middleware/rateLimit.middleware");
const app = express();

// Middleware
app.use(cors());
app.use(express.json());

// Apply general rate limiting
app.use(generalLimiter);

// Serve uploaded files
app.use("/uploads", express.static("uploads"));

// Routes
const userRoutes = require("./routes/user.routes");
const authRoutes = require("./routes/auth.routes");
const vaultRoutes = require("./routes/vault.routes");
const paperRoutes = require("./routes/paper.routes");
const annotationRoutes = require("./routes/annotation.routes");

app.use("/api/users", userRoutes);
app.use("/api/auth", authLimiter, authRoutes); // Stricter rate limiting for auth
app.use("/api/vaults", vaultRoutes);
app.use("/api/vaults", paperRoutes);
app.use("/api/vaults", annotationRoutes);

// Start server
const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});

