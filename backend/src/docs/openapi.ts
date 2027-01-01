const conversationId = {
    type : "string",
    description: "ID percakapan (UUID). dibuat sekali oleh frontend sekali percakapan, ID yang sama = percakapan sama",
    example:"3f9a1c2e-8b7d-4e6a-9c1f-2d5b8a7e4c10"
};

const jsonBody = (ref: string) => ({
    required: true,
    content: {"application/json": {schema: { $ref: ref}}},
});

const jsonResponse = (description: string, ref: string)=> ({
    description,
    content: { "application/json": { schema: { $ref : ref}}},
});

export const openapiSpec = {
    openapi: "3.0.3",
    info: {
        title: "Pangan Pintar - API Asisten Harga",
        version: "1.0.0",
        description:
        "Chatbot asisten harga komoditas pangan dengan tool calling dan persetujuan pengguna (human-in-the-loop)." +
        "Alur: atur anggaran (opsional) -> kirim pesan -> kalau status 'awaiting_approval', tampilkan kartu Ya/Tidak -> kirim jawaban ke /approve."
    },
    servers: [{url: "/", description: "Server ini"}],
    tags: [
        { name : "Sesi", description:"Pengaturan data percakapan"},
        { name : "Chat", description:"Percakapan dengan Asisten LLM"},
    ],
    paths: {
        "/session": {
            post: {
                tags: ["Sesi"],
                summary: "input anggaran user",
                requestBody: jsonBody("#/components/schemas/SessionRequest"),
                responses: {
                    "200": jsonResponse("Anggaran tersimpan", "#/components/schemas/SessionResponse"),
                    "400": { $ref: '#/components/responses/BadRequest'},
                },
            },
        },

        "/chat": {
            post: {
                tags: ["Chat"],
                summary: "Kirim pesan ke Asisten LLM",
                requestBody: jsonBody("#/components/schemas/ChatRequest"),
                responses: {
                    "200": jsonResponse("Jawaban, Kirim persetujuan permintaan", "#/components/schemas/ChatResponse"),
                    "400": { $ref: '#/components/responses/BadRequest'},
                    "429": { $ref: '#/components/responses/TooManyRequests'},
                    "500": { $ref: '#/components/responses/ServerError'},
                },
            },
        },

        "/approve": {
            post:{
                tags: ['Chat'],
                summary: "meminta persetujuan (Ya/Tidak)",
                requestBody: jsonBody("#/components/schemas/ApprovalRequest"),
                responses : {
                    "200": jsonResponse("Meminta Persetujuan", "#/components/schemas/ChatResponse"),
                    "400":{ $ref : '#/components/responses/BadRequest'},
                    "429": { $ref: '#/components/responses/TooManyRequests'},
                    "500": { $ref: '#/components/responses/ServerError'},
                },
            },
        },
    },
   components : {
    schemas: {
        SessionRequest: {
            type : "object",
            required: ["conversationId", "budget"],
            properties : {
                conversationId,
                budget: { type: "number", description: "Anggaran dalam rupiah, harus lebih dari 0", example: 500000 },

            },
        },
        SessionResponse: {
            type: "object",
            properties: { budget: { type: "number", example: 500000 }}
        },
        ApprovalRequest : {
            type: "object",
            required: ["conversationId", "approved"],
            properties : {
                 conversationId,
                 approved : { type: "boolean", description: " true (iya) dan false (tidak)"}
            }
        },
        ChatRequest: {
            type: "object",
            required: ["conversationId", "message"],
            properties : {
                conversationId,
                message : { type: "string", maxLength: 500, example: "Berapa harga 2 kg cabai rawit di Aceh?" }
            }
        },
        ReplyResponse : {
            type: "object",
            properties : {
                status: { type: "string", enum: ["reply"]},
                reply : { type: "string", example : "Harga Cabai di Aceh.....Rp.113000"}
            }
        },
        ApprovalResponse: {
            type : "object",
            properties : {
               status: { type: "string", enum: ["awaiting_approval"]},
               approval : {
                type: "object",
                properties : {
                    message : { type: "string", description: "Teks untuk kartu persetujuan. TAMPILKAN Kartu ini saja.", example: "Mau saya perkirakan harga Cabai Rawit di Aceh untiuk 14 hari kedepan"},
                    action : { type: "string", description: "Untuk logika program, tidak menampilkan tool calling ke user.", example: "forecast_prices"},
                    args: { type: "object", description: "Untuk logika program, jangan ditampilkan ke pengguna"},
                },
            },
        },
    },

    ChatResponse : {
        oneOf : [
            { $ref : '#/components/schemas/ReplyResponse'},
            { $ref : '#/components/schemas/ApprovalResponse'},
        ],
        discriminator: {
            propertyName : "status",
            mapping : {
                reply: '#/components/schemas/ReplyResponse',
                awaiting_approval: '#/components/schemas/ApprovalResponse',
            },
        },
    },
    ErrorResponse : {
        type: "object",
        properties: { error: { type: "string", description: "Pesan untuk developer, tidak ditampilkan ke user"}},
    },
  },
  responses : {
     BadRequest: jsonResponse("Input salah atau tidak lengkap", "#/components/schemas/ErrorResponse"),
     TooManyRequests: jsonResponse("Terlalu banyak permintaan, coba lagi setelah beberapa saat", "#/components/schemas/ErrorResponse"),
     ServerError: jsonResponse("Kesalahan di server", "#/components/schemas/ErrorResponse"),
  }
 }
}
