import express from "express";
import swaggerUi from "swagger-ui-express";
import { config } from "./config";
import { chatRouter } from "./routes/chat";
import { sessionRouter } from "./routes/session";
import { openapiSpec } from "./docs/openapi";


const app = express();

app.use(express.json());
app.use(express.static("frontend"));
app.use("/docs", swaggerUi.serve, swaggerUi.setup(openapiSpec));
app.get("/openapi.json", (_req, res) => res.json(openapiSpec)); //Postman Request atau Client code
app.use(chatRouter);
app.use(sessionRouter);


app.listen(config.port, () => {
     console.log(`Server siap di port jalan di http://localhost:${config.port}` + 
                 ` Dokumentasi Api Berjalan di http://localhost:${config.port}/docs`);
});
