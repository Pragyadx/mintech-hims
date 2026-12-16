const dns = require("dns");
dns.setServers(["8.8.8.8", "8.8.4.4"]);
const express = require("express");
const mongoose = require("mongoose");
const patientRoutes = require("./routes/patientRoutes");
const opdRoutes = require("./routes/opdRoutes");
const billingRoutes = require("./routes/billingRoutes");
const labRoutes = require("./routes/labRoutes");
const ipdRoutes = require("./routes/ipdRoutes");
const pharmacyRoutes = require("./routes/pharmacyRoutes");
const abdmRoutes = require("./routes/abdmRoutes");
const authRoutes = require("./routes/authRoutes");
const cookieParser = require("cookie-parser");
const app = express();

app.use(express.json());
app.use(cookieParser());
// Middlewares
const path = require("path");
app.use(express.static(path.join(__dirname, "public")));

//Routes
app.use("/api/patients", patientRoutes);
app.use("/api/opd", opdRoutes);
app.use("/api/billing", billingRoutes);
app.use("/api/lab", labRoutes);
app.use("/api/ipd", ipdRoutes);
app.use("/api/pharmacy", pharmacyRoutes);
app.use("/api/abdm", abdmRoutes);
app.use("/api/auth", authRoutes);
app.use('/api/investigations', require('./routes/investigationRoutes'));
app.use('/api/daycare', require('./routes/dayCareRoutes'));
app.use('/api/birth-reg', require('./routes/birthRegRoutes'));
const PORT = 5000;

// Connect to MongoDB Atlas
const mongoURI = process.env.MONGO_URI || "mongodb+srv://mintech_user2026:director_hain_daddy@cluster0.00gf3n8.mongodb.net/?retryWrites=true&w=majority";

mongoose
  .connect(mongoURI)
  .then(() => {
    console.log("Connected to MongoDB Atlas successfully!");
        User.findOne({ email: "pharma@arvion.com" }).then((u) => {
      if (!u) {
        User.create({
          email: "pharma@arvion.com",
          password: "pharma236",
          role: "pharmacy",
          department: "pharmacy",
          hospitalId: "arvion_central",
          phone: ""
        }).catch((e) => console.error("Pharmacy seed err:", e.message));
      }
    }).catch((e) => console.error("Pharmacy lookup err:", e.message));

  })
  .catch((err) => {
    console.error("MongoDB connection error:", err);
  });
app.listen(PORT, () => {
  console.log(`Server is running on port ${PORT}`);
});