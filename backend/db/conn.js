import mongoose from "mongoose";

let connectionPromise;

const Connection = async () => {
    if (mongoose.connection.readyState === 1) {
        return;
    }
    if (!process.env.DB_URL) {
        throw new Error("DB_URL must be configured");
    }
    if (!connectionPromise) {
        connectionPromise = mongoose.connect(process.env.DB_URL)
            .then(() => {
                console.log("Database connected successfully");
            })
            .catch((error) => {
                connectionPromise = undefined;
                console.error("Error while connecting to database:", error.message);
                throw error;
            });
    }
    await connectionPromise;
}

export default Connection;