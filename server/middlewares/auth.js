import { clerkClient } from "@clerk/express";

// Middleware to check user_id and haspremium plan 

export const auth=async(req,res,next)=>{
    try {
        const {userId,has}=await req.auth();
        const hasPremiumPlan=await has({plan:'premium'});

        const user=await clerkClient.users.getUser(userId);

        if(!hasPremiumPlan && user.privateMetadata.free_usuage){
            req.free_usuage=user.privateMetadata.free_usuage;
        }else{
            await clerkClient.users.updateUserMetadata(userId,{
                privateMetadata:{
                    free_usuage:0,
                }
            });
            req.free_usuage=0;
        }
        req.plan=hasPremiumPlan?'premium':'free';
        next();
     } catch (error) {
        res.json({success:false,message:error.message});
    }
}