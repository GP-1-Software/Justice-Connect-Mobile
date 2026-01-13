// Ensure environment variables are loaded before anything else
import "./config/env.js";

import cors from "cors";
import express from "express";
import os from "os";

import authRouter from "./routes/authRoutes.js";
import courtClerkRouter from "./routes/courtClerkRoutes.js";
import documentAnalysisRouter from "./routes/documentAnalysisRoute.js";
import justiceChatRoute from "./routes/justiceChatRoute.js";
import messageRouter from "./routes/messageRouter.js";
import newsRouter from "./routes/newsRoutes.js";
import notificationRouter from "./routes/notificationRouter.js";
import systemChatRouter from "./routes/systemChatRouter.js";
// import legislationRouter from "./routes/legislationRoute.js";
import { startNotificationScheduler } from "./services/notificationScheduler.js";


const app = express();
const PORT = process.env.PORT || 5000;


app.use(cors());
app.use(express.json());

// Route for JusticeAI
app.use("/api/justice-chat", justiceChatRoute);

// Route for SystemAI (Admin Chat)
app.use("/api/system-ai", systemChatRouter);

// Route for Messages
app.use("/api/messages", messageRouter);

// Route for Notifications
app.use("/api/notifications", notificationRouter);

// Route for Auth
app.use("/api/auth", authRouter);

// Route for Court Clerk
app.use("/api/court-clerk", courtClerkRouter);

// Route for Document Analysis (PDF upload)
app.use("/api/document-analysis", documentAnalysisRouter);

// Route for News
app.use("/api/news", newsRouter);

// // Route for Legislation
// app.use("/api/law", legislationRouter);

// // Route for News
// app.use("/api/news", newsRouter);

app.get("/", (req, res) => {
    res.send("Justice-Connect Backend is running ✅");
});

// Function to get local IP address
function getLocalIpAddress() {
    const interfaces = os.networkInterfaces();
    for (const name of Object.keys(interfaces)) {
        for (const iface of interfaces[name]) {
            // Skip internal (localhost) and non-IPv4 addresses
            if (iface.family === 'IPv4' && !iface.internal) {
                return iface.address;
            }
        }
    }
    return 'localhost';
}

app.listen(PORT, '0.0.0.0', () => {
    const localIp = getLocalIpAddress();
    console.log(`\n🚀 Justice-Connect Backend is running!`);
    console.log(`📡 Local:    http://localhost:${PORT}`);
    console.log(`📱 Network:  http://${localIp}:${PORT}`);
    console.log(`\n💡 Use the Network URL in your mobile app\n`);

    // Start notification scheduler
    startNotificationScheduler();
});


// app.listen(PORT, () => {
//     console.log(`Backend running on http://localhost:${PORT}`);
//     // Start notification scheduler
//     startNotificationScheduler();
// });
