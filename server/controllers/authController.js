import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import User from "../models/User.js";

const token = userId => jwt.sign({ userId }, process.env.JWT_SECRET, { expiresIn:"7d" });

export async function register(req,res) {
  try {
    const {name,email,password}=req.body;
    if (!name || !email || !password) return res.status(400).json({success:false,message:"All fields are required"});
    if (password.length < 6) return res.status(400).json({success:false,message:"Password must be at least 6 characters"});
    if (await User.findOne({email:email.toLowerCase()})) return res.status(400).json({success:false,message:"Email already registered"});
    const passwordHash = await bcrypt.hash(password,10);
    const user = await User.create({name,email:email.toLowerCase(),password:passwordHash});
    res.status(201).json({success:true,token:token(user._id),user:{id:user._id,name:user.name,email:user.email}});
  } catch(e){ res.status(500).json({success:false,message:"Server error"}); }
}

export async function login(req,res) {
  try {
    const {email,password}=req.body;
    const user=await User.findOne({email:email?.toLowerCase()});
    if(!user || !(await bcrypt.compare(password,user.password))) return res.status(401).json({success:false,message:"Invalid email or password"});
    res.json({success:true,token:token(user._id),user:{id:user._id,name:user.name,email:user.email}});
  } catch(e){ res.status(500).json({success:false,message:"Server error"}); }
}

export async function me(req,res){ res.json({success:true,user:{id:req.user._id,name:req.user.name,email:req.user.email}}); }
