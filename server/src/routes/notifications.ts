import {Router} from 'express'; import {prisma} from '../db'; import {auth,AuthRequest} from '../middleware/auth';
const r=Router(); r.use(auth);
r.get('/',async(req:AuthRequest,res)=>res.json(await prisma.notification.findMany({where:{userId:req.user!.id},orderBy:{createdAt:'desc'},take:50})));
r.patch('/:id/read',async(req:AuthRequest,res)=>{const n=await prisma.notification.updateMany({where:{id:req.params.id,userId:req.user!.id},data:{read:true}});res.json({updated:n.count})});
export default r;
