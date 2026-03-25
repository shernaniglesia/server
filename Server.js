const express = require('express');
const cors = require('cors');

const authRoutes = require("./src/routes/authRoutes");
const userRoutes = require("./src/routes/userRoutes");
const roomRoutes = require("./src/routes/roomRoutes");
const scheduleRoutes = require("./src/routes/scheduleRoutes");
const semRoutes = require("./src/routes/semRoutes");
const subjectRoutes = require("./src/routes/subjectRoutes");
const yearSectionRoutes = require("./src/routes/yearSectionRoutes");

const app = express();
app.use(cors());
app.use(express.json());

app.get('/', (req, res) => {
    res.send('Hello from your backend!');
});

app.use("/auth", authRoutes); 
app.use("/users", userRoutes);
app.use("/rooms", roomRoutes);
app.use("/schedules", scheduleRoutes);
app.use("/sem", semRoutes);
app.use("/subjects", subjectRoutes);
app.use("/year-sections", yearSectionRoutes);

app.listen(5000, () => console.log("Server running..."));