import {Router} from 'express';
import {prisma} from '../db';
import {auth,AuthRequest} from '../middleware/auth';
const r=Router();
r.get('/',async(req,res)=>{const q=String(req.query.q||'');const category=String(req.query.category||'');const where:any={};if(q)where.OR=[{name:{contains:q,mode:'insensitive'}},{region:{contains:q,mode:'insensitive'}}];if(category)where.category=category;const data=await prisma.destination.findMany({where,orderBy:{rating:'desc'}});res.json(data)});
r.get('/:slug',async(req,res)=>{const d=await prisma.destination.findUnique({where:{slug:req.params.slug},include:{reviews:{include:{user:{select:{name:true}}},orderBy:{createdAt:'desc'}}}});if(!d)return res.status(404).json({message:'Destination not found'});res.json(d)});
r.post('/:id/favorite',auth,async(req:AuthRequest,res)=>{const where={userId_destinationId:{userId:req.user!.id,destinationId:req.params.id}};const old=await prisma.favorite.findUnique({where});if(old){await prisma.favorite.delete({where});return res.json({favorite:false})}await prisma.favorite.create({data:{userId:req.user!.id,destinationId:req.params.id}});res.json({favorite:true})});
export default r;
