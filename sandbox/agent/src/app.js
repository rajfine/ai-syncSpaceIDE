import express from 'express'
import morgan from 'morgan'
import fs from 'fs'

const WORKING_DIR = "/workspace"
const app = express();

app.get("/",(req,res)=>{
  res.status(200).json({
    message: "hello from sandbox agent!",
    status: "success"
  })
})

app.get("/list-files",async (req,res)=>{
  const elements = await fs.promises.readdir(WORKING_DIR)
  res.status(200).json({
    message:"Elements in working directory",
    status: "success",
    elements
  })
})

export default app;