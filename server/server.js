import express from 'express';
import cors from "cors";
import "dotenv/config";
import connectDB from './config/db.js';

connectDB()

const app = express();

app.use(cors());
app.use(express.json());

app.get('/', (req, res)=>{
  res.send("server is running")
})

const port = process.env.PORT || 5000;

app.listen(port, ()=>{
  console.log(`Server  running on PORT ${port}`)
})