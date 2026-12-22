import express from "express";
import { config } from "./config";
import { chatRouter } from "./routes/chat";
import { sessionRouter } from "./routes/session";


const app = express();

app.use(express.json());
app.use(express.static("frontend"));
app.use(chatRouter);
app.use(sessionRouter);


app.listen(config.port, () => {
     console.log(`Server siap di port jalan di http://localhost:${config.port}`);
});
