const express = require("express");
const path = require("node:path");
const { MongoClient } = require("mongodb");

const app = express();
const uri = "mongodb://localhost:27017/";
const client = new MongoClient(uri);

app.use(express.json());

// Serve static files from frontend folder
app.use(express.static(path.join(__dirname, "../frontend")));


// API route
app.post("/api/search", async (req, res) => {
  const { query } = req.body;
  try {
    await client.connect();
    const db = client.db("chatBot");
    const collection = db.collection("routes");
    const result = await collection.findOne({ key: query });
    if (result) {
      res.json({ value: result.value });
    } else {
      res.json({ value: "No match found in database. Please enter without spaces like mainblock only!" });
    }
  } catch (err) {
    res.status(500).json({ error: err.message });
  } finally {
    await client.close();
  }
});

app.listen(3000, () => console.log("✅ Server running at http://localhost:3000/index.html"));