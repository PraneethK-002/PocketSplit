import mongoose from "mongoose";

const splitSchema = new mongoose.Schema({
  user: { type:mongoose.Schema.Types.ObjectId, ref:"User", required:true },
  amount: { type:Number, required:true },
  percentage: { type:Number, default:null }
}, { _id:false });

const expenseSchema = new mongoose.Schema({
  group: { type:mongoose.Schema.Types.ObjectId, ref:"Group", required:true },
  description: { type:String, required:true },
  amount: { type:Number, required:true },
  paidBy: { type:mongoose.Schema.Types.ObjectId, ref:"User", required:true },
  participants: [{ type:mongoose.Schema.Types.ObjectId, ref:"User" }],
  splitType: { type:String, enum:["equal","percentage","exact"], required:true },
  splits: { type:[splitSchema], required:true },
  category: { type:String, default:"other" }
}, { timestamps:true });

export default mongoose.model("Expense", expenseSchema);
