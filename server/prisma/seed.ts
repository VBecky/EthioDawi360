import { PrismaClient, Role, ProviderType } from '@prisma/client';
import bcrypt from 'bcryptjs';
const prisma = new PrismaClient();
async function main(){
 const hash=await bcrypt.hash('Password123!',10);
 const users=[['tourist@ethiodawi360.com','Abebe Traveler',Role.TOURIST],['guide@ethiodawi360.com','Hana Tours',Role.PROVIDER],['admin@ethiodawi360.com','EthioDawi Admin',Role.ADMIN]] as const;
 for(const [email,name,role] of users) await prisma.user.upsert({where:{email},update:{},create:{email,name,role,passwordHash:hash}});
 const destinations=[
  ['Lalibela','lalibela','Amhara','History','A remarkable complex of rock-hewn churches carved from living stone.', 'https://images.unsplash.com/photo-1568322445389-f64ac2515020?auto=format&fit=crop&w=1200&q=80',4.9,128,500,12.032,39.047],
  ['Simien Mountains','simien-mountains','Amhara','Nature','Dramatic escarpments, endemic wildlife and highland trekking.', 'https://images.unsplash.com/photo-1548013146-72479768bada?auto=format&fit=crop&w=1200&q=80',4.8,94,1000,13.183,38.066],
  ['Gondar','gondar','Amhara','Culture','Royal castles, churches and centuries of Ethiopian history.', 'https://images.unsplash.com/photo-1587474260584-136574528ed5?auto=format&fit=crop&w=1200&q=80',4.7,76,700,12.603,37.452],
  ['Axum','axum','Tigray','History','Ancient stelae, archaeological treasures and deep Ethiopian heritage.', 'https://images.unsplash.com/photo-1596422846543-75c6fc197f07?auto=format&fit=crop&w=1200&q=80',4.7,63,650,14.130,38.718],
  ['Harar','harar','Harari','Culture','A historic walled city known for architecture, markets and coffee culture.', 'https://images.unsplash.com/photo-1580502304784-8985b7eb7260?auto=format&fit=crop&w=1200&q=80',4.6,51,600,9.312,42.127],
  ['Bahir Dar','bahir-dar','Amhara','Relaxation','A lakeside base for Blue Nile Falls and Lake Tana adventures.', 'https://images.unsplash.com/photo-1500530855697-b586d89ba3ee?auto=format&fit=crop&w=1200&q=80',4.6,44,550,11.594,37.391]
 ];
 for(const d of destinations) await prisma.destination.upsert({where:{slug:d[1] as string},update:{},create:{name:d[0] as string,slug:d[1] as string,region:d[2] as string,category:d[3] as string,description:d[4] as string,imageUrl:d[5] as string,rating:d[6] as number,reviewCount:d[7] as number,priceFrom:d[8] as number,lat:d[9] as number,lng:d[10] as number}});
 const providerOwner=await prisma.user.findUniqueOrThrow({where:{email:'guide@ethiodawi360.com'}});
 const providers=[['Hana Ethiopia Guides',ProviderType.GUIDE,'Addis Ababa','Licensed local guides for cultural and nature journeys.','https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=500&q=80',4.9,1200,true],['Highland Haven Hotel',ProviderType.HOTEL,'Lalibela','Comfortable stay close to the historic churches.','https://images.unsplash.com/photo-1566073771259-6a8506099945?auto=format&fit=crop&w=900&q=80',4.7,1800,true],['Buna & Beyond',ProviderType.RESTAURANT,'Addis Ababa','Modern Ethiopian dining and coffee experiences.','https://images.unsplash.com/photo-1555396273-367ea4eb4db5?auto=format&fit=crop&w=900&q=80',4.8,450,true]] as const;
 for(const p of providers) await prisma.provider.create({data:{name:p[0],type:p[1],region:p[2],description:p[3],imageUrl:p[4],rating:p[5],priceFrom:p[6],verified:p[7],ownerId:p[1]===ProviderType.GUIDE?providerOwner.id:null}});
}
main().finally(()=>prisma.$disconnect());
