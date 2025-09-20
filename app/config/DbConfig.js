const mongoose=require('mongoose');

const connectDB=async()=>{
    try{
        const Con=await mongoose.connect(process.env.MONGODB_URI)
        if(Con)
        {
            console.log(`MongoDB connected`);
        }
    }catch(err){
        console.error(`MongoDB  Not connected`);
    }
}
module.exports=connectDB;