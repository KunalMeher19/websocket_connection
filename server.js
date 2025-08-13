require('dotenv').config();
const app = require('./src/app');
const generateResponse = require('./src/services/ai.service')
const { createServer } = require("http");
const { Server } = require("socket.io");

const httpServer = createServer(app);
const io = new Server(httpServer, {
  cors: {
    origin: "http://localhost:5173"
  }
});

// this is a short term memory(STM)
// this is implemented by using a array to store all the user and the ai resposnes and sending them to the ai.
// to store short term memory we do like this 
//  [{
// role: "user"/"model",
// part: [{text: the text the user or the ai had sent, is stored in here}]
//  }]
const chatHistory = [];

io.on("connection", (socket) => {
  console.log("A user connected");

  socket.on("disconnect", () => {
    console.log("A user disconnected");
  })

  socket.on("ai-message", async (data) => {
    console.log(data);
    chatHistory.push({
      role: "user",
      parts: [{ text: data }],
    })

    const response = await generateResponse(chatHistory);
    console.log(response);
    
    chatHistory.push({
      role: "model",
      parts: [{ text: response }],
    })

    socket.emit("ai-message-response", response);
  })
});

httpServer.listen(3000, () => {
  console.log("Server is running on port 3000");
})