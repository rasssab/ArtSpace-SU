export class HttpError extends Error {
  constructor(status, message) { super(message); this.status=status; }
}
export function errorHandler(error,req,res,next) {
  if(res.headersSent) return next(error);
  if(error.type==='entity.parse.failed') return res.status(400).json({error:'Invalid JSON body.'});
  if(error.type==='entity.too.large') return res.status(413).json({error:'Request body too large.'});
  if(error.code==='23505') return res.status(409).json({error:'This record already exists.'});
  if(error.code==='23514' || error.code==='23502') return res.status(400).json({error:'Invalid input.'});
  if(!error.status) console.error(error);
  res.status(error.status || 500).json({error:error.status ? error.message : 'Unexpected server error.'});
}
