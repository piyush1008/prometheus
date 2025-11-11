import express from "express";
import client from "prom-client";

const app=express();

// Create a counter metric
const requestCounter = new client.Counter({
    name: 'http_requests_total',
    help: 'Total number of HTTP requests',
    labelNames: ['method', 'route', 'status_code']
});


const activeRequestGauge=new client.Gauge({
    name: "active_request",
    help:"Number of active request",
    labelNames: ['method', 'route']
})

export const httpRequestDurationMicroseconds = new client.Histogram({
    name: 'http_request_duration_ms',
    help: 'Duration of HTTP requests in ms',
    labelNames: ['method', 'route', 'status_code'],
    buckets: [0.1, 5, 15, 50, 100, 300, 500, 1000, 3000, 5000] // Define your own buckets here
});


app.use((req,res, next)=>{

    activeRequestGauge.inc({
        method: req.method,
        route: req.path
    })
    const startTime= Date.now();
    res.on('finish', () => {
        const endTime = Date.now();
        console.log(`Request took ${endTime }- ${startTime}ms`);
        const duration=endTime-startTime;

        // Increment request counter
        requestCounter.inc({
            method: req.method,
            route: req.path,
            status_code: res.statusCode
        });

        httpRequestDurationMicroseconds.observe({
            method: req.method,
            route: req.route ? req.route.path : req.path,
            status_code: res.statusCode
        }, duration);

        activeRequestGauge.dec({
            method: req.method,
            route: req.path
        });
    });

    next();

    
})

app.get("/cpu",async(req,res)=>{
    // for(let i=0;i<100000;i++)
    // {
    //     Math.random();
    // }

    await new Promise(r=> setTimeout(r,3000))
    res.json({
        message:"cpu"
    })
})

app.get("/users",async(req,res)=>{
    console.log("now here")
    await new Promise(r=> setTimeout(r,3000))
    res.json({
        message:"users"
    })
})


app.get("/metrics",async(req,res)=>{
    const metrics = await client.register.metrics();
    res.set('Content-Type', client.register.contentType);
    res.end(metrics);
})


app.listen(8000)