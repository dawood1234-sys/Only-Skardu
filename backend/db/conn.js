import mongoose from "mongoose";

const Connection = async () => {
    try {
        await mongoose.connect(process.env.DB_URL );
        console.log("Database connected successfully");
    } catch (error) {
        console.error("Error while connecting to database:", error.message);
        throw error;
    }
}

export default Connection;