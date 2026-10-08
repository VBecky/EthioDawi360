import {Router} from 'express'; import {prisma} from '../db'; import {auth,AuthRequest,roles} from '../middleware/auth';
const r=Router();
r.get('/',async(req,res)=>{const type=String(req.query.type||''); const data=await prisma.provider.findMany({where:type?{type:type as any}:undefined,orderBy:{rating:'desc'}});res.json(data)});
r.get('/mine/dashboard',auth,roles('PROVIDER'),async(req:AuthRequest,res)=>{const provider=await prisma.provider.findFirst({where:{ownerId:req.user!.id}});if(!provider)return res.status(404).json({message:'No provider profile is linked to this account'});const bookings=await prisma.booking.findMany({where:{providerId:provider.id},include:{user:{select:{name:true,email:true}}},orderBy:{createdAt:'desc'}});res.json({provider,pending:bookings.filter(x=>x.status==='PENDING').length,confirmed:bookings.filter(x=>x.status==='CONFIRMED').length,bookings})});
r.get('/:id',async(req,res)=>{const p=await prisma.provider.findUnique({where:{id:req.params.id}});if(!p)return res.status(404).json({message:'Provider not found'});res.json(p)});
export default r;
