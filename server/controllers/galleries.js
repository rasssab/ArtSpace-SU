import {getDb} from '../db/index.js';
import {HttpError} from '../middleware/errors.js';

const categories=['Abstract','Landscape','Minimalism','Photography','Mixed media'];
const themes=['Ivory','Charcoal','Terracotta'];
const summary=`SELECT g.*,u.name AS owner_name,
 (SELECT count(*)::int FROM artworks a WHERE a.gallery_id=g.id) AS artwork_count,
 (SELECT image_url FROM artworks a WHERE a.gallery_id=g.id ORDER BY a.id LIMIT 1) AS cover,
 COALESCE(g.owner_id=$1,false) AS owned,
 EXISTS(SELECT 1 FROM favorites f WHERE f.gallery_id=g.id AND f.user_id=$1) AS saved
 FROM galleries g JOIN users u ON u.id=g.owner_id`;
function id(value){const n=Number(value);if(!Number.isInteger(n)||n<1||n>2147483647)throw new HttpError(400,'Invalid resource ID.');return n}
function str(body,key,max,min=2){const v=typeof body?.[key]==='string'?body[key].trim():'';if(v.length<min||v.length>max)throw new HttpError(400,`${key} must be ${min}–${max} characters.`);return v}
function galleryInput(body){
  if(!categories.includes(body?.category)||!themes.includes(body?.theme)||typeof body?.published!=='boolean')throw new HttpError(400,'Select a category, room theme and publication status.');
  return [str(body,'title',100),str(body,'description',800),body.category,body.theme,body.published];
}
function imageData(value){
  if(typeof value!=='string'||value.length>2_100_000)throw new HttpError(400,'Upload an image smaller than 1.5 MB.');
  const m=value.match(/^data:image\/(png|jpeg|webp);base64,([A-Za-z0-9+/]+={0,2})$/);
  if(!m)throw new HttpError(400,'Upload a PNG, JPEG or WebP image.');
  const b=Buffer.from(m[2],'base64');
  if(b.length>1_500_000||b.length<12)throw new HttpError(400,'Image size is invalid.');
  const valid=m[1]==='png'?b.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10])):m[1]==='jpeg'?b[0]===255&&b[1]===216&&b[2]===255:b.toString('ascii',0,4)==='RIFF'&&b.toString('ascii',8,12)==='WEBP';
  if(!valid)throw new HttpError(400,'The file content does not match its image type.');
  return value;
}
async function read(db,galleryId,userId){
  const {rows}=await db.query(summary+' WHERE g.id=$2 AND (g.published OR g.owner_id=$1)',[userId??null,galleryId]);
  if(!rows.length)throw new HttpError(404,'Exhibition not found.');
  const {rows:artworks}=await db.query('SELECT * FROM artworks WHERE gallery_id=$1 ORDER BY id',[galleryId]);
  return {...rows[0],artworks};
}
async function lockOwner(tx,galleryId,userId){
  const {rows}=await tx.query('SELECT * FROM galleries WHERE id=$1 FOR UPDATE',[galleryId]);
  const gallery=rows[0];
  if(!gallery)throw new HttpError(404,'Exhibition not found.');
  if(gallery.owner_id!==userId)throw new HttpError(403,'Only the curator may change this exhibition.');
  return gallery;
}
export async function list(req,res){
  const db=await getDb();
  const {rows}=await db.query(summary+' WHERE g.published OR g.owner_id=$1 ORDER BY g.id',[req.userId??null]);
  res.json(rows);
}
export async function get(req,res){res.json(await read(await getDb(),id(req.params.id),req.userId))}
export async function create(req,res){
  const v=galleryInput(req.body);const db=await getDb();
  const {rows}=await db.query('INSERT INTO galleries(owner_id,title,description,category,theme,published) VALUES ($1,$2,$3,$4,$5,$6) RETURNING id',[req.userId,...v]);
  res.status(201).json(await read(db,rows[0].id,req.userId));
}
export async function update(req,res){
  const galleryId=id(req.params.id);const v=galleryInput(req.body);const db=await getDb();
  await db.transaction(async tx=>{
    await lockOwner(tx,galleryId,req.userId);
    await tx.query('UPDATE galleries SET title=$2,description=$3,category=$4,theme=$5,published=$6 WHERE id=$1',[galleryId,...v]);
  });
  res.json(await read(db,galleryId,req.userId));
}
export async function remove(req,res){
  const galleryId=id(req.params.id);const db=await getDb();
  await db.transaction(async tx=>{await lockOwner(tx,galleryId,req.userId);await tx.query('DELETE FROM galleries WHERE id=$1',[galleryId])});
  res.status(204).end();
}
export async function addArtwork(req,res){
  const galleryId=id(req.params.id);const db=await getDb();
  const v=[str(req.body,'title',100),str(req.body,'artist',100),str(req.body,'description',500),imageData(req.body.image_url)];
  const artwork=await db.transaction(async tx=>{
    await lockOwner(tx,galleryId,req.userId);
    const {rows}=await tx.query('SELECT count(*)::int AS count FROM artworks WHERE gallery_id=$1',[galleryId]);
    if(rows[0].count>=6)throw new HttpError(409,'A gallery can contain at most 6 artworks.');
    return (await tx.query('INSERT INTO artworks(gallery_id,title,artist,description,image_url) VALUES ($1,$2,$3,$4,$5) RETURNING *',[galleryId,...v])).rows[0];
  });
  res.status(201).json(artwork);
}
export async function editArtwork(req,res){
  const galleryId=id(req.params.id),artId=id(req.params.artId);const db=await getDb();
  const v=[str(req.body,'title',100),str(req.body,'artist',100),str(req.body,'description',500)];
  const artwork=await db.transaction(async tx=>{
    await lockOwner(tx,galleryId,req.userId);
    const {rows}=await tx.query('UPDATE artworks SET title=$3,artist=$4,description=$5,image_url=COALESCE($6,image_url) WHERE gallery_id=$1 AND id=$2 RETURNING *',[galleryId,artId,...v,req.body.image_url?imageData(req.body.image_url):null]);
    if(!rows.length)throw new HttpError(404,'Artwork not found.');
    return rows[0];
  });
  res.json(artwork);
}
export async function deleteArtwork(req,res){
  const galleryId=id(req.params.id),artId=id(req.params.artId);const db=await getDb();
  await db.transaction(async tx=>{await lockOwner(tx,galleryId,req.userId);const {rows}=await tx.query('DELETE FROM artworks WHERE gallery_id=$1 AND id=$2 RETURNING id',[galleryId,artId]);if(!rows.length)throw new HttpError(404,'Artwork not found.')});
  res.status(204).end();
}
export async function save(req,res){
  const galleryId=id(req.params.id);const db=await getDb();
  await db.transaction(async tx=>{
    const {rows}=await tx.query('SELECT id FROM galleries WHERE id=$1 AND (published OR owner_id=$2) FOR UPDATE',[galleryId,req.userId]);
    if(!rows.length)throw new HttpError(404,'Exhibition not found.');
    await tx.query('INSERT INTO favorites(user_id,gallery_id) VALUES($1,$2)',[req.userId,galleryId]);
  });
  res.status(201).json({saved:true});
}
export async function unsave(req,res){
  const galleryId=id(req.params.id),db=await getDb();
  const {rows}=await db.query('DELETE FROM favorites WHERE user_id=$1 AND gallery_id=$2 RETURNING gallery_id',[req.userId,galleryId]);
  if(!rows.length)throw new HttpError(404,'Saved exhibition not found.');
  res.status(204).end();
}
