import {Router} from 'express'

import {agent} from "../agents/code.agent.js"

const agentRouter = Router()

agentRouter.post('/invoke',async(req,res) =>{
  try {
    const {message,projectId} = req.body
    res.writeHead(200, {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache",
      "Connection": "keep-alive",
    });
    const response = await agent.stream({
      messages:[
        {
          role:"user",
          content:message
        }
      ]
    },{
      context: {
        projectId
      },
      streamMode: "custom",
    })
    const chunks = []
    for await (const chunk of response){
      console.log(chunk)
      chunks.push(chunk)
      res.write(`event: ${chunk}\n\n`)
    }
    res.json({response})
  } catch (error) {
    console.log(error)
     // 429 ko specifically handle karo
    if (error.statusCode === 429) {
      return res.status(429).json({
        message: "Rate limit exceeded. Please wait a minute and try again.",
        retryAfter: 60
      })
    }
    res.status(500).json({
      message:"failed to invoke agent"
    })
  }
})
  

export default agentRouter