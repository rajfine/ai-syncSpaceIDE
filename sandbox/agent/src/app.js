import express from 'express'
import morgan from 'morgan'
import fs from 'fs'
import path from 'path'
import { Server } from "socket.io";
import http from "http";
import pty from "node-pty";
import os from 'os'

const WORKING_DIR = "/workspace"
const app = express();
const httpServer = http.createServer();

app.use(express.json())
app.use(morgan("dev"))
app.use(express.urlencoded({ extended: true,}))


const io = new Server(httpServer, {
  cors: {
    origin: "*",
    methods: ["GET","POST","PATCH"]
  },
});


app.get("/",(req,res)=>{
  res.status(200).json({
    message: "hello from sandbox agent!",
    status: "success"
  })
})



io.on("connection", (socket) => {
  console.log("client connected"+socket.id);
  
  const shell = process.env.SHELL || "bash"

  const ptyProcess = pty.spawn(shell, [], {
    name: "xterm-color",
    cols: 80,
    rows: 30,
    cwd: "/workspace",
    env: process.env,
  });

    // terminal → browser
    ptyProcess.onData((data) => {
      io.emit("terminal-output", data);
    });

    // pty process exited
    ptyProcess.onExit(({ exitCode, signal }) => {
      console.log("PTY exited:", exitCode, signal);
      io.emit("terminal:exit", { exitCode, signal });
    });
    
    // 1) terminal:write → p  ty
    socket.on("terminal-input",(data)=>{
      console.log("input from the ui: ",data)
      ptyProcess.write(data)
    })

  socket.on("disconnect", () => {
    console.log("client disconnected"+socket.id);
    // ptyProcess.kill();
  });
});


/**
 * @route GET /list-files
 * @description list the files in the workling directories and its sub-directories. returns a json object with the filePath relative to the working directory. exclude directories like node_modules and .git etc.
 * @example /list-files
*/
app.get("/list-files",async (req,res)=>{
  const Listfiles = async (dir, baseDir) => {
    const entries = await fs.promises.readdir(dir, { withFileTypes: true });
    const files = [];
    for(const entry of entries) {
      const fullPath = path.join(dir, entry.name);
      const relativePath = path.relative(baseDir, fullPath);
      if(entry.isDirectory()) {
        if(entry.name === "node_modules" || entry.name === ".git") {
          continue; // Skip node_modules and .git directories
        }
        const subFiles = await Listfiles(fullPath, baseDir);
        files.push(...subFiles);
      } else {
        files.push(relativePath);
      }
    }
    return files; 
  }
  try {
    const files = await Listfiles(WORKING_DIR, WORKING_DIR);
    return res.status(200).json({
      message: "Files listed successfully",
      status: "success",
      files
    });
  } catch (error) {
    return res.status(500).json({
      message: `Error listing files: ${error.message}`,
      status: "error"
    });
  } 
})


/**
 * @route GET /read-files
 * @description read the content of the all files requested by the querey parameters 'files'and return the response in json format
 * @example /read-files?files=file1.txt,src/file2.txt
*/
app.get("/read-files",async (req,res)=>{
  const files = req.query.files
  if(!files){
    return res.status(400).json({
      message: "files query parameter is required",
      status: "error"
    })
  }
  const fileList = files.split(",")

  const results = await Promise.all(
    fileList.map(async(file) => {
      const filePath = path.join(WORKING_DIR, file)
      try{
        const content = await fs.promises.readFile(filePath,"utf-8")
        return {
          [filePath.replace(WORKING_DIR,"")]: content
        }
      }catch(error){
        return { 
          [filePath.replace(WORKING_DIR,"")]: `error reading the file: ${error.message}`
        }
      }
    })
  )   
  return res.status(200).json({
    message: "Files read successfully",
    status: "success", 
    contents: results
  });
})


/**
 * @route PATCH /update-files
 * @description update the content of files specified in the requested body. requested body should be in the format of array of objects , each object should contain "updates" the following properties:
 * file: string: path to the file to be updated
 * content: string: new content to be written to the file
 */
app.patch("/update-files",async (req,res)=>{
  const updates = req.body.updates

  if(!updates || !Array.isArray(updates)){
    return res.status(400).json({
      message: "invalid requested body. Expected a json object with an 'updates' property containing an array of file update.",
      status: "error"
    })
  }

  const results = await Promise.all(
    updates.map(async (update) =>{
      const { file, content } = update

      const filePath = path.join(WORKING_DIR, file)
      try {
        await fs.promises.mkdir(path.dirname(filePath), { recursive: true })
        await fs.promises.writeFile(filePath, content, "utf-8")
        return {
          [filePath]: "file updates successfully"
        }
      } catch (error) {
        return {
          [filePath]: `error in updating the file: ${error.message}`
        }
      }
    })
  )
  return res.status(200).json({
    message: "Files updated successfully",
    status: "success", 
    results
  })
})

/**
 * @route Post /create-files
 * @description create a new file in the working directory and write the content to it
 * @example /create-files
 * @body {
 *  "files": [
 *   {
 *    "path": "file1.txt",
 *   "content": "hello world"
 *  }
 * ]
 * }
 */
app.post("/create-files",async (req,res)=>{
  const files = req.body.files
  if(!files || !Array.isArray(files)){
    return res.status(400).json({
      message: "invalid requested body. Expected a json object with an 'files' property containing an array of file updates.",
      status: "error"
    })
  }

  const results = await Promise.all(
    files.map(async(fileObj) => {
      const { file, content } = fileObj
      const filePath = path.join(WORKING_DIR, file)
      try{
        await fs.promises.mkdir(path.dirname(filePath), { recursive: true })
        await fs.promises.writeFile(filePath,content,"utf-8")
        return {
          [filePath]: "file created successfully"
        }
      }catch(error){
        return { [filePath]: `error creating the file: ${error.message}`}
      }
    })
  )
  return res.status(200).json({
    message: "Files created successfully",
    status: "success", 
    results
  })
})

export default httpServer;