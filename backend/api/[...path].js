import app from "../index.js";
import Connection from "../db/conn.js";

const handler = async (req, res) => {
  try {
    if (!process.env.JWT_SECRET_KEY || process.env.JWT_SECRET_KEY.length < 32) {
      throw new Error("A JWT_SECRET_KEY of at least 32 characters must be configured");
    }
    await Connection();
    app(req, res);
  } catch (error) {
    console.error("Serverless API request failed:", error.message);
    if (!res.headersSent) {
      res.status(503).json({ success: false, message: "API is temporarily unavailable" });
    }
  }
};

export default handler;
