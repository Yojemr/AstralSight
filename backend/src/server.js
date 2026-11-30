import app from './app.js'

const port = Number(process.env.API_PORT ?? 4200)
app.listen(port, '127.0.0.1', () => console.log(`API de AstralSight en http://127.0.0.1:${port}`))
