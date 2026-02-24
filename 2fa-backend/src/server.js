require("dotenv").config();
console.log("Environment variables loaded:", process.env);

console.log("TWILIO_ACCOUNT_SID:", process.env.TWILIO_ACCOUNT_SID);

const express = require("express");
const cors = require("cors");
const authRoutes = require("./routes/auth");

const app = express();

app.use(cors());
app.use(express.json());

app.get("/", (req, res) => {
  res.send("OK");
});

app.use("/api/auth", authRoutes);

const PORT = process.env.PORT || 5001;

app.listen(PORT, () => {
  console.log(`✅ Server running on http://localhost:${PORT}`);
});