import dotenv from "dotenv";
import mongoose from "mongoose";
import { connectDB } from "../config/db.js";
import Food from "../models/Food.js";
import { foodsData } from "./foodsData.js";

dotenv.config();

async function runSeed() {
  try {
    await connectDB();

    const ops = foodsData.map((food) => ({
      updateOne: {
        filter: { slug: food.slug },
        update: { $set: food },
        upsert: true,
      },
    }));

    const result = await Food.bulkWrite(ops);
    console.log(
      `Seeded ${foodsData.length} foods (inserted: ${result.upsertedCount}, updated: ${result.modifiedCount})`
    );
  } catch (err) {
    console.error("Seed failed:", err.message);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
}

runSeed();