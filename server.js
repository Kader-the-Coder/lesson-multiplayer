// server.js
const colyseus = require("colyseus");
const { WebSocketTransport } = require("@colyseus/ws-transport");
const http = require("http");
const express = require("express");

// Express setup
const app = express();
const server = http.createServer(app);

// Colyseus server setup using WebSocketTransport
const gameServer = new colyseus.Server({
    transport: new WebSocketTransport({
        server,           // underlying HTTP server
        pingInterval: 10000,
        pingMaxRetries: 3,
        // verifyClient: (info, cb) => cb(true) // optional: allow/reject clients
    })
});

// Serve static files for the client
app.use(express.static("public"));

// Room state
class LessonState {
    constructor() {
        this.question = "";
        this.answers = {};
    }
}

// Lesson Room
class LessonRoom extends colyseus.Room {
    onCreate(options) {
        // @ts-ignore: safe to ignore in JS
        this.setState(new LessonState());

        // Handle setting a new question
        this.onMessage("setQuestion", (client, message) => {
            this.state.question = message;
            this.broadcast("newQuestion", message);
        });

        // Handle student answers
        this.onMessage("answer", (client, answer) => {
            this.state.answers[client.sessionId] = answer;
            this.broadcast("updateAnswers", this.state.answers);
        });
    }
}

// Register the room
gameServer.define("lesson", LessonRoom);

// Start the server
const PORT = process.env.PORT || 2567;
gameServer.listen(PORT);
console.log(`Server running on port ${PORT}`);
