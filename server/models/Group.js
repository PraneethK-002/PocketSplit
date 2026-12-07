import mongoose from "mongoose";

const memberSchema = new mongoose.Schema({
  user: { type:mongoose.Schema.Types.ObjectId, ref:"User", required:true },
  role: { type:String, enum:["admin","member"], default:"member" }
}, { _id:false });

const groupSchema = new mongoose.Schema({
  name: { type:String, required:true, trim:true },
  description: { type:String, default:"" },
  createdBy: { type:mongoose.Schema.Types.ObjectId, ref:"User", required:true },
  members: { type:[memberSchema], default:[] }
}, { timestamps:true });

export default mongoose.model("Group", groupSchema);
