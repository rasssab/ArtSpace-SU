import express from 'express';
import {fileURLToPath,pathToFileURL} from 'node:url';
import authRoutes from './routes/auth.js';
import galleryRoutes from './routes/galleries.js';
import {optionalAuth} from './middleware/auth.js';
import {HttpError,errorHandler} from './middleware/errors.js';
import {initDb} from './db/init.js';
export function createApp(){
  const app=express();
  app.disable('x-powered-by');
  app.use(express.json({limit:'2200kb'}));
  app.use((req,res,next)=>{res.set('X-Content-Type-Options','nosniff');res.set('Referrer-Policy','same-origin');next()});
  app.get('/api/health',(req,res)=>res.json({status:'ok',database:process.env.DATABASE_URL?'PostgreSQL server':'Embedded PostgreSQL (PGlite)',demo:process.env.NODE_ENV!=='production'}));
  app.use('/api',optionalAuth);
  app.use('/api/auth',authRoutes);
  app.use('/api/galleries',galleryRoutes);
  app.use('/api',(req,res,next)=>next(new HttpError(404,'API endpoint not found.')));
  app.use('/vendor/three',express.static(fileURLToPath(new URL('../node_modules/three/build',import.meta.url))));
  app.use(express.static(fileURLToPath(new URL('../client',import.meta.url))));
  app.use(errorHandler);
  return app;
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  await initDb();
  const port=Number(process.env.PORT)||3000;
  createApp().listen(port,()=>console.log('ArtSpace running on http://localhost:'+port));
}
