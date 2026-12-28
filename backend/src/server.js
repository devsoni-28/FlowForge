const express = require("express");
const app = express();

const PORT = 5000;

//middleware
app.use(express.json());

//Health check
app.get('/health',(req,res) => {
    res.status(200).json({
        success:true,
        message: "FlowForge Backend is running successfully!",
        status: "Healthy"
    });
});

//start server
app.listen(PORT, () => {
    console.log(`FlowForge server running on http://localhost:${PORT}`)
});