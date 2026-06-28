import express, { urlencoded } from 'express'
import morgan from 'morgan'
import { createPod } from './kubernetes/pod.js'
import { createService } from './kubernetes/service.js'
import { v4 as uuid } from "uuid";



const app = express()

app.use(morgan('dev'))
app.use(express.json())
app.use(urlencoded({ extended: true }))

app.get('/api/sandbox/health', (req, res) => {
    res.status(200).json({
        status: 'success',
        message: 'Server is running',
    })
})

app.post('/api/sandbox/start', async (req,res)=>{
    const sandboxId = uuid()

    await Promise.all([
      createPod(sandboxId),
      createService(sandboxId)
    ])
    res.status(200).json({
        status: 'success',
        message: 'Sandbox created successfully',
        sandboxId,
        previewUrl: `http://${sandboxId}.preview.localhost`
    })
})


export default app