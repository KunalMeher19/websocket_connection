import React, { useState, useRef, useEffect } from "react";
import { io } from "socket.io-client";
import { Prism as SyntaxHighlighter } from "react-syntax-highlighter";
import { oneDark } from "react-syntax-highlighter/dist/esm/styles/prism";
import "./App.css";

export default function App() {
  const [socket, setSocket] = useState(null);
  const [messages, setMessages] = useState([
    { id: 1, text: "Hello! How can I assist you today?", sender: "ai" }
  ]);
  const [input, setInput] = useState("");
  const [isTyping, setIsTyping] = useState(false);
  const chatEndRef = useRef(null);

  // Parse AI response with formatting
  const parseResponse = (text) => {
    const lines = text.split("\n");
    const elements = [];
    let currentCode = null;
    let codeLanguage = "";
    let bulletList = [];

    const pushBulletList = () => {
      if (bulletList.length > 0) {
        elements.push(
          <ul key={`list-${elements.length}`} style={{ paddingLeft: "20px" }}>
            {bulletList.map((item, i) => (
              <li key={i}>{item}</li>
            ))}
          </ul>
        );
        bulletList = [];
      }
    };

    lines.forEach((line, index) => {
      // Start/end of code block
      if (line.startsWith("```")) {
        pushBulletList();
        if (currentCode === null) {
          codeLanguage = line.replace(/```/, "").trim();
          currentCode = [];
        } else {
          elements.push(
            <SyntaxHighlighter
              key={`code-${index}`}
              language={codeLanguage || "plaintext"}
              style={oneDark}
              wrapLongLines
            >
              {currentCode.join("\n")}
            </SyntaxHighlighter>
          );
          currentCode = null;
          codeLanguage = "";
        }
      }
      // Inside code block
      else if (currentCode !== null) {
        currentCode.push(line);
      }
      // Bullet point
      else if (/^\s*\*\s+/.test(line)) {
        bulletList.push(line.replace(/^\s*\*\s+/, ""));
      }
      // Normal text with inline formatting
      else if (line.trim() !== "") {
        pushBulletList();

        // Handle nested formatting: bold, italic, inline code
        let formatted = line
          // Bold with optional inline code inside
          .replace(/\*\*`([^`]+)`\*\*/g, `<strong><code style="background:#eee;padding:2px 4px;border-radius:4px;">$1</code></strong>`)
          // Bold
          .replace(/\*\*(.*?)\*\*/g, `<strong>$1</strong>`)
          // Italic
          .replace(/\*(.*?)\*/g, `<em>$1</em>`)
          // Inline code
          .replace(/`([^`]+)`/g, `<code style="background:#eee;padding:2px 4px;border-radius:4px;">$1</code>`);

        elements.push(
          <p
            key={`line-${index}`}
            dangerouslySetInnerHTML={{ __html: formatted }}
          />
        );
      }
    });

    pushBulletList();
    return elements;
  };

  const sendMessage = () => {
    if (input.trim() === "") return;
    const newMessage = { id: Date.now() + Math.random(), text: input, sender: "user" };
    setMessages((prev) => [...prev, newMessage]);
    socket.emit("ai-message", input);
    setInput("");
    setIsTyping(true);
  };

  const handleKeyPress = (e) => {
    if (e.key === "Enter") sendMessage();
  };

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, isTyping]);

  useEffect(() => {
    const socketInstance = io("http://localhost:3000");
    setSocket(socketInstance);

    socketInstance.on("ai-message-response", (data) => {
      setIsTyping(false);
      const aiMessage = {
        id: Date.now() + Math.random(),
        text: data,
        sender: "ai"
      };
      setMessages((prev) => [...prev, aiMessage]);
    });
  }, []);

  return (
    <div className="chat-container">
      <div className="chat-header">
        <h2>Helper App</h2>
      </div>

      <div className="chat-box">
        {messages.map((msg) => (
          <div key={msg.id} className={`message ${msg.sender}`} id={`msg-${msg.id}`}>
            {msg.sender === "ai" ? parseResponse(msg.text) : msg.text}
          </div>
        ))}

        {isTyping && (
          <div className="message ai typing-dots">
            <span></span>
            <span></span>
            <span></span>
          </div>
        )}

        <div ref={chatEndRef} />
      </div>

      <div className="input-area">
        <input
          type="text"
          placeholder="Type your message..."
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyPress={handleKeyPress}
        />
        <button onClick={sendMessage}>Send</button>
      </div>
    </div>
  );
}
