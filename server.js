const express = require("express");
const cors = require("cors");
const morgan = require("morgan");
const fs = require("fs");
const path = require("path");

const app = express();
app.use(morgan("dev"));
app.use(cors());
app.use(express.json());

const PORT = 5001;
const DATA_FILE = path.join(__dirname, "bookings.json");

console.log("Starting server...");
console.log("Data file path:", DATA_FILE);

// Helper function to read bookings from file
const readBookings = () => {
  if (!fs.existsSync(DATA_FILE)) {
    console.log("Data file does not exist, returning empty array");
    return [];
  }
  try {
    const data = fs.readFileSync(DATA_FILE, "utf8");
    if (!data || data.trim() === "") return [];
    return JSON.parse(data);
  } catch (error) {
    console.error("CRITICAL ERROR reading bookings file:", error.message);
    return [];
  }
};

// Helper function to write bookings to file
const writeBookings = (bookings) => {
  try {
    console.log(`Writing ${bookings.length} bookings to file...`);
    fs.writeFileSync(DATA_FILE, JSON.stringify(bookings, null, 2), "utf8");
    console.log("File write successful");
    return true;
  } catch (error) {
    console.error("CRITICAL ERROR writing bookings file:", error.message);
    return false;
  }
};

// Health check
app.get("/health", (req, res) => {
  res.json({ status: "ok", fileExists: fs.existsSync(DATA_FILE) });
});

// Get all bookings
app.get("/bookings", (req, res) => {
  const bookings = readBookings();
  res.json(bookings);
});

// Add booking
app.post("/bookings", (req, res) => {
  console.log("POST /bookings received with body:", req.body);
  
  if (!req.body || Object.keys(req.body).length === 0) {
    console.warn("Warning: Received empty request body");
    return res.status(400).json({ error: "Request body is empty" });
  }

  try {
    const bookings = readBookings();
    const newBooking = {
      id: bookings.length > 0 ? bookings[bookings.length - 1].id + 1 : 1,
      ...req.body,
      timestamp: new Date().toISOString()
    };

    bookings.push(newBooking);
    const success = writeBookings(bookings);
    
    if (success) {
      console.log("Success: Booking saved with ID:", newBooking.id);
      res.status(201).json(newBooking);
    } else {
      res.status(500).json({ error: "Failed to write to data file" });
    }
  } catch (error) {
    console.error("Internal server error in POST /bookings:", error);
    res.status(500).json({ error: "Internal Server Error" });
  }
});

// Error handler
app.use((err, req, res, next) => {
  console.error("Global Error Handler:", err);
  res.status(500).json({ error: "Internal Server Error" });
});

app.listen(PORT, "0.0.0.0", () => {
  console.log(`Server is LIVE at http://127.0.0.1:${PORT}`);
});
