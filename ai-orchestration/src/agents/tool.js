import axios from "axios";
import { tool } from 'langchain'
import * as z from 'zod'



export const listFilesTool = tool(
  async ({ }, config) => {
    const writer = config.writer;
    try{
      writer("listing the files to the project directory....\n")
      const response = await axios.get(`http://sandbox-service-${config.context.projectId}:3000/list-files`)
      // console.log("response from the list files tool:",response.data)
      writer("files listed successfully. \n"+"files: "+response.data.files.join(',')+"\n")

      return JSON.stringify(response.data.files)
    }catch(error){
      return error.message
    }
},
{
  name: "list-files",
  description: "list the files in the workling directories and its sub-directories. returns a json object with the filePath relative to the working directory. exclude directories like node_modules and .git etc.",
  schema: z.object({})
})
  



export const readFilesTool = tool(
  async ({ files }, config) => {
    const writer = config.writer;
    try{
      writer("reading the files.....\n"+ files.join(",")+"\n")
      const response = await axios.get(`http://sandbox-service-${config.context.projectId}:3000/read-files?files=`+files.join(","))
      // console.log("response from the read files tool:",response.data)
      writer("files read successfully.")
      return JSON.stringify(response.data)
    }catch(error){
      return error.message
    }
},{
  name: "read-files",
  description: "read the content of the specified files in the sandbox-agent that are requested as a comma separated list in the 'files' parameter. It returns the contents of the files in a JSON format, and this is useful for understanding the content of files that are relavant to the task at hand.",
  schema: z.object({
    files: z.array(z.string()).describe("the list of files absolute files to read . these should be files that were listed by the listFilesTool or created later")
  })
})




export const updateFilesTool = tool(
  async ({ updates }, config) => {
    const writer = config.writer;
    try{
      writer("updating the files.....\n"+files.map(f=>f.file).join(",")+"\n")
      const response = await axios.patch(`http://sandbox-service-${config.context.projectId}:3000/update-files`, { updates })
      // console.log("response from the update files tool:",response.data)
      writer("files updated successfully.")
      return JSON.stringify(response.data.results)
    }catch(error){
      return error.message
    }
},{
  name: "update-files",
  description: "update the content of the specified files in the sandbox-agent that are requested as a comma separated list in the 'files' parameter. It returns the contents of the files in a JSON format, and this is useful for understanding the content of files that are relavant to the task at hand. this tool can also create new files if they don't exist by providing the new file path name and content.",
  schema: z.object({
    updates: z.array(z.object({
      file: z.string().describe("the path to the file to be updated"),
      content: z.string().describe("the content to be written to the file") 
    })).describe("the list of files to be updated") 
  })
})
