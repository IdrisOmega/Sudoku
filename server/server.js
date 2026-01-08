require("dotenv").config();
const express = require("express");
const mongoose = require("mongoose");
const cors = require("cors");

const app = express();
app.use(cors());
app.use(express.json());

const PORT = process.env.PORT || 3000;
const MONGODB_URI = process.env.MONGODB_URI;


const JugadorSchema = new mongoose.Schema({
  nombre: { type: String, required: true, trim: true, maxlength: 30 },
  dificultad: { type: String, required: true, enum: ["FACIL", "MEDIO", "DIFICIL"] },
  puntos: { type: Number, required: true, min: 0 },
  segundos: { type: Number, required: true, min: 0 },
  fecha: { type: Date, default: Date.now }
});

const Jugador = mongoose.model("Jugador", JugadorSchema, "jugadores");



async function conectarMongo() {
  if (!MONGODB_URI) {
    console.log("⚠️ No hay MONGODB_URI en .env. El servidor arrancará sin Mongo.");
    return false;
  }

  try {
    await mongoose.connect(MONGODB_URI, {

    });
    console.log("✅ Conectado a MongoDB Atlas");
    return true;
  } catch (err) {
    console.error("❌ Error conectando a MongoDB:", err.message);
    console.log("➡️ El servidor seguirá funcionando, pero sin guardar en BD.");
    return false;
  }
}


app.get("/health", (req, res) => {
  const estadoMongo = mongoose.connection.readyState; 

  res.json({
    ok: true,
    mongoReadyState: estadoMongo
  });
});


app.post("/resultado", async (req, res) => {
  try {
    if (mongoose.connection.readyState !== 1) {
      return res.status(503).json({ error: "Mongo no está conectado" });
    }

    const { nombre, dificultad, puntos, segundos } = req.body;

    if (!nombre || !dificultad || puntos == null || segundos == null) {
      return res.status(400).json({ error: "Faltan campos" });
    }

    const doc = await Jugador.create({ nombre, dificultad, puntos, segundos });
    res.json(doc);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});


app.get("/podio/:dificultad", async (req, res) => {
  try {
    if (mongoose.connection.readyState !== 1) {

      return res.json([
        { nombre: "SIN_BD", dificultad: req.params.dificultad.toUpperCase(), puntos: 0, segundos: 0 }
      ]);
    }

    const dificultad = req.params.dificultad.toUpperCase();
    const top = await Jugador.find({ dificultad })
      .sort({ puntos: -1, segundos: 1, fecha: 1 })
      .limit(10);

    res.json(top);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});


app.listen(PORT, async () => {
  console.log("🚀 API escuchando en puerto", PORT);
  await conectarMongo();
});
