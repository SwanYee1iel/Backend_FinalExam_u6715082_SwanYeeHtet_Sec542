import { MongoClient } from "mongodb";

const options = {};
let globalClientPromise;

export function getClientPromise() {
  const uri = process.env.MONGODB_URI;
  if (!uri) {
    throw new Error("Please add your Mongo URI to .env.local or set MONGODB_URI env variable");
  }

  const seedUsers = async (c) => {
    try {
      const db = c.db("library");
      const usersCol = db.collection("users");
      const count = await usersCol.countDocuments();
      if (count === 0) {
        const bcrypt = await import("bcrypt");
        await usersCol.insertMany([
          { email: "admin@test.com", password: await bcrypt.hash("admin123", 10), role: "ADMIN", status: "ACTIVE" },
          { email: "user@test.com", password: await bcrypt.hash("user123", 10), role: "USER", status: "ACTIVE" }
        ]);
        console.log("Seeded test users (ADMIN and USER).");
      }
    } catch (err) {
      console.log("Failed to seed users", err);
    }
    return c;
  };

  if (process.env.NODE_ENV === "development") {
    if (!globalClientPromise) {
      const client = new MongoClient(uri, options);
      globalClientPromise = client.connect().then(seedUsers);
    }
    return globalClientPromise;
  } else {
    const client = new MongoClient(uri, options);
    return client.connect().then(seedUsers);
  }
}